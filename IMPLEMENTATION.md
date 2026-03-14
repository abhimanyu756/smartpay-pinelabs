# SmartPay Agent — Implementation Document
## Pine Labs AI Hackathon | 14th March 2026

---

## 1. WHAT WE'RE BUILDING

**SmartPay Agent** — An AI-powered intelligent checkout system that automatically evaluates all available payment methods (credit cards, debit cards, UPI, BNPL, wallets) against live offers, cashback, and reward points, then recommends the optimal payment method at checkout via Pine Labs Plural gateway.

### Core User Flow
```
User browses products → Adds to cart → Reaches checkout
    → SmartPay Agent activates
    → Reads: cart value, merchant category, user's saved payment methods
    → Evaluates: offers, cashbacks, reward points, EMI options for each method
    → Recommends: "Pay with HDFC Regalia — Save ₹743 (12% cashback + 2x points)"
    → User clicks "Pay with recommended method"
    → Pine Labs Plural API processes the payment
    → Shows savings summary post-payment
```

---

## 2. ARCHITECTURE

```
┌─────────────────────────────────────────────────────────────┐
│                     FRONTEND (React)                         │
│                                                              │
│  ┌──────────┐  ┌──────────────┐  ┌────────────────────────┐ │
│  │ Product   │  │  Cart Page   │  │   Checkout Page         │ │
│  │ Catalog   │→ │              │→ │  ┌──────────────────┐  │ │
│  │           │  │              │  │  │ SmartPay Agent    │  │ │
│  │           │  │              │  │  │ Recommendation    │  │ │
│  │           │  │              │  │  │ Panel (★ HERO)    │  │ │
│  │           │  │              │  │  └──────────────────┘  │ │
│  │           │  │              │  │  ┌──────────────────┐  │ │
│  │           │  │              │  │  │ Pine Labs Plural  │  │ │
│  │           │  │              │  │  │ Payment Checkout  │  │ │
│  │           │  │              │  │  └──────────────────┘  │ │
│  └──────────┘  └──────────────┘  └────────────────────────┘ │
└─────────────────────┬───────────────────────────────────────┘
                      │ API Calls
                      ▼
┌─────────────────────────────────────────────────────────────┐
│                   BACKEND (Express.js)                        │
│                                                              │
│  ┌──────────────┐  ┌──────────────┐  ┌───────────────────┐  │
│  │ /api/products │  │ /api/analyze  │  │ /api/payment      │  │
│  │ Product CRUD  │  │ AI Agent     │  │ Pine Labs Plural  │  │
│  │               │  │ Endpoint     │  │ Integration       │  │
│  └──────────────┘  └──────┬───────┘  └───────────────────┘  │
│                           │                                   │
│                    ┌──────▼───────┐                           │
│                    │ AI Engine    │                           │
│                    │ (Bedrock/    │                           │
│                    │  Claude)     │                           │
│                    └──────┬───────┘                           │
│                           │                                   │
│                    ┌──────▼───────┐                           │
│                    │ Offers DB    │                           │
│                    │ (PostgreSQL) │                           │
│                    └──────────────┘                           │
└─────────────────────────────────────────────────────────────┘
```

---

## 3. DATABASE SCHEMA (PostgreSQL)

### Table: `products`
```sql
CREATE TABLE products (
    id SERIAL PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    description TEXT,
    price DECIMAL(10,2) NOT NULL,
    category VARCHAR(100) NOT NULL,        -- electronics, fashion, grocery, travel, etc.
    merchant_name VARCHAR(255) NOT NULL,
    image_url VARCHAR(500),
    created_at TIMESTAMP DEFAULT NOW()
);
```

### Table: `payment_methods`
```sql
CREATE TABLE payment_methods (
    id SERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL,
    type VARCHAR(50) NOT NULL,              -- credit_card, debit_card, upi, wallet, bnpl
    provider VARCHAR(100) NOT NULL,         -- HDFC, ICICI, SBI, Paytm, etc.
    card_name VARCHAR(255),                 -- "Regalia", "Amazon Pay ICICI", etc.
    last_four VARCHAR(4),
    network VARCHAR(50),                    -- visa, mastercard, rupay
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP DEFAULT NOW()
);
```

