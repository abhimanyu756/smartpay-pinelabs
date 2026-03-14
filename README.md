# SmartPay Agent

> AI-powered payment optimization platform that recommends the best payment method for every transaction — maximizing cashback, rewards, and savings automatically.

Built for the **Pine Labs AI Hackathon** | March 2026 | Bangalore

---

## What It Does

SmartPay Agent is a grocery e-commerce platform focused on protein-rich foods. When a user checks out, an **AI agent** analyzes their cart, available bank offers, and payment methods to recommend the optimal way to pay — saving users money on every transaction.

**Key Value Proposition:** Users typically have 5-10 payment methods (credit cards, debit cards, UPI) but no way to know which one gives the best deal for a specific purchase. SmartPay solves this in under 3 seconds.

### Core Features

- **AI Payment Optimizer** — Analyzes 55+ bank offers across 8 payment methods to find the best deal
- **Pine Labs Payment Gateway** — Real integration with Pine Labs Plural API for hosted checkout
- **UPI Auto-Pay Subscriptions** — Recurring delivery subscriptions with Pine Labs UPI mandate
- **Smart Cart** — Persistent, database-backed shopping cart
- **Order History** — Full order tracking with line items and savings breakdown
- **User Authentication** — Register/login for personalized payment experience

---

## Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│                        FRONTEND (React + Vite)                  │
│                                                                 │
│  ┌──────────┐ ┌──────────┐ ┌────────────┐ ┌─────────────────┐  │
│  │   Home   │ │   Cart   │ │  Checkout  │ │  Subscriptions  │  │
│  │ (Browse) │ │  (CRUD)  │ │ (AI Agent) │ │  (UPI Mandate)  │  │
│  └────┬─────┘ └────┬─────┘ └─────┬──────┘ └───────┬─────────┘  │
│       │             │             │                │             │
│       └─────────────┴──────┬──────┴────────────────┘             │
│                            │                                     │
│                     ┌──────┴──────┐                              │
│                     │  API Layer  │  (Axios)                     │
│                     └──────┬──────┘                              │
└────────────────────────────┼────────────────────────────────────┘
                             │ HTTP
┌────────────────────────────┼────────────────────────────────────┐
│                    BACKEND (Express.js)                          │
│                            │                                     │
│  ┌─────────────────────────┴──────────────────────────────────┐ │
│  │                      REST API Routes                       │ │
│  │  /api/products  /api/cart  /api/payment  /api/subscriptions │ │
│  │  /api/orders    /api/auth  /api/agent                      │ │
│  └──────┬─────────────┬───────────────┬───────────────────────┘ │
│         │             │               │                          │
│  ┌──────┴──────┐ ┌────┴─────┐  ┌──────┴──────────┐             │
│  │  AI Service │ │  Offer   │  │  Pine Labs      │             │
│  │  (Bedrock/  │ │  Engine  │  │  Service        │             │
│  │   Claude)   │ │          │  │                 │             │
│  └──────┬──────┘ └────┬─────┘  └──────┬──────────┘             │
│         │             │               │                          │
└─────────┼─────────────┼───────────────┼──────────────────────────┘
          │             │               │
  ┌───────┴───┐  ┌──────┴──────┐  ┌─────┴──────────────┐
  │  AWS      │  │ PostgreSQL  │  │  Pine Labs Plural  │
  │  Bedrock  │  │             │  │  API (UAT)         │
  │  (Claude) │  │  - users    │  │                    │
  └───────────┘  │  - products │  │  - Hosted Checkout │
                 │  - cart     │  │  - Subscriptions   │
                 │  - orders   │  │  - UPI Mandate     │
                 │  - offers   │  │  - Webhooks        │
                 │  - payments │  └────────────────────┘
                 └─────────────┘
```

### Payment Flow

```
User selects "Pay" in Checkout
        │
        ▼
┌─────────────────────┐
│  AI Agent analyzes   │
│  cart + offers +     │
│  payment methods     │
│  (Claude via Bedrock)│
└─────────┬───────────┘
          │ Returns ranked recommendations
          ▼
┌─────────────────────┐
│  User picks best     │
│  payment method      │
└─────────┬───────────┘
          │
          ▼
