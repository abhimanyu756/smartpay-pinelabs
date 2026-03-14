# SmartPay Agent — AI-Powered Payment Optimization

### Pine Labs AI Hackathon | March 2026 | Bangalore
**Built by:** Abhimanyu Kumar (Solo)

---

## The Problem

Every Indian consumer today has 5-10 payment options — multiple credit cards, debit cards, UPI apps, and BNPL services. Each bank runs different offers every month: cashback on groceries with HDFC, reward points on dining with SBI, flat discounts on Swiggy with ICICI, and so on.

**But here's the thing — nobody has the time or patience to compare all these offers at checkout.**

What actually happens:
- People default to one card for everything and miss out on hundreds of rupees in savings every month
- Bank offers go unused because users don't even know they exist
- Even if you check offers manually, the math is complex — cashback percentages, reward point multipliers, minimum transaction amounts, max cashback caps — it's a headache

**The result?** Indians collectively leave crores of rupees in savings on the table every single month, and banks end up with underutilized offer budgets.

This is a lose-lose situation. Consumers overpay, and banks don't get the engagement they're paying for.

---

## Our Approach

We asked ourselves: **What if an AI agent could do all this comparison in real-time, every single time you checkout?**

Not a static "offers page" that nobody reads. Not a coupon aggregator. An actual intelligent agent that:

1. **Knows your wallet** — All your cards, UPI handles, BNPL options
2. **Knows every live offer** — Cashback deals, reward multipliers, merchant-specific discounts, EMI options
3. **Does the math instantly** — Calculates the effective price for each payment method considering ALL applicable offers
4. **Tells you exactly what to do** — "Pay with HDFC Regalia. You'll save ₹34.86 — ₹29.88 from the 12% Country Delight cashback + ₹4.98 in 4x reward points"

And here's the cool part — it doesn't just recommend. **It can actually execute the entire purchase for you.** You say "buy chicken and yogurt" in natural language, and the AI agent navigates through the app, adds items to cart, picks the best card, and opens the Pine Labs payment page. All while you watch.

---

## The Solution: SmartPay Agent

SmartPay Agent is a full-stack e-commerce platform (focused on protein-rich groceries) with an embedded AI payment optimizer. It's built on top of **Pine Labs Plural API** for real payments and **AWS Bedrock (Claude)** for AI intelligence.

### How It Works — The Three Layers

**Layer 1: The Offer Engine (Rule-Based)**
This is the backbone. A deterministic engine that matches every payment method against every applicable offer. It handles the math — percentage calculations, cap limits, reward point conversions, stacking multiple offers. No AI hallucination here, just pure math.

**Layer 2: The AI Brain (Claude via AWS Bedrock)**
Takes the offer engine's raw calculations and turns them into human-understandable recommendations. It explains *why* HDFC Regalia is better than SBI SimplyCLICK for this specific purchase. It also powers the natural language chat — understanding "I want chicken and paneer under 2k" and mapping it to real products.

**Layer 3: The Agentic UI (Real-Time Navigation)**
This is what makes it a true AI *agent*, not just an AI *assistant*. When you tell the agent what you want to buy, it doesn't just respond with text — it **takes control of the browser** and visually navigates you through the entire flow:

```
You say: "buy chicken and yogurt"
                ↓
    AI searches the product catalog
                ↓
    Navigates to the Products page
                ↓
    Adds "Grilled Chicken Breast" to cart ✓
                ↓
    Adds "Greek Yogurt - Natural" to cart ✓
                ↓
    Opens your Cart page
                ↓
    Navigates to Checkout
                ↓
    Analyzes 8 payment methods in real-time
                ↓
    Selects "HDFC Regalia" (saves ₹34.86)
                ↓
    Opens Pine Labs payment gateway
                ↓
    You complete payment with UPI/Card
                ↓
    Done! Order placed with maximum savings.
```

The user can watch this entire flow happen in real-time, with a progress overlay showing each step. They can also hit "Stop" at any point to take over manually.

---

## Architecture