### Table: `offers`
```sql
CREATE TABLE offers (
    id SERIAL PRIMARY KEY,
    bank_name VARCHAR(100) NOT NULL,        -- HDFC, ICICI, SBI, Axis, etc.
    card_name VARCHAR(255),                 -- NULL means all cards from this bank
    offer_type VARCHAR(50) NOT NULL,        -- cashback, discount, reward_points, no_cost_emi
    category VARCHAR(100),                  -- electronics, fashion, grocery, NULL = all
    merchant_name VARCHAR(255),             -- NULL = all merchants
    min_transaction DECIMAL(10,2) DEFAULT 0,
    max_cashback DECIMAL(10,2),
    percentage DECIMAL(5,2),                -- cashback/discount percentage
    reward_multiplier DECIMAL(3,1),         -- e.g., 2.0 for 2x points
    reward_point_value DECIMAL(5,4),        -- rupee value per point (e.g., 0.50)
    valid_from DATE,
    valid_until DATE,
    description TEXT,
    terms TEXT,
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP DEFAULT NOW()
);
```

### Table: `user_preferences`
```sql
CREATE TABLE user_preferences (
    id SERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL,
    preferred_upi_limit DECIMAL(10,2) DEFAULT 2000,  -- prefer UPI below this amount
    preferred_card_id INTEGER REFERENCES payment_methods(id),
    avoid_emi BOOLEAN DEFAULT false,
    created_at TIMESTAMP DEFAULT NOW()
);
```

### Table: `transactions`
```sql
CREATE TABLE transactions (
    id SERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL,
    order_id VARCHAR(255),                  -- Pine Labs order ID
    product_id INTEGER REFERENCES products(id),
    payment_method_id INTEGER REFERENCES payment_methods(id),
    amount DECIMAL(10,2) NOT NULL,
    savings DECIMAL(10,2) DEFAULT 0,
    ai_recommendation TEXT,                 -- what the agent recommended
    pine_labs_status VARCHAR(50),
    created_at TIMESTAMP DEFAULT NOW()
);
```

---

## 4. MOCK OFFERS DATABASE (Seed Data)

This is the **KEY differentiator**. We pre-populate realistic offers based on actual bank offers in India (March 2026 style):

```
HDFC Regalia Credit Card:
  - 5% cashback on electronics (max ₹1500), Amazon/Flipkart
  - 2x reward points on all online purchases (1 point = ₹0.50)
  - No-cost EMI on purchases > ₹5000

ICICI Amazon Pay Credit Card:
  - 5% back on Amazon purchases (unlimited)
  - 2% back on paying via Amazon Pay at partners
  - 1% back on all other purchases

SBI SimplyCLICK Credit Card:
  - 10x reward points on partner sites (Amazon, Cleartrip, etc.)
  - 5x reward points on all online spends
  - 1 point = ₹0.25

Axis Flipkart Credit Card:
  - 5% unlimited cashback on Flipkart/Myntra
  - 4% on preferred partner brands
  - 1.5% on all other purchases

Paytm UPI:
  - ₹50 cashback on first UPI transaction > ₹500
  - Scratch card up to ₹100 on utilities

HDFC Debit Card:
  - 1% cashback on all online (max ₹200/month)

ICICI UPI:
  - ₹25 cashback on transactions > ₹1000 (grocery category)

Simpl (BNPL):
  - ₹100 off on first purchase > ₹500
  - No interest for 15 days
```

---

## 5. API ENDPOINTS

### Backend Routes

