const express = require('express');
const router = express.Router();
const { BedrockRuntimeClient, InvokeModelCommand } = require('@aws-sdk/client-bedrock-runtime');
const { rankPaymentMethods } = require('../services/offerEngine');
const { generateRecommendation } = require('../services/aiService');
const pool = require('../config/db');

let bedrockClient = null;
function getBedrockClient() {
  if (!bedrockClient) {
    bedrockClient = new BedrockRuntimeClient({
      region: process.env.AWS_REGION || 'us-east-1',
      credentials: {
        accessKeyId: process.env.AWS_ACCESS_KEY_ID,
        secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY,
      }
    });
  }
  return bedrockClient;
}

/**
 * Smart product search — scores each product by how many query words match its name/category.
 * Returns the best match or null. Requires strong signal to avoid false positives.
 */
async function findBestProduct(queryText, excludeIds = []) {
  const allProducts = await pool.query('SELECT * FROM products');

  const queryLower = queryText.toLowerCase().trim();
  const queryWords = queryLower.split(/\s+/).filter(w => w.length > 2);
  let bestProduct = null;
  let bestScore = 0;

  for (const product of allProducts.rows) {
    if (excludeIds.includes(product.id)) continue;

    const nameLower = product.name.toLowerCase();
    let score = 0;

    // Exact full name match (AI should return these)
    if (nameLower === queryLower) {
      score += 100;
    }
    // Name contains the full query string
    else if (nameLower.includes(queryLower)) {
      score += 50;
    }
    // Query contains the product's short name (e.g. query="High Protein Fresh Paneer - 400g" contains "paneer")
    else if (queryLower.includes(nameLower.split(' - ')[0].toLowerCase())) {
      score += 30;
    }

    // Score individual words — only count words 3+ chars to avoid noise
    let nameHits = 0;
    for (const word of queryWords) {
      if (nameLower.includes(word)) {
        nameHits++;
        score += 3;
      } else if (product.category?.toLowerCase().includes(word)) {
        score += 1;
      }
    }

    // Require at least one word to hit the product name (not just description/category)
    if (score < 50 && nameHits === 0) {
      score = 0;
    }

    if (score > bestScore) {
      bestScore = score;
      bestProduct = product;
    }
  }

  // Require meaningful match — at least one significant word in the name
  return bestScore >= 3 ? bestProduct : null;
}