```
┌──────────────────────────────────────────────────────────────────────┐
│                         FRONTEND                                      │
│                   React 19 + Vite + Tailwind CSS                      │
│                                                                       │
│   ┌────────────┐  ┌───────────┐  ┌─────────────┐  ┌──────────────┐  │
│   │  Product    │  │   Cart    │  │  Checkout   │  │ Subscription │  │
│   │  Catalog    │  │  (DB-     │  │  (AI Agent  │  │ (UPI Auto-   │  │
│   │  (Browse)   │  │  backed)  │  │  Recommend) │  │  Pay Mandate)│  │
│   └──────┬─────┘  └─────┬─────┘  └──────┬──────┘  └──────┬───────┘  │
│          │               │               │                │           │
│   ┌──────┴───────────────┴───────────────┴────────────────┴───────┐  │
│   │                    Chat Agent Widget                           │  │
│   │        (Natural Language → Agentic UI Navigation)             │  │
│   │        Shows real-time progress overlay while driving         │  │
│   └──────────────────────────┬────────────────────────────────────┘  │
│                              │                                        │
│                       Axios API Layer                                  │
└──────────────────────────────┼────────────────────────────────────────┘
                               │
                          HTTP / REST
                               │
┌──────────────────────────────┼────────────────────────────────────────┐
│                         BACKEND                                        │
│                    Node.js + Express                                    │
│                              │                                         │
│   ┌──────────────────────────┴─────────────────────────────────────┐  │
│   │                       API Routes                                │  │
│   │  POST /api/agent/chat      → AI item extraction + navigation   │  │
│   │  POST /api/agent/analyze   → Payment method ranking            │  │
│   │  POST /api/payment/create  → Pine Labs hosted checkout         │  │
│   │  POST /api/subscriptions   → UPI mandate creation              │  │
│   │  CRUD /api/cart, /orders, /auth, /products                     │  │
│   └───────┬──────────────┬─────────────────┬───────────────────────┘  │
│           │              │                 │                           │
│   ┌───────┴──────┐ ┌────┴──────┐  ┌───────┴────────────┐            │
│   │  AI Service  │ │  Offer    │  │  Pine Labs Service  │            │
│   │  (Bedrock /  │ │  Engine   │  │  (Plural API)       │            │
│   │   Claude)    │ │  (Rule-   │  │                     │            │
│   │              │ │   Based)  │  │  - Auth tokens       │            │
│   │  - Extract   │ │           │  │  - Create orders     │            │
│   │    items     │ │  - Match  │  │  - Hosted checkout   │            │
│   │  - Generate  │ │    offers │  │  - Payment status    │            │
│   │    insights  │ │  - Rank   │  │  - Subscription      │            │
│   │  - NL chat   │ │    cards  │  │    plans & mandates  │            │
│   └───────┬──────┘ └────┬──────┘  └───────┬────────────┘            │
│           │              │                 │                           │
└───────────┼──────────────┼─────────────────┼───────────────────────────┘
            │              │                 │
    ┌───────┴───┐   ┌──────┴──────┐   ┌──────┴──────────────┐
    │  AWS      │   │ PostgreSQL  │   │  Pine Labs Plural   │
    │  Bedrock  │   │             │   │  Payment Gateway     │
    │           │   │ 8 tables:   │   │  (UAT Environment)  │
    │  Claude   │   │ users,      │   │                      │
    │  Sonnet   │   │ products,   │   │  - Hosted Checkout   │
    │           │   │ cart_items, │   │  - UPI Mandate       │
    │           │   │ orders,     │   │  - Webhooks          │
    │           │   │ offers,     │   │  - Status callbacks  │
    └───────────┘   │ payments,   │   └──────────────────────┘
                    │ subscrip-   │
                    │ tions ...   │
                    └─────────────┘
```

### Payment Flow (Pine Labs Integration)

