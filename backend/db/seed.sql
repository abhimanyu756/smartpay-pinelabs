-- SmartPay Agent - Seed Data (Protein-Rich Food E-Commerce)

-- ============================================
-- PRODUCTS (High-Protein Food Items)
-- ============================================
INSERT INTO products (name, description, price, category, merchant_name, image_url) VALUES

-- PROTEIN OATS
('High Protein Rolled Oats - 1kg',
'Ingredients: Whole Grain Rolled Oats (70%), Whey Protein Isolate (20%), Flax Seeds (5%), Chia Seeds (3%), Natural Vanilla Extract (2%). Per 100g: Protein 28g | Carbs 52g | Fat 8g | Fiber 9g | Calories 390 kcal. Gluten-free certified. No added sugar, no preservatives.',
599.00, 'oats', 'MyFitness', 'https://images.unsplash.com/photo-1517673400267-0251440c45dc?w=400'),

('Chocolate Peanut Butter Protein Oats - 500g',
'Ingredients: Steel Cut Oats (55%), Peanut Butter Powder (15%), Whey Protein Concentrate (15%), Cocoa Powder (8%), Dark Chocolate Chips (5%), Stevia (2%). Per 100g: Protein 32g | Carbs 45g | Fat 12g | Fiber 7g | Calories 420 kcal. Rich in Omega-3. Keto-friendly option.',
449.00, 'oats', 'The Whole Truth', 'https://m.media-amazon.com/images/I/71XmGv42+SL._SX679_.jpg'),

('Masala Oats with Soy Protein - 500g',
'Ingredients: Instant Oats (60%), Soy Protein Chunks (18%), Dehydrated Vegetables (Onion, Tomato, Peas, Carrot - 10%), Spice Mix (Turmeric, Cumin, Coriander, Red Chili - 7%), Rock Salt (3%), Curry Leaves (2%). Per 100g: Protein 24g | Carbs 48g | Fat 6g | Fiber 8g | Calories 350 kcal. Vegan. Ready in 3 minutes.',
349.00, 'oats', 'Saffola', 'https://images.unsplash.com/photo-1495214783159-3503fd1b572d?w=400'),

-- COOKED FROZEN CHICKEN
('Grilled Chicken Breast - 500g (Cooked & Frozen)',
'Ingredients: Chicken Breast Fillet (92%), Olive Oil (3%), Garlic Powder (1.5%), Black Pepper (1%), Himalayan Pink Salt (1%), Oregano (0.5%), Paprika (0.5%), Rosemary Extract (0.5%). Per 100g: Protein 31g | Carbs 0g | Fat 3.6g | Calories 165 kcal. Antibiotic-free, farm-raised chicken. Sous-vide cooked for tenderness. Just heat & eat in 3 mins.',
499.00, 'chicken', 'Licious', 'https://images.unsplash.com/photo-1532550907401-a500c9a57435?w=400'),

('Herb & Garlic Chicken Thighs - 500g (Ready to Eat)',
'Ingredients: Chicken Thigh (85%), Garlic Paste (4%), Mixed Herbs (Thyme, Basil, Oregano - 3%), Butter (3%), Lemon Juice (2%), Olive Oil (1.5%), Salt (1%), Black Pepper (0.5%). Per 100g: Protein 26g | Carbs 1g | Fat 8g | Calories 185 kcal. Slow-cooked for 4 hours. High in Iron & B12. No artificial flavors.',
599.00, 'chicken', 'Licious', 'https://images.unsplash.com/photo-1598103442097-8b74394b95c6?w=400'),

('Chicken Seekh Kebab - 300g (12 pieces, Frozen)',
'Ingredients: Minced Chicken (75%), Onion (8%), Green Chili (3%), Ginger-Garlic Paste (3%), Fresh Coriander (2.5%), Mint Leaves (2%), Gram Flour (2%), Garam Masala (1.5%), Cumin Powder (1%), Red Chili Powder (1%), Salt (1%). Per 100g: Protein 22g | Carbs 5g | Fat 9g | Calories 190 kcal. Pan-fry or air-fry in 8 mins. No MSG.',
399.00, 'chicken', 'FreshMenu', 'https://images.unsplash.com/photo-1599487488170-d11ec9c172f0?w=400'),

