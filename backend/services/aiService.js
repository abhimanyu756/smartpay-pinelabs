const { BedrockRuntimeClient, InvokeModelCommand } = require('@aws-sdk/client-bedrock-runtime');
require('dotenv').config();

let bedrockClient = null;

function getBedrockClient() {
  if (!bedrockClient) {
    bedrockClient = new BedrockRuntimeClient({
      region: process.env.AWS_REGION || 'ap-south-1',
      credentials: {
        accessKeyId: process.env.AWS_ACCESS_KEY_ID,
        secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY,
      }
    });
  }
  return bedrockClient;
}

/**
 * Generate AI-powered recommendation explanation
 */
async function generateRecommendation(cartInfo, rankedOptions) {
  const best = rankedOptions.best_option;
  const secondBest = rankedOptions.ranked_options[1];

  const prompt = `You are SmartPay Agent, an AI assistant that helps Indian shoppers choose the optimal payment method at checkout. You are confident, specific, and concise.

Context:
- Purchase: ${cartInfo.items.map(i => i.name).join(', ')}
- Merchant: ${cartInfo.merchant_name}
- Category: ${cartInfo.category}
- Cart Total: ₹${cartInfo.cart_total.toLocaleString('en-IN')}

I've analyzed ${rankedOptions.total_methods_analyzed} payment options. Here are the top results:

Best Option: ${best.payment_method.provider} ${best.payment_method.card_name}
- Cashback: ₹${best.savings.cashback}
- Reward Points Value: ₹${best.savings.reward_points_value}
- EMI Savings: ₹${best.savings.emi_savings}
- Total Savings: ₹${best.savings.total_savings}
- Effective Price: ₹${best.savings.effective_price}
- Offers Applied: ${best.applied_offers.map(o => o.description).join('; ')}

${secondBest ? `Second Best: ${secondBest.payment_method.provider} ${secondBest.payment_method.card_name} — saves ₹${secondBest.savings.total_savings}` : ''}

Generate a recommendation in this exact JSON format:
{
  "headline": "short 5-8 word headline like: HDFC Regalia saves you the most here",
  "explanation": "2-3 sentence explanation of WHY this card is best for THIS specific purchase. Mention exact amounts. Compare with 2nd best option.",
  "tip": "one optional smart tip (like splitting orders, using EMI, or timing advice). Keep it to 1 sentence or null if no relevant tip."
}

Respond ONLY with the JSON. No markdown, no code blocks.`;

  try {
    const client = getBedrockClient();
    const command = new InvokeModelCommand({
      modelId: process.env.BEDROCK_MODEL_ID || 'anthropic.claude-3-sonnet-20240229-v1:0',
      contentType: 'application/json',
      accept: 'application/json',
      body: JSON.stringify({
        anthropic_version: 'bedrock-2023-05-31',
        max_tokens: 300,
        messages: [{ role: 'user', content: prompt }]
      })
    });

    const response = await client.send(command);
    const responseBody = JSON.parse(new TextDecoder().decode(response.body));
    const content = responseBody.content[0].text;

    // Parse JSON from response
    const aiResponse = JSON.parse(content);
    return aiResponse;
  } catch (err) {
    console.error('Bedrock AI error (using fallback):', err.message);
    return generateFallbackRecommendation(cartInfo, rankedOptions);
  }
}

/**
 * Template-based fallback when AI is unavailable
 */
function generateFallbackRecommendation(cartInfo, rankedOptions) {
  const best = rankedOptions.best_option;
  const secondBest = rankedOptions.ranked_options[1];
  const diff = secondBest
    ? (best.savings.total_savings - secondBest.savings.total_savings).toFixed(2)
    : 0;

  const savingsParts = [];
  if (best.savings.cashback > 0) savingsParts.push(`₹${best.savings.cashback} cashback`);
  if (best.savings.reward_points_value > 0) savingsParts.push(`₹${best.savings.reward_points_value} in reward points`);
  if (best.savings.emi_savings > 0) savingsParts.push(`₹${best.savings.emi_savings} in EMI interest saved`);

  const headline = `${best.payment_method.provider} ${best.payment_method.card_name} saves you ₹${best.savings.total_savings}`;

  let explanation = `For this ₹${cartInfo.cart_total.toLocaleString('en-IN')} ${cartInfo.category} purchase on ${cartInfo.merchant_name}, ${best.payment_method.provider} ${best.payment_method.card_name} gives you ${savingsParts.join(' + ')}.`;

  if (secondBest && diff > 0) {
    explanation += ` That's ₹${diff} more than ${secondBest.payment_method.provider} ${secondBest.payment_method.card_name} (₹${secondBest.savings.total_savings} savings).`;
  }

  let tip = null;
  if (best.has_no_cost_emi && cartInfo.cart_total > 10000) {
    tip = `Consider the no-cost EMI option to spread ₹${cartInfo.cart_total.toLocaleString('en-IN')} over 6 months at zero extra cost.`;
  }

  return { headline, explanation, tip };
}

module.exports = { generateRecommendation, generateFallbackRecommendation, getBedrockClient };