```
┌──────────┐     ┌──────────┐     ┌──────────────┐     ┌──────────────┐
│  User    │     │ SmartPay │     │  Pine Labs   │     │  User's      │
│  Browser │     │  Backend │     │  Plural API  │     │  Bank/UPI    │
└────┬─────┘     └────┬─────┘     └──────┬───────┘     └──────┬───────┘
     │                │                   │                     │
     │  Click "Pay"   │                   │                     │
     ├───────────────►│                   │                     │
     │                │  Create Order     │                     │
     │                ├──────────────────►│                     │
     │                │  { checkout_url } │                     │
     │                │◄─────────────────┤│                     │
     │  Redirect to   │                   │                     │
     │  Pine Labs     │                   │                     │
     │◄───────────────┤                   │                     │
     │                │                   │                     │
     ├────────────────────────────────────►                     │
     │           Pine Labs Hosted Checkout                      │
     │           (Card/UPI/NetBanking)                          │
     │                                    ├────────────────────►│
     │                                    │   Verify Payment    │
     │                                    │◄────────────────────┤
     │                │  POST callback    │                     │
     │                │  (urlencoded)     │                     │
     │                │◄─────────────────┤│                     │
     │                │  Normalize status │                     │
     │                │  Update DB        │                     │
     │  Redirect to   │                   │                     │
     │  success page  │                   │                     │
     │◄───────────────┤                   │                     │
     │                │                   │                     │
     │  "Saved ₹34!"  │                   │                     │
     └────────────────┘                   │                     │
```

### Subscription / UPI Auto-Pay Mandate Flow

```
User subscribes to weekly chicken delivery
                    │
                    ▼
    ┌───────────────────────────────┐
    │  Backend calls Pine Labs:     │
    │                               │
    │  1. POST /customers           │
    │     → customer_id             │
    │                               │
    │  2. POST /plans               │
    │     → plan_id (Weekly, ₹499)  │
    │                               │
    │  3. POST /subscriptions       │
    │     → subscription_id         │
    │     → order_id                │
    │                               │
    │  4. POST /orders/{id}/payments│
    │     → UPI mandate redirect    │
    └───────────────┬───────────────┘
                    │
                    ▼
    ┌───────────────────────────────┐
    │  User's UPI App               │
    │  "Authorize ₹499/week         │
    │   auto-debit to SmartPay?"    │
    │                               │
    │         [APPROVE]             │
    └───────────────┬───────────────┘
                    │
                    ▼
    ┌───────────────────────────────┐
    │  Mandate Active!              │
    │  Pine Labs auto-debits ₹499  │
    │  every week. User gets fresh  │
    │  chicken delivered.           │
    └───────────────────────────────┘
```

---

## Tech Stack

| Component | Technology | Why We Chose It |
|-----------|-----------|-----------------|
| **Frontend** | React 19 + Vite 8 | Fast HMR, latest React features, quick to build |
| **Styling** | Tailwind CSS 4 | Rapid UI development, consistent design |
| **Icons** | Lucide React | Clean, modern icon set |
| **Routing** | React Router 7 | Client-side SPA navigation (needed for agentic UI) |
| **Backend** | Node.js + Express 4 | Simple, fast to prototype, great ecosystem |
| **Database** | PostgreSQL | Reliable, supports complex queries for offer matching |
| **AI Model** | Claude Sonnet 4 (via AWS Bedrock) | Best balance of speed + intelligence for real-time checkout |
| **Payments** | Pine Labs Plural API (UAT) | Hosted checkout, subscription mandates, UPI support |
| **Auth** | bcryptjs | Password hashing for user accounts |
| **HTTP Client** | Axios | Clean API calls, interceptors |

### AI Model Details

We use **Claude Sonnet 4** through **AWS Bedrock** for two distinct tasks:

**Task 1: Payment Recommendation (POST /api/agent/analyze)**
- Input: Cart items, total amount, merchant, category
- The offer engine first does deterministic ranking (no AI here — pure math)
- Claude then generates a human-readable explanation of WHY the top card is best
- Output: "HDFC Regalia gives you ₹29.88 cashback via the 12% Country Delight offer plus ₹4.98 in 4x reward points..."