-- HIGH PROTEIN PANEER
('High Protein Fresh Paneer - 400g',
'Ingredients: Toned Milk (95%), Citric Acid (Food Grade - 3%), Whey Protein Concentrate (2%). Per 100g: Protein 25g | Carbs 3g | Fat 20g | Calcium 480mg | Calories 290 kcal. Made from farm-fresh A2 cow milk. No preservatives. Vacuum packed for freshness. 50% more protein than regular paneer.',
249.00, 'paneer', 'Country Delight', 'https://images.unsplash.com/photo-1631452180519-c014fe946bc7?w=400'),

('Malai Paneer Tikka - 300g (Ready to Eat)',
'Ingredients: High-Protein Paneer (60%), Hung Curd (12%), Cream (8%), Capsicum & Onion (8%), Cashew Paste (4%), Ginger-Garlic Paste (2.5%), Tikka Masala (Kashmiri Chili, Coriander, Cumin, Garam Masala - 2.5%), Mustard Oil (1.5%), Kasoori Methi (0.5%), Salt (1%). Per 100g: Protein 18g | Carbs 6g | Fat 16g | Calories 242 kcal. Tandoor-style charcoal smoked.',
349.00, 'paneer', 'EatFit', 'https://images.unsplash.com/photo-1567188040759-fb8a883dc6d8?w=400'),

-- GREEK YOGURT
('Greek Yogurt - Natural (No Sugar) - 400g',
'Ingredients: Pasteurized Toned Milk (85%), Live Active Cultures (Lactobacillus bulgaricus, Streptococcus thermophilus, Lactobacillus acidophilus - 15%). Per 100g: Protein 15g | Carbs 4g | Fat 5g | Calcium 150mg | Probiotics 1 Billion CFU | Calories 120 kcal. Triple-strained for thickness. No added sugar, no artificial sweeteners. Rich in gut-friendly probiotics.',
199.00, 'yogurt', 'Epigamia', 'https://images.unsplash.com/photo-1488477181946-6428a0291777?w=400'),

('Mixed Berry Protein Greek Yogurt - 400g',
'Ingredients: Pasteurized Milk (70%), Whey Protein Isolate (10%), Blueberries (7%), Strawberries (5%), Raspberries (3%), Live Cultures (3%), Natural Berry Extract (1.5%), Stevia (0.5%). Per 100g: Protein 20g | Carbs 8g | Fat 3g | Vitamin C 25mg | Probiotics 2 Billion CFU | Calories 140 kcal. High protein with real fruit pieces. No artificial colors.',
249.00, 'yogurt', 'Epigamia', 'https://images.unsplash.com/photo-1505252585461-04db1eb84625?w=400'),