```
AUTH / SETUP:
  POST   /api/auth/login              → Simple mock login (returns user_id)

PRODUCTS:
  GET    /api/products                 → List all products (with category filter)
  GET    /api/products/:id             → Single product detail

CART:
  POST   /api/cart/add                 → Add item to cart (session-based)
  GET    /api/cart                     → Get current cart
  DELETE /api/cart/:itemId             → Remove from cart

SMARTPAY AGENT (★ CORE):
  POST   /api/agent/analyze            → THE main endpoint
    Request:
      {
        "user_id": 1,
        "cart_total": 15999,
        "merchant_name": "Amazon",
        "category": "electronics",
        "items": [{"name": "Wireless Headphones", "price": 15999}]
      }
    Response:
      {
        "recommendation": {
          "payment_method": "HDFC Regalia Credit Card",
          "savings_breakdown": {
            "cashback": 799.95,
            "reward_points_value": 160,
            "total_savings": 959.95
          },
          "effective_price": 15039.05,
          "reason": "HDFC Regalia gives 5% cashback on electronics at Amazon (₹799.95) plus 2x reward points worth ₹160. This is your best option by ₹610 compared to the next best card.",
          "confidence": "high"
        },
        "all_options": [
          {
            "rank": 1,
            "method": "HDFC Regalia Credit Card",
            "total_savings": 959.95,
            "breakdown": {...}
          },
          {
            "rank": 2,
            "method": "ICICI Amazon Pay Credit Card",
            "total_savings": 799.95,
            "breakdown": {...}
          },
          {
            "rank": 3,
            "method": "SBI SimplyCLICK",
            "total_savings": 399.90,
            "breakdown": {...}
          },
          ...
        ],
        "ai_explanation": "For this ₹15,999 electronics purchase on Amazon, I analyzed 6 payment methods. HDFC Regalia wins because it stacks a 5% category cashback with 2x reward points — a combination other cards can't match here."
      }

PINE LABS PAYMENT:
  POST   /api/payment/create-order     → Creates order via Pine Labs Plural API
    Request:
      {
        "user_id": 1,
        "amount": 15999,
        "payment_method_id": 2,
        "product_ids": [1]
      }
    Response:
      {
        "order_id": "PLO_xxxx",
        "payment_url": "https://...",      → Redirect to Pine Labs checkout
        "status": "CREATED"
      }

  POST   /api/payment/callback          → Webhook from Pine Labs after payment
  GET    /api/payment/status/:orderId   → Check payment status

SAVINGS DASHBOARD:
  GET    /api/savings/:userId           → Total savings history
```

---

## 6. AI AGENT LOGIC (The Brain)

### How the Agent Works (Step by Step)

```
INPUT: cart_total, category, merchant, user_id

STEP 1: Fetch user's payment methods from DB
STEP 2: Fetch all applicable offers from DB
        → Filter by: category match, merchant match, min_transaction, valid dates
STEP 3: For each payment method, calculate:
        → cashback_amount = min(cart_total * percentage, max_cashback)
        → reward_points_value = (cart_total / slab) * multiplier * point_value
        → emi_savings (if no-cost EMI applicable)
        → net_effective_cost = cart_total - total_savings
STEP 4: Rank all methods by net_effective_cost (ascending)
STEP 5: Send top 3 options + context to LLM (Claude via Bedrock)
        → LLM generates human-readable explanation
        → "Why this card is best for THIS specific purchase"
STEP 6: Return ranked list + AI explanation
```

### What the LLM Does (Claude/Bedrock)

The LLM is NOT doing the calculation. The calculation is deterministic (Step 3-4).

The LLM does:
1. **Natural language explanation** — "Use HDFC Regalia because..."
2. **Contextual tips** — "If you can split this into 2 orders below ₹10K, you'd save an extra ₹200"
3. **User preference reasoning** — "I know you usually prefer UPI for small purchases, but for this ₹16K purchase, the card cashback far outweighs UPI convenience"