**Task 2: Natural Language Shopping (POST /api/agent/chat)**
- Input: User message like "buy chicken and yogurt under 2k"
- Claude receives our EXACT product catalog (14 products) and extracts matching items
- It correctly identifies items we don't sell ("protein powder") and puts them in `not_found`
- Output: Matched products + navigation actions for the agentic UI

We deliberately keep the offer engine **rule-based** (not AI) because financial calculations must be deterministic and auditable. The AI layer adds intelligence on top — explaining decisions, understanding natural language, and handling edge cases.

---

## Key Features

### 1. AI Payment Optimizer
The core feature. At checkout, the agent analyzes all 8 payment methods against 55+ bank offers and recommends the one that saves you the most money. It shows a detailed breakdown — cashback, reward points value, EMI savings — and explains the reasoning.

> **[Screenshot: Checkout page with AI recommendation]**
>
> *Add screenshot of the SmartPay Agent recommendation panel showing HDFC Regalia as best option with savings breakdown*

---

### 2. Agentic UI — AI Takes the Wheel
The headline feature for the hackathon. The AI doesn't just chat — it drives. When you tell it what to buy, a progress overlay appears at the top of the screen showing each step in real-time:

- Searching products...
- Adding "Grilled Chicken Breast" to cart ✓
- Adding "Greek Yogurt" to cart ✓
- Opening cart ✓
- Finding best payment method ✓
- Opening Pine Labs checkout...

The user can hit "Stop" at any point to take over manually.

> **[Screenshot: AI Driving Overlay]**
>
> *Add screenshot showing the top progress banner with steps being checked off*

---

### 3. Natural Language Chat
A floating chat widget where users can type natural language requests. The AI understands product requests, handles items that aren't in stock, respects budget constraints, and triggers the agentic navigation flow.

> **[Screenshot: Chat Agent Widget]**
>
> *Add screenshot of the chat widget with a conversation like "I want chicken and paneer under 5k"*

---

### 4. Real Pine Labs Payments
Not mocked. Every payment goes through Pine Labs Plural API's UAT environment. The hosted checkout supports Credit Cards, Debit Cards, UPI, Net Banking, and BNPL. We handle callbacks, status normalization, and order tracking.

> **[Screenshot: Pine Labs Checkout]**
>
> *Add screenshot of the Pine Labs hosted checkout page*

---

### 5. UPI Auto-Pay Subscriptions
Users can subscribe to recurring deliveries (weekly oats, daily yogurt, etc.). We create a UPI mandate through Pine Labs so payments happen automatically. Plans include discounts — 5% for monthly, up to 15% for yearly.

> **[Screenshot: Subscribe Modal]**
>
> *Add screenshot of the subscription plan selector modal*

---

### 6. Persistent Cart & Order History
Cart is stored in PostgreSQL (survives page refreshes and server restarts). Order history shows every transaction with itemized details, payment method used, and savings achieved.

> **[Screenshot: Orders Page]**
>
> *Add screenshot of the orders history page with expanded order details*

---

## Product Catalog

We built a curated catalog of 14 protein-rich food products across 5 categories, each with detailed ingredients and nutritional information:

| Category | Products | Price Range |
|----------|----------|-------------|
| Protein Oats | Rolled Oats, Peanut Butter Oats, Masala Oats | ₹349 - ₹599 |
| Chicken | Grilled Breast, Herb Thighs, Seekh Kebab | ₹399 - ₹599 |
| Paneer | Fresh Paneer, Malai Paneer Tikka | ₹249 - ₹349 |
| Greek Yogurt | Natural, Mixed Berry Protein | ₹199 - ₹249 |
| Protein Meals | Quinoa Bowl, Paneer Bhurji, Egg Omelette, Chicken Keema | ₹279 - ₹399 |

> **[Screenshot: Home Page / Product Catalog]**
>
> *Add screenshot of the product browsing page with category filters*

---

## Bank Offers Database

We seeded 55+ realistic bank offers for March 2026:

| Bank/Card | Highlight Offers |
|-----------|-----------------|
| HDFC Regalia | 12% on Country Delight, 10% on Licious, 4x reward points |
| ICICI Amazon Pay | 3% on all grocery, 10% on Swiggy Instamart |
| SBI SimplyCLICK | 15% on EatFit (Health Month!), 5x reward points |
| Axis Flipkart | 7% on Licious, 8% on Country Delight |
| HDFC EasyShop (Debit) | 1% on all online purchases |
| Paytm UPI | ₹50 flat cashback on grocery above ₹300 |
| Google Pay UPI | ₹75 cashback on grocery above ₹300 |
| Simpl BNPL | ₹100 off on first purchase, pay in 3 parts |

The offer engine matches these based on merchant name, product category, minimum transaction amounts, and calculates the net savings after applying cashback caps.

---

## Challenges We Faced

### 1. Pine Labs Returns "PROCESSED", Not "success"
We expected the payment callback to say `status: "success"`. It doesn't. Pine Labs returns `"PROCESSED"` for successful payments. We spent time debugging "Payment Failed" screens before realizing we needed to normalize the status. We now handle: PROCESSED, CHARGED, CAPTURED, AUTHORIZED → success.

### 2. Pine Labs Sends URL-Encoded POST, Not JSON
The payment callback comes as `application/x-www-form-urlencoded`, not JSON. Our Express server only had `express.json()` middleware, so `req.body` was empty. Adding `express.urlencoded({ extended: true })` fixed it.

### 3. CORS From "null" Origin
When Pine Labs redirects back to our app, the browser sends `origin: "null"` (literally the string "null"). Standard CORS with a specific origin doesn't match this. We had to set `origin: true` in our CORS config.

### 4. SPA Routing on Vite Dev Server
After Pine Labs redirects back to `/payment/success?status=success`, Vite returns a 404 because it doesn't know about client-side routes. We wrote a custom Vite plugin that rewrites non-file URLs to `/index.html` while preserving query parameters.

### 5. Getting the AI to Pick the Right Products
Initially, the AI would match "protein powder" to "High Protein Fresh Paneer" because the word "protein" appeared in both. We fixed this by:
- Giving Claude the EXACT product catalog in the prompt
- Strict rules: "protein powder is NOT the same as paneer"
- Scored product matching that requires name hits, not just description matches

---

## What We'd Build Next (If We Had More Time)

1. **Voice input** — "Hey SmartPay, order my usual" using Web Speech API
2. **Spending analytics** — "You've saved ₹2,340 this month using SmartPay recommendations"
3. **Offer alerts** — "HDFC just launched 15% cashback on Licious. Want me to order your usual chicken?"
4. **Multi-merchant cart** — Split payments across merchants to maximize different card offers
5. **Embedding-based product search** — Replace keyword matching with vector similarity for better NL understanding

---

## Demo Flow (Suggested)

1. **Show the product catalog** — Browse categories, show nutritional details
2. **Manual checkout flow** — Add items to cart → Checkout → See AI recommendation → Pay via Pine Labs
3. **The money shot: Agentic UI** — Open the chat, type "buy chicken and yogurt", sit back and watch the AI navigate through the entire purchase
4. **Show the stop button** — Demonstrate user control over the AI agent
5. **Show order history** — Expand an order to see itemized savings
6. **Subscription flow** — Subscribe to weekly oats, show UPI mandate setup

---

## Running the Project

```bash
# Database
psql -U postgres -c "CREATE DATABASE smartpay;"
cd backend && psql -U postgres -d smartpay -f db/schema.sql -f db/seed.sql

# Backend
cd backend && cp .env.example .env  # Fill in credentials
npm install && npm run dev           # Starts on :3001

# Frontend
cd frontend && npm install && npm run dev  # Starts on :5173
```

Open **http://localhost:5173** → Register an account → Start shopping!

---

*Built with a lot of protein and coffee at the Pine Labs AI Hackathon, March 2026.*
