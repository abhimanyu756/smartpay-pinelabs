-- SmartPay Agent Database Schema

DROP TABLE IF EXISTS order_items CASCADE;
DROP TABLE IF EXISTS orders CASCADE;
DROP TABLE IF EXISTS subscriptions CASCADE;
DROP TABLE IF EXISTS cart_items CASCADE;
DROP TABLE IF EXISTS transactions CASCADE;
DROP TABLE IF EXISTS user_preferences CASCADE;
DROP TABLE IF EXISTS offers CASCADE;
DROP TABLE IF EXISTS payment_methods CASCADE;
DROP TABLE IF EXISTS products CASCADE;
DROP TABLE IF EXISTS users CASCADE;

-- Users table
CREATE TABLE users (
    id SERIAL PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    email VARCHAR(255) UNIQUE NOT NULL,
    phone VARCHAR(20) NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    pine_labs_customer_id VARCHAR(255),
    created_at TIMESTAMP DEFAULT NOW()
);

-- Products table
CREATE TABLE products (
    id SERIAL PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    description TEXT,
    price DECIMAL(10,2) NOT NULL,
    category VARCHAR(100) NOT NULL,
    merchant_name VARCHAR(255) NOT NULL,
    image_url VARCHAR(500),
    created_at TIMESTAMP DEFAULT NOW()
);

-- Payment methods for users
CREATE TABLE payment_methods (
    id SERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL DEFAULT 1,
    type VARCHAR(50) NOT NULL,
    provider VARCHAR(100) NOT NULL,
    card_name VARCHAR(255),
    last_four VARCHAR(4),
    network VARCHAR(50),
    icon VARCHAR(50),
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP DEFAULT NOW()
);

-- Offers database
CREATE TABLE offers (
    id SERIAL PRIMARY KEY,
    bank_name VARCHAR(100) NOT NULL,
    card_name VARCHAR(255),
    offer_type VARCHAR(50) NOT NULL,
    category VARCHAR(100),
    merchant_name VARCHAR(255),
    min_transaction DECIMAL(10,2) DEFAULT 0,
    max_cashback DECIMAL(10,2),
    percentage DECIMAL(5,2),
    reward_multiplier DECIMAL(3,1) DEFAULT 1.0,
    reward_point_value DECIMAL(5,4) DEFAULT 0,
    valid_from DATE DEFAULT CURRENT_DATE,
    valid_until DATE DEFAULT '2026-12-31',
    description TEXT,
    terms TEXT,
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP DEFAULT NOW()
);

-- User preferences
CREATE TABLE user_preferences (
    id SERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL DEFAULT 1,
    preferred_upi_limit DECIMAL(10,2) DEFAULT 2000,
    preferred_card_id INTEGER REFERENCES payment_methods(id),
    avoid_emi BOOLEAN DEFAULT false,
    created_at TIMESTAMP DEFAULT NOW()
);

-- Persistent cart (DB-backed)
CREATE TABLE cart_items (
    id SERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL DEFAULT 1,
    product_id INTEGER NOT NULL REFERENCES products(id) ON DELETE CASCADE,
    quantity INTEGER NOT NULL DEFAULT 1,
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW(),
    UNIQUE(user_id, product_id)
);

-- Orders
CREATE TABLE orders (
    id SERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL DEFAULT 1,
    order_id VARCHAR(255) UNIQUE NOT NULL,
    pine_labs_order_id VARCHAR(255),
    total_amount DECIMAL(10,2) NOT NULL,
    savings DECIMAL(10,2) DEFAULT 0,
    payment_method VARCHAR(255),
    payment_method_id INTEGER REFERENCES payment_methods(id),
    ai_recommendation TEXT,
    status VARCHAR(50) DEFAULT 'created',
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);

-- Order line items
CREATE TABLE order_items (
    id SERIAL PRIMARY KEY,
    order_id VARCHAR(255) NOT NULL REFERENCES orders(order_id) ON DELETE CASCADE,
    product_id INTEGER NOT NULL REFERENCES products(id),
    product_name VARCHAR(255) NOT NULL,
    product_price DECIMAL(10,2) NOT NULL,
    quantity INTEGER NOT NULL DEFAULT 1,
    subtotal DECIMAL(10,2) NOT NULL
);

-- Subscriptions
CREATE TABLE subscriptions (
    id SERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL DEFAULT 1,
    product_id INTEGER NOT NULL REFERENCES products(id) ON DELETE CASCADE,
    plan VARCHAR(50) NOT NULL,
    delivery_pattern VARCHAR(50) NOT NULL,
    quantity INTEGER NOT NULL DEFAULT 1,
    price_per_delivery DECIMAL(10,2) NOT NULL,
    status VARCHAR(50) DEFAULT 'pending',
    pine_labs_plan_id VARCHAR(255),
    pine_labs_subscription_id VARCHAR(255),
    pine_labs_order_id VARCHAR(255),
    start_date DATE DEFAULT CURRENT_DATE,
    end_date DATE,
    next_delivery DATE,
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);

-- Transactions log (kept for Pine Labs tracking)
CREATE TABLE transactions (
    id SERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL DEFAULT 1,
    order_id VARCHAR(255),
    pine_labs_order_id VARCHAR(255),
    amount DECIMAL(10,2) NOT NULL,
    savings DECIMAL(10,2) DEFAULT 0,
    payment_method_id INTEGER REFERENCES payment_methods(id),
    ai_recommendation TEXT,
    status VARCHAR(50) DEFAULT 'pending',
    created_at TIMESTAMP DEFAULT NOW()
);