-- HIGH PROTEIN MEALS (Ready to Eat)
('Quinoa & Grilled Chicken Bowl - 400g',
'Ingredients: Grilled Chicken Breast (35%), Cooked Quinoa (25%), Broccoli (10%), Sweet Corn (8%), Cherry Tomatoes (7%), Avocado (5%), Olive Oil Dressing (4%), Mixed Greens (Spinach, Kale - 3%), Lemon Juice (1.5%), Salt & Pepper (1%), Sesame Seeds (0.5%). Per serving (400g): Protein 42g | Carbs 38g | Fat 14g | Fiber 8g | Calories 450 kcal. Complete meal with all essential amino acids.',
399.00, 'meals', 'EatFit', 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=400'),

('Paneer Bhurji with Multigrain Roti - 350g',
'Ingredients: Crumbled Paneer (40%), Multigrain Roti (Wheat, Bajra, Jowar, Ragi - 25%), Onion (10%), Tomato (8%), Green Peas (5%), Green Chili (2%), Ginger (2%), Turmeric (1.5%), Cumin Seeds (1.5%), Fresh Coriander (2%), Mustard Oil (2%), Salt (1%). Per serving (350g): Protein 35g | Carbs 32g | Fat 18g | Fiber 6g | Calories 430 kcal. 100% vegetarian. North Indian style.',
329.00, 'meals', 'FreshMenu', 'https://images.unsplash.com/photo-1585937421612-70a008356fbe?w=400'),

('Egg White Omelette with Veggies - 300g',
'Ingredients: Pasteurized Egg Whites (65%), Bell Peppers (Red, Yellow, Green - 12%), Mushrooms (8%), Spinach (5%), Onion (4%), Low-Fat Cheese (3%), Olive Oil (1.5%), Salt (0.5%), Black Pepper (0.5%), Italian Herbs (0.5%). Per serving (300g): Protein 38g | Carbs 5g | Fat 8g | Calories 245 kcal. High protein, low carb. Perfect post-workout meal. Microwave ready in 2 mins.',
279.00, 'meals', 'EatFit', 'https://images.unsplash.com/photo-1525351484163-7529414344d8?w=400'),

('Chicken Keema with Brown Rice - 400g',
'Ingredients: Minced Chicken Breast (40%), Cooked Brown Rice (30%), Onion (8%), Tomato Puree (6%), Green Peas (5%), Ginger-Garlic Paste (3%), Spice Mix (Coriander, Cumin, Garam Masala, Turmeric - 3%), Mustard Oil (2%), Fresh Coriander (1.5%), Green Chili (1%), Salt (0.5%). Per serving (400g): Protein 44g | Carbs 40g | Fat 10g | Fiber 5g | Calories 430 kcal. High protein Indian comfort food.',
379.00, 'meals', 'FreshMenu', 'https://images.unsplash.com/photo-1512058564366-18510be2db19?w=400'),

-- PROTEIN POWDER
('Gold Standard 100% Whey Protein - 907g (Double Rich Chocolate)',
'Ingredients: Protein Blend (Whey Protein Isolate, Whey Protein Concentrate, Whey Peptides), Cocoa (Processed with Alkali), Natural and Artificial Flavor, Lecithin, Creamer (Sunflower Oil, Maltodextrin, Modified Food Starch, Dipotassium Phosphate, Tricalcium Phosphate, Tocopherols), Salt, Acesulfame Potassium, Aminogen, Sucralose, Lactase. Per serving (30.4g): Protein 24g | Carbs 3g | Fat 1g | BCAAs 5.5g | Calories 120 kcal.',
3299.00, 'protein_powder', 'Optimum Nutrition', 'https://m.media-amazon.com/images/I/716uWc204VL._SX679_.jpg'),

('Biozyme Performance Whey Protein - 1kg (Magical Mango)',
'Ingredients: Whey Protein Concentrate, Whey Protein Isolate, Cocoa Powder, Nature Identical Flavoring Substances, Sodium Chloride, Sweetener (INS 955), DigeZyme® (Multi-Enzyme Complex). Per serving (36g): Protein 25g | Carbs 3g | Fat 1.5g | Calories 130 kcal. Enhanced protein absorption.',
2499.00, 'protein_powder', 'MuscleBlaze', 'https://m.media-amazon.com/images/I/61NlJ0qf5UL._SX679_.jpg'),

-- CREATINE
('CreAPure Creatine Monohydrate - 250g (Unflavored)',
'Ingredients: 100% Creapure® (Creatine Monohydrate). Per serving (3g): Creatine Monohydrate 3g. Enhances physical performance in successive bursts of short-term, high-intensity exercise. 100% pure, vegan, and dope-free.',
1199.00, 'creatine', 'MuscleBlaze', 'https://m.media-amazon.com/images/I/613J9y1W8WL._SX679_.jpg'),

('Micronized Creatine Powder - 250g (Unflavored)',
'Ingredients: Creatine Monohydrate. Per serving (3g): Creatine Monohydrate 3g. Supports muscle size, strength, and power when combined with high-intensity activities.',
999.00, 'creatine', 'Optimum Nutrition', 'https://m.media-amazon.com/images/I/61X-c9Q0FQL._SX679_.jpg'),

-- FISH OIL
('Omega 3 Fish Oil 1000mg (60 Capsules)',
'Ingredients: Omega-3 Fatty Acids (EPA 180mg, DHA 120mg), Gelatin, Glycerin, Purified Water. Contains Fish (Anchovy, Mackerel, Sardine). Aids in joint health, improves cardiovascular function, and supports eye and brain health.',
749.00, 'fish_oil', 'WOW Life Science', 'https://m.media-amazon.com/images/I/71uV6WMBb-L._SX679_.jpg'),

('Salmon Omega 3 Fish Oil - 60 Softgels',
'Ingredients: Salmon Oil Source (Omega-3 300mg - EPA 180mg, DHA 120mg). Helps reduce inflammation, supports joint mobility, and maintains healthy skin. Molecularly distilled for high purity.',
599.00, 'fish_oil', 'HK Vitals', 'https://m.media-amazon.com/images/I/61r5b-N144L._SX679_.jpg'),

-- VITAMINS
('Supradyn Daily Multivitamin (15 Tablets)',
'Ingredients: 12 Vitamins (A, C, D, E, B1, B2, B6, B12, Niacinamide, Folic Acid, Pantothenic Acid, Biotin), 5 Trace Elements (Iron, Zinc, Copper, Manganese, Molybdenum), 2 Minerals (Calcium, Phosphorus), 1 Amino Acid. Boosts energy and immunity.',
65.00, 'vitamins', 'Supradyn', 'https://m.media-amazon.com/images/I/61UvJ+d2DML._SX679_.jpg'),

('Multivitamin for Men & Women with Zinc & Vitamin C (60 Tablets)',
'Ingredients: Vitamins A, C, D, E, B-Complex, Calcium, Magnesium, Zinc, Iron, Biotin, Ginseng Extract, Ginkgo Biloba Extract. Supports daily energy balance, bone health, and immune system.',
449.00, 'vitamins', 'HealthKart', 'https://m.media-amazon.com/images/I/61+D6w720+L._SX679_.jpg'),

-- FRESH VEGETABLES
('Fresh Broccoli - 500g',
'Fresh green broccoli packed with vitamins K and C, folic acid, potassium, and fiber. Sourced straight from local farms.',
89.00, 'vegetables', 'FreshPick', 'https://images.unsplash.com/photo-1459411621453-7b03977f4bfc?w=400'),

('Farm Fresh Bell Peppers - Red & Yellow (500g)',
'Crisp, sweet bell peppers in vibrant red and yellow colors. Rich in antioxidants and vitamin C.',
99.00, 'vegetables', 'FreshPick', 'https://images.unsplash.com/photo-1563514227147-6d2ff665a6a0?w=400');

-- ============================================
-- PAYMENT METHODS (for demo user_id = 1)
-- ============================================
INSERT INTO payment_methods (user_id, type, provider, card_name, last_four, network, icon) VALUES
(1, 'credit_card', 'HDFC', 'Regalia', '4521', 'visa', 'hdfc'),
(1, 'credit_card', 'ICICI', 'Amazon Pay', '8834', 'visa', 'icici'),
(1, 'credit_card', 'SBI', 'SimplyCLICK', '6612', 'mastercard', 'sbi'),
(1, 'credit_card', 'Axis', 'Flipkart', '7790', 'visa', 'axis'),
(1, 'debit_card', 'HDFC', 'EasyShop', '3345', 'visa', 'hdfc'),
(1, 'upi', 'Paytm', 'Paytm UPI', NULL, NULL, 'paytm'),
(1, 'upi', 'GPay', 'Google Pay UPI', NULL, NULL, 'gpay'),
(1, 'bnpl', 'Simpl', 'Simpl Pay Later', NULL, NULL, 'simpl');

-- ============================================
-- OFFERS (Indian bank card offers - March 2026)
-- Updated for grocery/food category focus
-- ============================================

-- HDFC Regalia
INSERT INTO offers (bank_name, card_name, offer_type, category, merchant_name, min_transaction, max_cashback, percentage, reward_multiplier, reward_point_value, description, valid_from, valid_until) VALUES
('HDFC', 'Regalia', 'reward_points', NULL, NULL, 0, NULL, 0, 4.0, 0.50, '4x reward points on all online spends (1 point = ₹0.50)', '2026-03-01', '2026-03-31'),
('HDFC', 'Regalia', 'cashback', 'grocery', NULL, 500, 500, 5.00, 1.0, 0, '5% cashback on grocery & food orders above ₹500 (max ₹500)', '2026-03-01', '2026-03-31'),
('HDFC', 'Regalia', 'cashback', NULL, 'Licious', 300, 200, 10.00, 1.0, 0, '10% cashback on Licious orders (max ₹200)', '2026-03-01', '2026-03-31'),
('HDFC', 'Regalia', 'cashback', NULL, 'EatFit', 250, 150, 8.00, 1.0, 0, '8% cashback on EatFit meal orders (max ₹150)', '2026-03-01', '2026-03-31'),
('HDFC', 'Regalia', 'cashback', NULL, 'Country Delight', 200, 100, 12.00, 1.0, 0, '12% cashback on Country Delight (max ₹100)', '2026-03-01', '2026-03-31'),
('HDFC', 'Regalia', 'cashback', NULL, 'Epigamia', 150, 75, 10.00, 1.0, 0, '10% cashback on Epigamia products (max ₹75)', '2026-03-01', '2026-03-31'),
('HDFC', 'Regalia', 'discount', 'grocery', 'BigBasket', 1000, 300, 5.00, 1.0, 0, '5% cashback on BigBasket orders above ₹1000 (max ₹300)', '2026-03-01', '2026-03-31'),
('HDFC', 'Regalia', 'cashback', NULL, 'FreshMenu', 300, 150, 8.00, 1.0, 0, '8% cashback on FreshMenu orders (max ₹150)', '2026-03-01', '2026-03-31');

-- ICICI Amazon Pay
INSERT INTO offers (bank_name, card_name, offer_type, category, merchant_name, min_transaction, max_cashback, percentage, reward_multiplier, reward_point_value, description, valid_from, valid_until) VALUES
('ICICI', 'Amazon Pay', 'cashback', NULL, NULL, 0, NULL, 1.00, 1.0, 0, '1% cashback on all purchases', '2026-03-01', '2026-03-31'),
('ICICI', 'Amazon Pay', 'cashback', 'grocery', NULL, 0, NULL, 3.00, 1.0, 0, '3% cashback on grocery & food orders', '2026-03-01', '2026-03-31'),
('ICICI', 'Amazon Pay', 'cashback', NULL, 'Licious', 500, 250, 5.00, 1.0, 0, '5% cashback on Licious orders above ₹500 (max ₹250)', '2026-03-01', '2026-03-31'),
('ICICI', 'Amazon Pay', 'cashback', NULL, 'Swiggy Instamart', 500, 200, 10.00, 1.0, 0, '10% cashback on Swiggy Instamart grocery orders (max ₹200)', '2026-03-01', '2026-03-31'),
('ICICI', 'Amazon Pay', 'cashback', NULL, 'MyFitness', 400, 100, 8.00, 1.0, 0, '8% cashback on MyFitness products (max ₹100)', '2026-03-01', '2026-03-31');

-- SBI SimplyCLICK
INSERT INTO offers (bank_name, card_name, offer_type, category, merchant_name, min_transaction, max_cashback, percentage, reward_multiplier, reward_point_value, description, valid_from, valid_until) VALUES
('SBI', 'SimplyCLICK', 'reward_points', NULL, NULL, 0, NULL, 0, 5.0, 0.25, '5x reward points on all online spends', '2026-03-01', '2026-03-31'),
('SBI', 'SimplyCLICK', 'cashback', 'grocery', NULL, 500, 400, 8.00, 1.0, 0, '8% cashback on grocery & food orders above ₹500 (max ₹400)', '2026-03-01', '2026-03-31'),
('SBI', 'SimplyCLICK', 'cashback', NULL, 'EatFit', 300, 200, 15.00, 1.0, 0, '15% cashback on EatFit (max ₹200) - Health Month Special', '2026-03-01', '2026-03-31'),
('SBI', 'SimplyCLICK', 'cashback', NULL, 'Epigamia', 200, 100, 12.00, 1.0, 0, '12% cashback on Epigamia products (max ₹100)', '2026-03-01', '2026-03-31'),
('SBI', 'SimplyCLICK', 'cashback', NULL, 'The Whole Truth', 300, 150, 10.00, 1.0, 0, '10% cashback on The Whole Truth products (max ₹150)', '2026-03-01', '2026-03-31');

-- Axis Flipkart
INSERT INTO offers (bank_name, card_name, offer_type, category, merchant_name, min_transaction, max_cashback, percentage, reward_multiplier, reward_point_value, description, valid_from, valid_until) VALUES
('Axis', 'Flipkart', 'cashback', NULL, NULL, 0, NULL, 1.50, 1.0, 0, '1.5% cashback on all purchases', '2026-03-01', '2026-03-31'),
('Axis', 'Flipkart', 'cashback', 'grocery', NULL, 300, 300, 5.00, 1.0, 0, '5% cashback on grocery orders above ₹300 (max ₹300)', '2026-03-01', '2026-03-31'),
('Axis', 'Flipkart', 'cashback', NULL, 'Licious', 400, 200, 7.00, 1.0, 0, '7% cashback on Licious orders (max ₹200)', '2026-03-01', '2026-03-31'),
('Axis', 'Flipkart', 'cashback', NULL, 'FreshMenu', 250, 125, 6.00, 1.0, 0, '6% cashback on FreshMenu orders (max ₹125)', '2026-03-01', '2026-03-31'),
('Axis', 'Flipkart', 'cashback', NULL, 'Country Delight', 200, 80, 8.00, 1.0, 0, '8% cashback on Country Delight (max ₹80)', '2026-03-01', '2026-03-31');

-- HDFC Debit
INSERT INTO offers (bank_name, card_name, offer_type, category, merchant_name, min_transaction, max_cashback, percentage, reward_multiplier, reward_point_value, description, valid_from, valid_until) VALUES
('HDFC', 'EasyShop', 'cashback', NULL, NULL, 0, 200, 1.00, 1.0, 0, '1% cashback on all online purchases (max ₹200/month)', '2026-03-01', '2026-03-31');

-- UPI Offers
INSERT INTO offers (bank_name, card_name, offer_type, category, merchant_name, min_transaction, max_cashback, percentage, reward_multiplier, reward_point_value, description, valid_from, valid_until) VALUES
('Paytm', 'Paytm UPI', 'cashback', 'grocery', NULL, 300, 50, 0, 1.0, 0, '₹50 flat cashback on grocery/food orders above ₹300', '2026-03-01', '2026-03-31'),
('Paytm', 'Paytm UPI', 'cashback', NULL, NULL, 200, 30, 0, 1.0, 0, 'Scratch card up to ₹30 on transactions above ₹200', '2026-03-01', '2026-03-31'),
('GPay', 'Google Pay UPI', 'cashback', NULL, NULL, 150, 25, 0, 1.0, 0, 'Scratch card up to ₹25 on transactions above ₹150', '2026-03-01', '2026-03-31'),
('GPay', 'Google Pay UPI', 'cashback', 'grocery', NULL, 300, 75, 0, 1.0, 0, '₹75 cashback on grocery/food orders above ₹300 via GPay', '2026-03-01', '2026-03-31');

-- BNPL
INSERT INTO offers (bank_name, card_name, offer_type, category, merchant_name, min_transaction, max_cashback, percentage, reward_multiplier, reward_point_value, description, valid_from, valid_until) VALUES
('Simpl', 'Simpl Pay Later', 'cashback', NULL, NULL, 500, 100, 0, 1.0, 0, '₹100 off on first Simpl purchase above ₹500', '2026-03-01', '2026-03-31'),
('Simpl', 'Simpl Pay Later', 'no_cost_emi', NULL, NULL, 0, NULL, 0, 1.0, 0, 'Pay in 3 parts - no interest for 15 days', '2026-03-01', '2026-03-31');

-- User preferences
INSERT INTO user_preferences (user_id, preferred_upi_limit, avoid_emi) VALUES
(1, 2000, false);
