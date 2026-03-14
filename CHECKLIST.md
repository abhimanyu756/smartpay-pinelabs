# SmartPay Agent — Implementation Checklist
## Step-by-step build order (check off as we go)

---

## PHASE 1: Project Setup & Database (30 min)

### 1.1 Backend Setup
- [ ] Create `backend/` folder
- [ ] Run `npm init -y`
- [ ] Install dependencies: `express`, `cors`, `pg`, `dotenv`, `axios`, `uuid`
- [ ] Create `backend/.env` with DB + Pine Labs + Bedrock placeholders
- [ ] Create `backend/server.js` — Express app with CORS, JSON parser, port 3001

### 1.2 PostgreSQL Database
- [ ] Create database `smartpay` in PostgreSQL
- [ ] Create `backend/db/schema.sql` with all tables:
  - `products` (id, name, description, price, category, merchant_name, image_url)
  - `payment_methods` (id, user_id, type, provider, card_name, last_four, network)
  - `offers` (id, bank_name, card_name, offer_type, category, merchant_name, min_transaction, max_cashback, percentage, reward_multiplier, reward_point_value, valid_from, valid_until, description)
  - `transactions` (id, user_id, order_id, amount, savings, payment_method_id, ai_recommendation, status)
- [ ] Run schema.sql against database
- [ ] Create `backend/db/seed.sql` with mock data:
  - 8-10 products across categories (electronics, fashion, grocery, travel)
  - 6 payment methods for demo user (HDFC Regalia, ICICI Amazon Pay, SBI SimplyCLICK, Axis Flipkart, Paytm UPI, HDFC Debit)
  - 15-20 realistic offers matching real Indian bank offers
- [ ] Run seed.sql — verify data is populated
- [ ] Create `backend/config/db.js` — PostgreSQL connection pool using `pg`

### 1.3 Frontend Setup
- [ ] Create React app with Vite: `npm create vite@latest frontend -- --template react`
- [ ] Install dependencies: `tailwindcss`, `postcss`, `autoprefixer`, `axios`, `react-router-dom`, `lucide-react`
- [ ] Configure Tailwind CSS (tailwind.config.js + index.css)
- [ ] Clean up default Vite boilerplate
- [ ] Create folder structure: `components/`, `pages/`, `services/`, `context/`
- [ ] Verify frontend runs on port 3000/5173

### 1.4 Verify Setup
- [ ] Backend starts without errors on port 3001
- [ ] Frontend starts without errors
- [ ] DB connection works (test query from backend)

---

## PHASE 2: Backend — Product & Cart APIs (20 min)

### 2.1 Product Routes
- [ ] Create `backend/routes/products.js`
- [ ] `GET /api/products` — list all products (with optional `?category=` filter)
- [ ] `GET /api/products/:id` — single product by ID
- [ ] Register routes in server.js
- [ ] Test with curl/Postman

### 2.2 Cart (In-Memory)
- [ ] Create `backend/routes/cart.js`
- [ ] In-memory cart store (Map by user_id — no DB needed)
- [ ] `POST /api/cart/add` — add product to cart `{ user_id, product_id, quantity }`
- [ ] `GET /api/cart/:userId` — get cart items with product details + total
- [ ] `DELETE /api/cart/:userId/:productId` — remove item
- [ ] `DELETE /api/cart/:userId` — clear cart
- [ ] Test all cart endpoints

---

## PHASE 3: Backend — Offer Engine (THE CORE) (40 min)

### 3.1 Offer Engine Service
- [ ] Create `backend/services/offerEngine.js`
- [ ] Function: `getApplicableOffers(category, merchant_name, cart_total)`
  - Query offers table with filters: category match OR null, merchant match OR null, min_transaction <= cart_total, valid dates, is_active
  - Return all matching offers
- [ ] Function: `calculateSavings(payment_method, applicable_offers, cart_total)`
  - For each offer that matches this payment method's bank/card:
    - cashback = min(cart_total * percentage / 100, max_cashback)
    - reward_value = (cart_total * reward_multiplier * reward_point_value) if applicable
    - emi_savings = interest saved if no_cost_emi
  - Return: { cashback, reward_points_value, emi_savings, total_savings, effective_price }
- [ ] Function: `rankPaymentMethods(user_id, cart_total, category, merchant_name)`
  - Fetch user's payment methods from DB
  - Get applicable offers
  - Calculate savings for each payment method
  - Sort by total_savings descending
  - Return ranked array with breakdown

### 3.2 Test Offer Engine
- [ ] Test Case 1: ₹15,999 electronics on Amazon → HDFC Regalia should win
- [ ] Test Case 2: ₹999 grocery → UPI should win or be competitive
- [ ] Test Case 3: ₹45,000 laptop on Flipkart → EMI or Axis Flipkart should score high

---

## PHASE 4: Backend — AI Agent Endpoint (30 min)