### LLM Prompt Template
```
You are SmartPay Agent, an AI assistant that helps users choose the optimal payment method.

Context:
- Cart: {items} from {merchant_name}
- Total: ₹{cart_total}
- Category: {category}

I've calculated the following savings for each payment method:
{ranked_options_json}

The best option is {top_option.method} with savings of ₹{top_option.savings}.

Generate a brief, confident recommendation (2-3 sentences) explaining:
1. WHY this card is best for this specific purchase
2. The specific savings amount and how it's calculated
3. How much more they save vs the 2nd best option

Keep it conversational and specific. No generic advice.
```

---

## 7. PINE LABS PLURAL API INTEGRATION

### Authentication Flow
```
Base URL (Test): https://pluraluat.v2.pinepg.in/api/pay/v1

Step 1: Generate Token
POST /api/pay/v1/token
Headers:
  Content-Type: application/json
  Request-Timestamp: <ISO 8601 UTC>
  Request-ID: <GUID>
Body:
  {
    "client_id": "<YOUR_CLIENT_ID>",
    "client_secret": "<YOUR_CLIENT_SECRET>",
    "grant_type": "client_credentials"
  }
Response:
  {
    "access_token": "eyJhbG...",
    "token_type": "Bearer",
    "expires_in": 3600
  }

Step 2: Create Order
POST /api/pay/v1/orders
Headers:
  Authorization: Bearer <access_token>
  Content-Type: application/json
  Request-Timestamp: <ISO 8601 UTC>
  Request-ID: <GUID>
Body:
  {
    "merchant_order_reference": "SMARTPAY_ORD_001",
    "order_amount": {
      "value": 1599900,          ← amount in paisa
      "currency": "INR"
    },
    "purchase_details": {
      "customer": {
        "email_id": "user@example.com",
        "first_name": "John",
        "last_name": "Doe",
        "customer_id": "CUST_001",
        "mobile_number": "9999999999"
      }
    },
    "callback_url": "http://localhost:3001/api/payment/callback"
  }

Step 3: Redirect user to Pine Labs checkout page (URL from order response)
Step 4: Handle callback after payment completion
```

---

## 8. PROJECT STRUCTURE

```
pine-labs/
├── backend/
│   ├── package.json
│   ├── server.js                    ← Express app entry point
│   ├── config/
│   │   ├── db.js                    ← PostgreSQL connection
│   │   └── env.js                   ← Environment variables
│   ├── routes/
│   │   ├── products.js
│   │   ├── cart.js
│   │   ├── agent.js                 ← ★ SmartPay AI agent endpoint
│   │   └── payment.js               ← Pine Labs Plural integration
│   ├── services/
│   │   ├── offerEngine.js           ← ★ Core calculation logic
│   │   ├── aiService.js             ← AWS Bedrock/Claude integration
│   │   └── pinelabsService.js       ← Plural API wrapper
│   ├── db/
│   │   ├── schema.sql               ← All CREATE TABLE statements
│   │   └── seed.sql                 ← Mock products, offers, payment methods
│   └── middleware/
│       └── auth.js                  ← Simple user session
│
├── frontend/
│   ├── package.json
│   ├── public/
│   ├── src/
│   │   ├── App.jsx
│   │   ├── index.jsx
│   │   ├── components/
│   │   │   ├── Navbar.jsx
│   │   │   ├── ProductCard.jsx
│   │   │   ├── Cart.jsx
│   │   │   ├── SmartPayPanel.jsx    ← ★ The hero AI recommendation UI
│   │   │   ├── PaymentOption.jsx
│   │   │   ├── SavingsBadge.jsx
│   │   │   └── CheckoutPage.jsx
│   │   ├── pages/
│   │   │   ├── Home.jsx             ← Product listing
│   │   │   ├── ProductDetail.jsx
│   │   │   ├── CartPage.jsx
│   │   │   ├── Checkout.jsx         ← Main checkout with SmartPay
│   │   │   └── PaymentSuccess.jsx   ← Post-payment savings summary
│   │   ├── services/
│   │   │   └── api.js               ← Axios API client
│   │   └── context/
│   │       └── CartContext.jsx       ← Cart state management
│   └── tailwind.config.js
│
├── IMPLEMENTATION.md                 ← This file
└── README.md
```

