const pool = require('../config/db');

/**
 * Get all applicable offers for a given purchase context
 */
async function getApplicableOffers(category, merchantName, cartTotal) {
  const query = `
    SELECT * FROM offers
    WHERE is_active = true
      AND min_transaction <= $1
      AND valid_from <= CURRENT_DATE
      AND valid_until >= CURRENT_DATE
      AND (category IS NULL OR category = $2)
      AND (merchant_name IS NULL OR merchant_name = $3)
    ORDER BY bank_name, card_name
  `;
  const result = await pool.query(query, [cartTotal, category, merchantName]);
  return result.rows;
}

/**
 * Calculate savings for a specific payment method against applicable offers
 */
function calculateSavings(paymentMethod, offers, cartTotal) {
  let cashback = 0;
  let rewardPointsValue = 0;
  let emiSavings = 0;
  let hasNoCostEmi = false;
  const appliedOffers = [];

  // Filter offers matching this payment method
  const matchingOffers = offers.filter(offer =>
    offer.bank_name === paymentMethod.provider &&
    (offer.card_name === null || offer.card_name === paymentMethod.card_name)
  );

  for (const offer of matchingOffers) {
    switch (offer.offer_type) {
      case 'cashback': {
        let cb = 0;
        if (offer.percentage > 0) {
          cb = (cartTotal * parseFloat(offer.percentage)) / 100;
          if (offer.max_cashback) {
            cb = Math.min(cb, parseFloat(offer.max_cashback));
          }
        } else if (offer.max_cashback) {
          // Flat cashback (like UPI scratch cards)
          cb = parseFloat(offer.max_cashback);
        }
        if (cb > cashback) {
          cashback = cb;
          appliedOffers.push({
            type: 'cashback',
            amount: cb,
            description: offer.description
          });
        }
        break;
      }
      case 'reward_points': {
        const basePoints = cartTotal / 100; // 1 point per ₹100 spent (typical)
        const multiplier = parseFloat(offer.reward_multiplier) || 1;
        const pointValue = parseFloat(offer.reward_point_value) || 0;
        const rv = basePoints * multiplier * pointValue;
        if (rv > rewardPointsValue) {
          rewardPointsValue = rv;
          appliedOffers.push({
            type: 'reward_points',
            amount: rv,
            description: offer.description
          });
        }
        break;
      }
      case 'no_cost_emi': {
        // Estimate EMI interest savings (approx 15% annual for 6 months)
        const interestRate = 0.15;
        const months = 6;
        const interest = (cartTotal * interestRate * months) / 12;
        emiSavings = Math.round(interest);
        hasNoCostEmi = true;
        appliedOffers.push({
          type: 'no_cost_emi',
          amount: emiSavings,
          description: offer.description
        });
        break;
      }
    }
  }

  const totalSavings = cashback + rewardPointsValue + emiSavings;
  const effectivePrice = cartTotal - cashback - rewardPointsValue;

  return {
    payment_method: {
      id: paymentMethod.id,
      type: paymentMethod.type,
      provider: paymentMethod.provider,
      card_name: paymentMethod.card_name,
      last_four: paymentMethod.last_four,
      network: paymentMethod.network,
      icon: paymentMethod.icon
    },
    savings: {
      cashback: Math.round(cashback * 100) / 100,
      reward_points_value: Math.round(rewardPointsValue * 100) / 100,
      emi_savings: Math.round(emiSavings * 100) / 100,
      total_savings: Math.round(totalSavings * 100) / 100,
      effective_price: Math.round(effectivePrice * 100) / 100
    },
    has_no_cost_emi: hasNoCostEmi,
    applied_offers: appliedOffers
  };
}

/**
 * Rank all payment methods for a user by savings
 */
async function rankPaymentMethods(userId, cartTotal, category, merchantName) {
  // Fetch user's payment methods
  const methodsResult = await pool.query(
    'SELECT * FROM payment_methods WHERE user_id = $1 AND is_active = true',
    [userId]
  );
  const paymentMethods = methodsResult.rows;

  // Fetch applicable offers
  const offers = await getApplicableOffers(category, merchantName, cartTotal);

  // Calculate savings for each method
  const ranked = paymentMethods.map(method =>
    calculateSavings(method, offers, cartTotal)
  );

  // Sort by total savings descending
  ranked.sort((a, b) => b.savings.total_savings - a.savings.total_savings);

  // Add rank
  ranked.forEach((item, index) => {
    item.rank = index + 1;
  });

  return {
    ranked_options: ranked,
    best_option: ranked[0],
    total_methods_analyzed: ranked.length,
    cart_total: cartTotal,
    category,
    merchant_name: merchantName
  };
}

module.exports = { getApplicableOffers, calculateSavings, rankPaymentMethods };