### 4.1 AI Service (AWS Bedrock / Claude)
- [ ] Create `backend/services/aiService.js`
- [ ] Install AWS SDK: `@aws-sdk/client-bedrock-runtime`
- [ ] Function: `generateRecommendation(cart_info, ranked_options)`
  - Build prompt with cart context + ranked savings data
  - Call Claude via Bedrock (or mock response if credentials not ready)
  - Return natural language explanation
- [ ] Create fallback: if Bedrock fails, return a template-based explanation
  - "Use {card_name} for this purchase. You'll save ₹{savings} via {offer_type}. That's ₹{difference} more than your next best option."

### 4.2 Agent Route
- [ ] Create `backend/routes/agent.js`
- [ ] `POST /api/agent/analyze` endpoint:
  - Accept: { user_id, cart_total, merchant_name, category, items[] }
  - Call offerEngine.rankPaymentMethods()
  - Call aiService.generateRecommendation()
  - Return: { recommendation (top pick), all_options (ranked list), ai_explanation }
- [ ] Register route in server.js
- [ ] Test endpoint with curl — verify savings calculation + AI response

---

## PHASE 5: Backend — Pine Labs Plural Integration (30 min)

### 5.1 Pine Labs Service
- [ ] Create `backend/services/pinelabsService.js`
- [ ] Function: `generateToken()`
  - POST to `{BASE_URL}/token`
  - Headers: Content-Type, Request-Timestamp (ISO 8601), Request-ID (UUID)
  - Body: client_id, client_secret, grant_type: "client_credentials"
  - Cache token until expiry
- [ ] Function: `createOrder(amount, customer, merchant_order_ref, callback_url)`
  - POST to `{BASE_URL}/orders`
  - Headers: Authorization Bearer, Request-Timestamp, Request-ID
  - Body: order_amount (paisa), purchase_details, callback_url
  - Return: order_id, payment_url/checkout_url

### 5.2 Payment Routes
- [ ] Create `backend/routes/payment.js`
- [ ] `POST /api/payment/create-order` — create Pine Labs order
  - Accept: { user_id, amount, payment_method_id, product_ids }
  - Call pinelabsService.createOrder()
  - Save transaction in DB
  - Return: order_id, redirect_url
- [ ] `POST /api/payment/callback` — webhook handler from Pine Labs
  - Update transaction status in DB
  - Handle success/failure
- [ ] `GET /api/payment/status/:orderId` — check order status
- [ ] Register routes in server.js
- [ ] Test: generate token → create order → verify on Pine Labs dashboard

---

## PHASE 6: Frontend — Layout & Product Pages (30 min)

### 6.1 App Shell
- [ ] Create `frontend/src/services/api.js` — Axios instance with base URL http://localhost:3001/api
- [ ] Create `frontend/src/context/CartContext.jsx` — cart state (items, addToCart, removeFromCart, clearCart, cartTotal)
- [ ] Set up React Router in App.jsx with routes:
  - `/` → Home (product listing)
  - `/product/:id` → Product detail
  - `/cart` → Cart page
  - `/checkout` → Checkout with SmartPay agent
  - `/payment/success` → Payment success
- [ ] Create `Navbar.jsx` — logo "SmartPay", cart icon with item count, clean design

### 6.2 Home Page (Product Listing)
- [ ] Create `pages/Home.jsx`
- [ ] Fetch products from API on mount
- [ ] Category filter tabs (All, Electronics, Fashion, Grocery, Travel)
- [ ] Product grid (3-4 columns)
- [ ] Create `components/ProductCard.jsx` — image, name, price, "Add to Cart" button
- [ ] Add to cart functionality wired to CartContext

### 6.3 Cart Page
- [ ] Create `pages/CartPage.jsx`
- [ ] List cart items with image, name, price, quantity, remove button
- [ ] Cart summary: subtotal, item count
- [ ] "Proceed to Checkout" button → navigates to /checkout
- [ ] Empty cart state

---

## PHASE 7: Frontend — Checkout & SmartPay Agent (THE HERO PAGE) (60 min)

### 7.1 Checkout Page Layout
- [ ] Create `pages/Checkout.jsx`
- [ ] Left side: Order summary (items, total)
- [ ] Right side: SmartPay Agent panel

### 7.2 SmartPay Agent Panel (★ MOST IMPORTANT COMPONENT)
- [ ] Create `components/SmartPayPanel.jsx`
- [ ] On mount: call `POST /api/agent/analyze` with cart data
- [ ] **Loading state**: animated "SmartPay Agent is analyzing 6 payment options..." with pulsing dots/shimmer
- [ ] **Recommendation card** (top pick):
  - Card/method name + bank logo
  - Big green savings badge: "Save ₹959"
  - Savings breakdown: cashback ₹799 + rewards ₹160
  - Effective price: "You pay ₹15,039 instead of ₹15,999"
  - AI explanation text (from LLM)
  - Primary CTA button: "Pay with HDFC Regalia →"
- [ ] **Other options** (ranked 2nd, 3rd, etc.):
  - Compact cards showing method name + savings
  - "₹610 less savings than best option" comparison label
  - Clickable to select as payment method