---

## 9. HOUR-BY-HOUR EXECUTION PLAN (6 Hours)

### Hour 0-0.5: Setup (30 min)
- [ ] Initialize backend: `npm init`, install express, pg, cors, axios, dotenv
- [ ] Initialize frontend: `npx create-react-app` or Vite, install tailwind, axios, react-router
- [ ] Create PostgreSQL database, run schema.sql
- [ ] Run seed.sql (products + offers + payment methods)
- [ ] Verify DB connection
- [ ] Set up .env with Pine Labs credentials + Bedrock keys

### Hour 0.5-1.5: Backend Core (60 min)
- [ ] Express server with CORS, JSON middleware
- [ ] DB connection pool (pg)
- [ ] Product routes (GET /products, GET /products/:id)
- [ ] Cart routes (in-memory or session-based — skip DB for cart to save time)
- [ ] ★ Offer Engine service (offerEngine.js) — the calculation logic
- [ ] ★ Agent route (POST /agent/analyze) — calls offer engine + returns ranked options

### Hour 1.5-2.5: AI Integration + Pine Labs (60 min)
- [ ] AWS Bedrock client setup (aiService.js)
- [ ] LLM prompt template for recommendation explanation
- [ ] Test agent endpoint end-to-end (Postman/curl)
- [ ] Pine Labs token generation (pinelabsService.js)
- [ ] Pine Labs create order
- [ ] Payment callback handler
- [ ] Test payment flow with Pine Labs test credentials

### Hour 2.5-4.5: Frontend (120 min)
- [ ] Project setup with React Router + Tailwind
- [ ] Navbar + layout
- [ ] Home page — product grid (use nice mock product images)
- [ ] Cart page — items, total, "Proceed to Checkout" button
- [ ] ★ Checkout page with SmartPay Agent panel:
  - Animated "Analyzing your payment options..." loading state
  - Top recommendation card (highlighted, green savings badge)
  - "Why this card?" AI explanation section
  - All options ranked below with savings comparison
  - "Pay with [recommended method]" CTA button
- [ ] Pine Labs checkout redirect / iframe
- [ ] Payment success page with savings summary

### Hour 4.5-5.5: Polish + Edge Cases (60 min)
- [ ] Different cart scenarios (low value → UPI wins, high value → card wins, specific merchant → specific card wins)
- [ ] Loading states, error handling
- [ ] Savings animation (counter going up)
- [ ] "You saved ₹X this month" dashboard widget
- [ ] Mobile responsive
- [ ] Clean up UI — colors, spacing, typography

### Hour 5.5-6.0: Demo Prep (30 min)
- [ ] Prepare 3 demo scenarios:
  1. ₹999 grocery purchase → UPI recommended (convenience + small cashback)
  2. ₹15,999 electronics on Amazon → HDFC Regalia (5% cashback + 2x points)
  3. ₹45,000 laptop → No-cost EMI on HDFC recommended (save on interest)
- [ ] Test full flow end-to-end for each scenario
- [ ] Prepare talking points for judges

---

## 10. DEMO SCENARIOS (For Judges)

### Scenario 1: Small Grocery Purchase (₹999 on BigBasket)
```
Agent recommends: Paytm UPI
Savings: ₹50 cashback (scratch card offer)
Why: "For small purchases under ₹2000, UPI is fastest.
      Paytm UPI has an active ₹50 cashback on grocery > ₹500.
      Your cards would only give ₹10-15 here."
```

### Scenario 2: Mid-Range Electronics (₹15,999 Headphones on Amazon)
```
Agent recommends: HDFC Regalia Credit Card
Savings: ₹959.95 (₹799.95 cashback + ₹160 reward points)
Why: "HDFC Regalia stacks 5% Amazon electronics cashback with 2x
      reward points. That's ₹610 more savings than your next best
      option (ICICI Amazon Pay at ₹349.95)."
```