┌─────────────────────┐     ┌─────────────────────┐
│  Backend creates     │────▶│  Pine Labs Hosted   │
│  order + Pine Labs   │     │  Checkout Page      │
│  checkout            │     │  (Card/UPI/NetBnk)  │
└──────────────────────┘     └─────────┬───────────┘
                                       │ Payment complete
                                       ▼
                             ┌─────────────────────┐
                             │  Callback to backend │
                             │  POST /api/payment/  │
                             │  redirect            │
                             └─────────┬───────────┘
                                       │ Redirect
                                       ▼
                             ┌─────────────────────┐
                             │  Frontend success    │
                             │  page with savings   │
                             │  breakdown           │
                             └─────────────────────┘
```

### Subscription / UPI Mandate Flow

```
User clicks "Subscribe" on product
        │
        ▼
┌─────────────────────┐
│  Select plan +       │
│  delivery pattern +  │
│  quantity            │
└─────────┬───────────┘
          │
          ▼
┌─────────────────────────────────────────┐
│  Backend: Pine Labs Subscription Flow    │
│                                          │
│  1. Create Customer  ──▶ customer_id     │
│  2. Create Plan      ──▶ plan_id         │
│  3. Create Subscription ──▶ sub_id       │
│  4. Create Payment (UPI Mandate)         │
│     ──▶ redirect_url                     │
└─────────────────┬───────────────────────┘
                  │
                  ▼
┌─────────────────────┐
│  UPI App: Authorize  │
│  auto-pay mandate    │
└─────────┬───────────┘
          │ Callback
          ▼
┌─────────────────────┐
│  Subscription active │
│  Recurring payments  │
│  auto-debited        │
└─────────────────────┘
```

---

## Tech Stack

| Layer        | Technology                                  |
|-------------|---------------------------------------------|
| Frontend    | React 19, Vite 8, Tailwind CSS 4, React Router 7 |
| UI Icons    | Lucide React                                |
| Backend     | Node.js, Express 4                          |
| Database    | PostgreSQL                                  |
| AI Engine   | AWS Bedrock (Claude)                        |
| Payments    | Pine Labs Plural API (UAT)                  |
| Auth        | bcryptjs                                    |

---

## Project Structure

```
pine-labs/
├── backend/
│   ├── config/
│   │   └── db.js                  # PostgreSQL connection pool
│   ├── db/
│   │   ├── schema.sql             # Full database schema
│   │   └── seed.sql               # 14 products + 55 offers
│   ├── routes/
│   │   ├── agent.js               # AI recommendation endpoint
│   │   ├── auth.js                # Register / Login
│   │   ├── cart.js                # Cart CRUD (DB-backed)
│   │   ├── orders.js              # Order history
│   │   ├── payment.js             # Pine Labs checkout + callbacks
│   │   ├── products.js            # Product listing
│   │   ├── subscriptions.js       # Subscription + UPI mandate
│   │   └── user.js                # User preferences
│   ├── services/
│   │   ├── aiService.js           # AWS Bedrock / Claude integration
│   │   ├── offerEngine.js         # Bank offer matching engine
│   │   └── pinelabsService.js     # Pine Labs API wrapper
│   ├── server.js                  # Express app entry point
│   └── package.json
│
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   │   ├── Navbar.jsx         # Top navigation
│   │   │   ├── ProductCard.jsx    # Product display + subscribe
│   │   │   ├── SmartPayPanel.jsx  # AI agent recommendation UI
│   │   │   ├── SubscribeModal.jsx # Subscription plan selector
│   │   │   └── ChatAgentWidget.jsx# Chat-based AI assistant
│   │   ├── context/
│   │   │   ├── AuthContext.jsx    # Authentication state
│   │   │   └── CartContext.jsx    # Cart state management
│   │   ├── pages/
│   │   │   ├── Home.jsx           # Product browsing
│   │   │   ├── CartPage.jsx       # Shopping cart
│   │   │   ├── Checkout.jsx       # AI-powered checkout
│   │   │   ├── PaymentSuccess.jsx # Payment result handler
│   │   │   ├── Orders.jsx         # Order history
│   │   │   ├── Subscriptions.jsx  # Manage subscriptions
│   │   │   ├── Login.jsx          # User login
│   │   │   └── Register.jsx       # User registration
│   │   ├── services/
│   │   │   └── api.js             # API client
│   │   ├── App.jsx                # Router + providers
│   │   └── main.jsx               # Entry point
│   ├── vite.config.js             # Vite config + SPA fallback
│   └── package.json
│
├── .gitignore
└── README.md
```

---

## Setup & Installation

### Prerequisites

- **Node.js** >= 18
- **PostgreSQL** >= 14
- **Pine Labs Plural API** credentials (UAT)
- **AWS Bedrock** access (for AI agent — optional, works without it)

### 1. Clone the Repository

```bash
git clone <repo-url>
cd pine-labs
```

### 2. Setup Database

```bash
# Create database
psql -U postgres -c "CREATE DATABASE smartpay;"