### 7.3 Payment Execution
- [ ] On "Pay with X" click → call `POST /api/payment/create-order`
- [ ] Redirect to Pine Labs checkout URL (or open in new window)
- [ ] Handle payment callback → redirect to success page

### 7.4 Payment Success Page
- [ ] Create `pages/PaymentSuccess.jsx`
- [ ] Confetti or checkmark animation
- [ ] "Payment Successful!"
- [ ] Show: what was paid, which method was used, how much was saved
- [ ] "You saved ₹959 by using SmartPay Agent!"
- [ ] "Without SmartPay, you might have used [2nd best] and saved only ₹349"
- [ ] "Go back to shopping" button

---

## PHASE 8: Polish & Edge Cases (30 min)

### 8.1 UI Polish
- [ ] Consistent color scheme (green for savings, blue for primary actions)
- [ ] Card brand colors (HDFC blue, ICICI orange, SBI blue, Axis burgundy)
- [ ] Loading skeletons for all API calls
- [ ] Smooth transitions between pages
- [ ] Mobile responsive (judges might check on phone)

### 8.2 Edge Cases
- [ ] Cart with 0 items → redirect to home
- [ ] API error → show fallback recommendation (template-based, no AI)
- [ ] Pine Labs API failure → show mock success flow with disclaimer
- [ ] Very small cart (₹100) → different recommendation logic (UPI/wallet preferred)
- [ ] Very large cart (₹1,00,000+) → EMI options highlighted

### 8.3 Nice-to-Have (If Time Permits)
- [ ] Savings counter animation (₹0 → ₹959 counting up)
- [ ] "Total saved this month: ₹X" widget on navbar
- [ ] Comparison bar chart showing all payment options savings
- [ ] Dark mode toggle

---

## PHASE 9: Demo Preparation (30 min)

### 9.1 Demo Scenarios Ready
- [ ] Scenario 1: Add ₹999 grocery item → checkout → UPI recommended
- [ ] Scenario 2: Add ₹15,999 electronics → checkout → HDFC Regalia recommended
- [ ] Scenario 3: Add ₹45,000 laptop → checkout → No-cost EMI recommended
- [ ] Each scenario: full flow from product page → cart → checkout → agent → payment

### 9.2 Talking Points
- [ ] Problem statement: "₹1000s lost monthly because users pick wrong card"
- [ ] How AI is used: "Deterministic engine calculates, AI explains in natural language"
- [ ] Pine Labs integration: "Agent sits inside checkout flow, uses Plural API for payment"
- [ ] Business value: "Increases checkout conversion, drives card-linked offer adoption"
- [ ] Scalability: "Offer engine runs in <100ms, AI adds 1-2s — total under 3s"

### 9.3 Backup Plan
- [ ] If Pine Labs API breaks: have mock payment success flow
- [ ] If Bedrock breaks: template-based explanations still work
- [ ] Screen-record a successful demo as backup

---

## BUILD ORDER SUMMARY

```
Step  | What                          | Depends On | Priority
------|-------------------------------|------------|----------
1     | Backend + DB setup            | Nothing    | CRITICAL
2     | Product & Cart APIs           | Step 1     | CRITICAL
3     | Offer Engine (core logic)     | Step 1     | CRITICAL
4     | AI Agent endpoint             | Step 3     | HIGH
5     | Pine Labs API integration     | Step 1     | HIGH
6     | Frontend: layout + products   | Step 2     | CRITICAL
7     | Frontend: checkout + agent    | Step 3,4   | CRITICAL
8     | Polish & edge cases           | Step 7     | MEDIUM
9     | Demo prep                     | Step 8     | HIGH
```

**Rule: Always have a working demo at every phase.**
- After Phase 3: backend works, can demo via curl
- After Phase 6: full UI works, cart works
- After Phase 7: complete flow works — THIS is the minimum viable demo
- Phase 8-9: makes it impressive

---

## FILES TO CREATE (In Order)

```
 1. backend/package.json
 2. backend/.env
 3. backend/config/db.js
 4. backend/db/schema.sql
 5. backend/db/seed.sql
 6. backend/server.js
 7. backend/routes/products.js
 8. backend/routes/cart.js
 9. backend/services/offerEngine.js
10. backend/routes/agent.js
11. backend/services/aiService.js
12. backend/services/pinelabsService.js
13. backend/routes/payment.js
14. frontend/ (Vite setup)
15. frontend/src/services/api.js
16. frontend/src/context/CartContext.jsx
17. frontend/src/App.jsx
18. frontend/src/components/Navbar.jsx
19. frontend/src/components/ProductCard.jsx
20. frontend/src/pages/Home.jsx
21. frontend/src/pages/CartPage.jsx
22. frontend/src/components/SmartPayPanel.jsx  ← THE HERO
23. frontend/src/pages/Checkout.jsx
24. frontend/src/pages/PaymentSuccess.jsx
```
