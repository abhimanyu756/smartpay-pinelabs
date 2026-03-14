const express = require('express');
const router = express.Router();
const { rankPaymentMethods } = require('../services/offerEngine');
const { generateRecommendation, getBedrockClient } = require('../services/aiService');
const pool = require('../config/db');

// POST /api/agent/analyze — SmartPay Agent core endpoint
router.post('/analyze', async (req, res) => {
  try {
    const { user_id = 1, cart_total, merchant_name, category, items = [] } = req.body;

    if (!cart_total || !merchant_name || !category) {
      return res.status(400).json({
        error: 'Missing required fields: cart_total, merchant_name, category'
      });
    }

    // Step 1: Rank payment methods using offer engine
    const ranked = await rankPaymentMethods(user_id, cart_total, category, merchant_name);

    // Step 2: Generate AI explanation
    const cartInfo = { cart_total, merchant_name, category, items };
    const aiResponse = await generateRecommendation(cartInfo, ranked);

    // Step 3: Build response
    const response = {
      recommendation: {
        ...ranked.best_option,
        ai: aiResponse
      },
      all_options: ranked.ranked_options,
      summary: {
        total_methods_analyzed: ranked.total_methods_analyzed,
        best_savings: ranked.best_option.savings.total_savings,
        cart_total: cart_total,
        effective_price: ranked.best_option.savings.effective_price
      }
    };

    res.json(response);
  } catch (err) {
    console.error('Agent analysis error:', err);
    res.status(500).json({ error: 'Agent analysis failed', details: err.message });
  }
});

// POST /api/agent/chat — Natural language shopping & auto-pay
router.post('/chat', async (req, res) => {
  try {
    const { user_id = 1, message } = req.body;
    
    if (!message) {
      return res.status(400).json({ error: 'Message is required' });
    }

    // 1. Fetch user AI preferences
    const prefsResult = await pool.query('SELECT * FROM user_preferences WHERE user_id = $1', [user_id]);
    const prefs = prefsResult.rows[0] || { ai_payment_enabled: false, ai_payment_threshold: 10000 };

    // 2. Extract items using Bedrock AI
    const prompt = `You are a shopping assistant. A user said: "${message}"
Extract the requested items and any budget constraints. 
Respond ONLY with a JSON object in this exact format:
{
  "items": ["protein powder", "greek yogurt"],
  "budget": 5000,
  "friendly_reply": "I'm looking for those items for you."
}
If no budget mentioned, use null.`;

    const bedrockClient = require('../services/aiService')._getBedrockClient?.() || new (require('@aws-sdk/client-bedrock-runtime').BedrockRuntimeClient)({ region: process.env.AWS_REGION || 'ap-south-1' });
    
    const command = new (require('@aws-sdk/client-bedrock-runtime').InvokeModelCommand)({
      modelId: process.env.BEDROCK_MODEL_ID || 'anthropic.claude-3-sonnet-20240229-v1:0',
      contentType: 'application/json',
      accept: 'application/json',
      body: JSON.stringify({
        anthropic_version: 'bedrock-2023-05-31',
        max_tokens: 300,
        messages: [{ role: 'user', content: prompt }]
      })
    });

    const aiRes = await bedrockClient.send(command);
    const aiText = JSON.parse(new TextDecoder().decode(aiRes.body)).content[0].text;
    const aiData = JSON.parse(aiText.substring(aiText.indexOf('{'), aiText.lastIndexOf('}') + 1));

    // 3. Match items to DB products
    const matchedProducts = [];
    let cartTotal = 0;

    for (const itemName of aiData.items) {
      // Simple text search (in production, use pg_trgm or embeddings)
      const searchRes = await pool.query(
        `SELECT * FROM products WHERE name ILIKE $1 OR description ILIKE $1 OR category ILIKE $1 LIMIT 1`,
        [`%${itemName.split(' ')[0]}%`] // Match on first word for broader net
      );
      
      if (searchRes.rows.length > 0) {
        const product = searchRes.rows[0];
        matchedProducts.push(product);
        cartTotal += parseFloat(product.price);
        
        // Add to persistent cart
        await pool.query(
          `INSERT INTO cart_items (user_id, product_id, quantity) 
           VALUES ($1, $2, 1) 
           ON CONFLICT (user_id, product_id) 
           DO UPDATE SET quantity = cart_items.quantity + 1`,
          [user_id, product.id]
        );
      }
    }

    if (matchedProducts.length === 0) {
      return res.json({
        reply: "I couldn't find any exact matches for those items in our store.",
        added_items: [],
        auto_paid: false
      });
    }

    // 4. Auto-Pay Logic
    let autoPaid = false;
    let finalReply = `I've added ${matchedProducts.map(p => p.name).join(', ')} to your cart. The total comes to ₹${cartTotal}.`;

    if (aiData.budget && cartTotal > aiData.budget) {
      finalReply += ` This exceeds your requested budget of ₹${aiData.budget}, so I have not processed the payment.`;
    } else if (prefs.ai_payment_enabled && prefs.preferred_card_id) {
      if (cartTotal <= parseFloat(prefs.ai_payment_threshold)) {
        // Auto-pay is approved!
        autoPaid = true;
        
        // Get card details
        const cardRes = await pool.query('SELECT * FROM payment_methods WHERE id = $1', [prefs.preferred_card_id]);
        const card = cardRes.rows[0];

        // Create the order directly
        const orderId = `AI_ORD_${Date.now()}`;
        await pool.query(
          `INSERT INTO orders (user_id, order_id, total_amount, payment_method_id, payment_method, status, ai_recommendation) 
           VALUES ($1, $2, $3, $4, $5, 'paid', 'Auto-paid by SmartPay Agent within user threshold')`,
          [user_id, orderId, cartTotal, card.id, `${card.provider} ${card.type}`]
        );

        // Clear cart
        await pool.query('DELETE FROM cart_items WHERE user_id = $1', [user_id]);

        finalReply = `I've added ${matchedProducts.length} items to your cart and auto-paid your bill of ₹${cartTotal} using your configured ${card.provider} ${card.type}. This was well within your auto-pay limit of ₹${prefs.ai_payment_threshold}!`;
      } else {
        finalReply += ` The total exceeds your auto-pay limit of ₹${prefs.ai_payment_threshold}. Please proceed to checkout manually to complete your purchase.`;
      }
    } else {
      finalReply += ` You haven't enabled AI auto-pay or selected a card yet. Please proceed to checkout manually.`;
    }

    res.json({
      reply: finalReply,
      added_items: matchedProducts,
      cart_total: cartTotal,
      auto_paid: autoPaid,
      threshold: prefs.ai_payment_threshold
    });

  } catch (err) {
    console.error('Agent chat error:', err);
    res.status(500).json({ error: 'Agent chat failed', details: err.message });
  }
});

module.exports = router;