# Run schema and seed data
cd backend
PGPASSWORD=<your-password> psql -U postgres -d smartpay -f db/schema.sql
PGPASSWORD=<your-password> psql -U postgres -d smartpay -f db/seed.sql
```

### 3. Configure Backend Environment

Create `backend/.env`:

```env
# Database
DB_HOST=localhost
DB_PORT=5432
DB_USER=postgres
DB_PASSWORD=your_password
DB_NAME=smartpay

# Pine Labs Plural API (UAT)
PINELABS_CLIENT_ID=your_client_id
PINELABS_CLIENT_SECRET=your_client_secret

# AWS Bedrock (for AI agent)
AWS_REGION=us-east-1
AWS_ACCESS_KEY_ID=your_key
AWS_SECRET_ACCESS_KEY=your_secret
BEDROCK_MODEL_ID=anthropic.claude-3-5-sonnet-20241022-v2:0

# URLs
BACKEND_URL=http://localhost:3001
FRONTEND_URL=http://localhost:5173

# Server
PORT=3001
```

### 4. Install Dependencies & Run

```bash
# Backend
cd backend
npm install
npm run dev          # Starts on :3001

# Frontend (new terminal)
cd frontend
npm install
npm run dev          # Starts on :5173
```

### 5. Open the App

Navigate to **http://localhost:5173** in your browser.

---

## API Endpoints

### Products
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/products` | List all products |
| GET | `/api/products/:id` | Get product details |

### Cart
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/cart/:userId` | Get user's cart |
| POST | `/api/cart` | Add item to cart |
| PUT | `/api/cart/:id` | Update quantity |
| DELETE | `/api/cart/:id` | Remove item |
| DELETE | `/api/cart/user/:userId` | Clear cart |

### Payment
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/payment/create-order` | Create Pine Labs checkout |
| GET/POST | `/api/payment/redirect` | Pine Labs callback handler |
| POST | `/api/payment/webhook` | Pine Labs webhook events |
| GET | `/api/payment/status/:orderId` | Check payment status |

### Subscriptions
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/subscriptions/plans` | Available plans |
| POST | `/api/subscriptions` | Create subscription + UPI mandate |
| GET | `/api/subscriptions/:userId` | User's subscriptions |
| PUT | `/api/subscriptions/:id/pause` | Pause subscription |
| PUT | `/api/subscriptions/:id/resume` | Resume subscription |
| PUT | `/api/subscriptions/:id/cancel` | Cancel subscription |

### Auth
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/auth/register` | Create account |
| POST | `/api/auth/login` | Login |
| GET | `/api/auth/user/:id` | Get user profile |

### AI Agent
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/agent/recommend` | Get AI payment recommendation |

---

## How the AI Agent Works

1. **Collects Context** — Cart items, total amount, available payment methods, and user preferences
2. **Fetches Offers** — The offer engine matches all applicable bank offers (cashback, rewards, EMI) for the cart's merchants and categories
3. **AI Analysis** — Sends the full context to Claude (via AWS Bedrock) which ranks payment methods by total savings
4. **Returns Recommendation** — User sees a ranked list with savings breakdown (cashback + rewards + EMI savings) for each payment option
5. **One-Click Pay** — User selects the best option and is redirected to Pine Labs hosted checkout

---

## Screenshots

*Add screenshots of: Home page, AI checkout panel, Payment success with savings, Subscription modal*

---

## Author

**Abhimanyu Kumar** — Built solo in 6 hours for the Pine Labs AI Hackathon, March 2026