### Scenario 3: High-Value Purchase (₹45,000 Laptop on Flipkart)
```
Agent recommends: HDFC Regalia — No Cost EMI (6 months)
Savings: ₹3,847 (₹1,500 cashback cap + ₹2,347 EMI interest waived)
Why: "At ₹45K, the no-cost EMI saves you ₹2,347 in interest over
      6 months. Combined with the ₹1,500 max cashback on electronics,
      total benefit is ₹3,847. Axis Flipkart Card gives 5% unlimited
      (₹2,250) but no EMI benefit."
```

---

## 11. KEY TECHNICAL DECISIONS

| Decision | Choice | Why |
|----------|--------|-----|
| Cart storage | In-memory (Express session) | Skip DB complexity, 6-hour constraint |
| Offer data | Pre-seeded PostgreSQL | No real bank APIs exist publicly |
| AI role | Explanation only, not calculation | Deterministic math is more reliable than LLM math |
| LLM provider | AWS Bedrock (Claude) | Given by hackathon organizers |
| Payment gateway | Pine Labs Plural (test mode) | Hackathon requirement |
| Auth | Simple mock (user_id in header) | No time for real auth |
| Frontend | React + Tailwind + Vite | Fast to build, looks clean |
| State management | React Context | Overkill to add Redux for this scope |

---

## 12. WHAT MAKES THIS IMPRESSIVE FOR JUDGES

1. **Real Pine Labs Integration** — Not just a mockup, actual payment flow
2. **AI adds genuine value** — Not bolted-on AI, the recommendation engine IS the product
3. **Deterministic + AI hybrid** — Math does the ranking, AI explains the "why" (shows engineering maturity)
4. **Multiple demo scenarios** — Shows it works across categories, amounts, and payment types
5. **Quantifiable savings** — Every screen shows exact rupee amounts saved
6. **Clean UI** — Tailwind makes it look polished fast
7. **Business case is real** — Every person with multiple cards has this problem

---

## 13. RISKS & MITIGATIONS

| Risk | Mitigation |
|------|-----------|
| Pine Labs API issues | Have a mock fallback that simulates the payment flow |
| Bedrock credentials late | Offer engine works without AI; add AI explanation as a layer on top |
| DB setup takes too long | Have seed.sql ready to copy-paste; test locally tonight |
| Frontend takes too long | Build Checkout page FIRST (the hero), then work backwards |
| Demo breaks live | Pre-record a backup video of the full flow |

---

## 14. ENV VARIABLES NEEDED

```env
# PostgreSQL
DB_HOST=localhost
DB_PORT=5432
DB_NAME=smartpay
DB_USER=postgres
DB_PASSWORD=yourpassword

# Pine Labs Plural API
PINELABS_BASE_URL=https://pluraluat.v2.pinepg.in/api/pay/v1
PINELABS_CLIENT_ID=your_client_id
PINELABS_CLIENT_SECRET=your_client_secret

# AWS Bedrock (get tomorrow)
AWS_REGION=ap-south-1
AWS_ACCESS_KEY_ID=your_key
AWS_SECRET_ACCESS_KEY=your_secret
BEDROCK_MODEL_ID=anthropic.claude-3-sonnet-20240229-v1:0

# App
BACKEND_PORT=3001
FRONTEND_PORT=3000
```

---

## 15. TONIGHT'S PREP CHECKLIST

- [ ] Read this document fully, flag anything unclear
- [ ] Set up PostgreSQL database `smartpay`
- [ ] Initialize both projects (backend + frontend) with dependencies
- [ ] Test Pine Labs API: generate token + create a test order
- [ ] Have seed.sql ready with all mock data
- [ ] Have the 3 demo scenarios written down on paper
- [ ] Get a good night's sleep — 6 hours of focused coding requires energy