// POST /api/agent/analyze — SmartPay Agent core endpoint
router.post('/analyze', async (req, res) => {
  try {
    const { user_id = 1, cart_total, merchant_name, category, items = [] } = req.body;

    if (!cart_total || !merchant_name || !category) {
      return res.status(400).json({
        error: 'Missing required fields: cart_total, merchant_name, category'
      });
    }

    const ranked = await rankPaymentMethods(user_id, cart_total, category, merchant_name);
    const cartInfo = { cart_total, merchant_name, category, items };
    const aiResponse = await generateRecommendation(cartInfo, ranked);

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

// POST /api/agent/chat — Natural language shopping with agentic UI navigation
router.post('/chat', async (req, res) => {
  try {
    const { user_id = 1, message } = req.body;

    if (!message) {
      return res.status(400).json({ error: 'Message is required' });
    }

    // 1. Fetch all products to give AI the exact catalog
    const catalogResult = await pool.query('SELECT id, name, price, category FROM products ORDER BY category, name');
    const catalogList = catalogResult.rows.map(p => `- "${p.name}" (₹${p.price}, ${p.category})`).join('\n');

    // 2. Extract items using Bedrock AI — give it the EXACT product catalog
    const prompt = `You are a shopping assistant for SmartPay, a protein-focused grocery store. A user said: "${message}"

Here is our COMPLETE product catalog (these are the ONLY products we sell):
${catalogList}

STRICT RULES:
1. The user's message contains one or more product requests. Identify each distinct item the user wants.
2. For each requested item, find the SINGLE best matching product from the catalog above. Use the EXACT product name from the catalog.
3. Return exactly ONE product per requested item. Do NOT return multiple products for a single request.
   - "paneer" → pick ONE paneer product (the most popular/basic one: "High Protein Fresh Paneer - 400g")
   - "chicken" → pick ONE chicken product (the most popular one: "Grilled Chicken Breast - 500g (Cooked & Frozen)")
   - "oats" → pick ONE oats product (the basic one: "High Protein Rolled Oats - 1kg")
4. If a requested item has NO match in our catalog at all, put it in "not_found". Examples of items we do NOT sell: protein powder, whey protein, protein shake, milk, eggs (raw), bread, rice, dal, fruits.
5. Do NOT substitute unrelated products. "protein powder" is NOT the same as "paneer" or "oats". If we don't sell it, it goes in not_found.
6. If the user mentions a budget, include it. Otherwise null.

Respond ONLY with a JSON object:
{
  "items": ["High Protein Fresh Paneer - 400g"],
  "not_found": ["protein powder"],
  "budget": 5000,
  "intent": "buy",
  "friendly_reply": "I found paneer for you, but we don't carry protein powder."
}

intent: "buy" (purchase), "browse" (looking around), "info" (asking questions).`;

    const client = getBedrockClient();

    const command = new InvokeModelCommand({
      modelId: process.env.BEDROCK_MODEL_ID || 'anthropic.claude-3-sonnet-20240229-v1:0',
      contentType: 'application/json',
      accept: 'application/json',
      body: JSON.stringify({
        anthropic_version: 'bedrock-2023-05-31',
        max_tokens: 500,
        messages: [{ role: 'user', content: prompt }]
      })
    });

    const aiRes = await client.send(command);
    const aiText = JSON.parse(new TextDecoder().decode(aiRes.body)).content[0].text;
    const aiData = JSON.parse(aiText.substring(aiText.indexOf('{'), aiText.lastIndexOf('}') + 1));

    // If user is just browsing or asking info, reply without actions
    if (aiData.intent === 'info' || aiData.intent === 'browse') {
      return res.json({
        reply: aiData.friendly_reply || "I can help you find protein-rich products. Just tell me what you'd like to buy!",
        added_items: [],
        cart_total: 0,
        actions: []
      });
    }

    // 3. Match AI-returned names to actual DB products using scored search
    const matchedProducts = [];
    const notFoundItems = [];
    let cartTotal = 0;
    const usedIds = [];

    for (const itemName of (aiData.items || [])) {
      const product = await findBestProduct(itemName, usedIds);

      if (product) {
        matchedProducts.push(product);
        usedIds.push(product.id);
        cartTotal += parseFloat(product.price);
      } else {
        notFoundItems.push(itemName);
      }
    }

    // Also add any items the AI explicitly marked as not found
    if (aiData.not_found && aiData.not_found.length > 0) {
      for (const nf of aiData.not_found) {
        if (!notFoundItems.includes(nf)) {
          notFoundItems.push(nf);
        }
      }
    }

    if (matchedProducts.length === 0) {
      const notFoundMsg = notFoundItems.length > 0
        ? `I couldn't find "${notFoundItems.join('", "')}" in our store.`
        : "I couldn't find any matching products.";

      return res.json({
        reply: `${notFoundMsg}\n\nWe carry: oats, chicken, paneer, yogurt, and protein meals. Try asking for something specific like "grilled chicken" or "greek yogurt"!`,
        added_items: [],
        cart_total: 0,
        actions: [],
        not_found: notFoundItems
      });
    }

    // 4. Build step-by-step agentic actions (slower for demo)
    const actions = [];
    let delay = 0;

    // Step: Navigate to products page
    actions.push({
      type: 'NAVIGATE',
      path: '/',
      label: 'Searching products catalog...',
      icon: 'search',
      delay_ms: delay
    });
    delay += 2500;

    // Step: For each product, add it with a nice delay between each
    for (const product of matchedProducts) {
      actions.push({
        type: 'ADD_TO_CART',
        label: `Adding "${product.name}" — ₹${parseFloat(product.price).toFixed(0)}`,
        icon: 'cart',
        product_id: product.id,
        product_name: product.name,
        product_price: product.price,
        delay_ms: delay
      });
      delay += 2000;
    }

    // Step: Navigate to cart
    actions.push({
      type: 'NAVIGATE',
      path: '/cart',
      label: `Opening cart — ${matchedProducts.length} items, ₹${cartTotal.toFixed(0)}`,
      icon: 'cart',
      delay_ms: delay
    });
    delay += 3000;

    // Step: Navigate to checkout with auto-pay flag
    actions.push({
      type: 'NAVIGATE',
      path: '/checkout?auto=1',
      label: 'Finding the best payment method...',
      icon: 'card',
      delay_ms: delay
    });
    delay += 4000;

    // Step: Auto-pay indicator
    actions.push({
      type: 'SHOW_STEP',
      label: 'Selecting best card & opening Pine Labs checkout...',
      icon: 'check',
      delay_ms: delay
    });

    const itemNames = matchedProducts.map(p => p.name).join(', ');

    // Build reply
    let replyParts = [];
    replyParts.push(`Found ${matchedProducts.length} item${matchedProducts.length > 1 ? 's' : ''}: ${itemNames}.`);
    replyParts.push(`Total: ₹${cartTotal.toFixed(0)}.`);

    if (notFoundItems.length > 0) {
      replyParts.push(`\n\nCouldn't find: "${notFoundItems.join('", "')}". These are not available in our store.`);
    }

    replyParts.push('\nWatch me add them to cart, find the best payment method, and pay via Pine Labs!');

    res.json({
      reply: replyParts.join(' '),
      added_items: matchedProducts,
      cart_total: cartTotal,
      not_found: notFoundItems,
      actions
    });

  } catch (err) {
    console.error('Agent chat error:', err);
    res.status(500).json({ error: 'Agent chat failed', details: err.message });
  }
});

module.exports = router;
