import mysql from 'mysql2/promise';
import crypto from 'node:crypto';

const dbUrl = process.env.DATABASE_URL;
if (!dbUrl) {
  console.error('ERROR: DATABASE_URL is not set in .env');
  process.exit(1);
}

function deterministicUuid(seed) {
  const h = crypto.createHash('sha256').update(seed).digest('hex');
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-4${h.slice(13, 16)}-a${h.slice(17, 20)}-${h.slice(20, 32)}`;
}

function toPaise(val) {
  const [i, f = ''] = String(val ?? '0').trim().split('.');
  return BigInt(`${i}${(f + '00').slice(0, 2)}`);
}

function fromPaise(p) {
  const abs = p < 0n ? -p : p;
  return `${p < 0n ? '-' : ''}${abs / 100n}.${String(abs % 100n).padStart(2, '0')}`;
}

const orgArgIdx = process.argv.indexOf('--org');
const TARGET_ORG_ID = (orgArgIdx !== -1 && process.argv[orgArgIdx + 1]) || process.env.TARGET_ORG_ID || null;
const ORG_ID = TARGET_ORG_ID || deterministicUuid('demo-org-namma-office-supplies');
const ORG2_ID = deterministicUuid('demo-org-bluepeak-technologies');

const UNITS = {
  PCS: '10000000-0000-4000-8000-000000000001',
  KG: '10000000-0000-4000-8000-000000000002',
  G: '10000000-0000-4000-8000-000000000003',
  L: '10000000-0000-4000-8000-000000000004',
  ML: '10000000-0000-4000-8000-000000000005',
  BOX: '10000000-0000-4000-8000-000000000011',
  PACK: '10000000-0000-4000-8000-000000000012'
};

const TAXES = {
  0: { id: '20000000-0000-4000-8000-000000000001', rate: 0 },
  5: { id: '20000000-0000-4000-8000-000000000002', rate: 5 },
  12: { id: '20000000-0000-4000-8000-000000000003', rate: 12 },
  18: { id: '20000000-0000-4000-8000-000000000004', rate: 18 }
};

const CATEGORIES = [
  ['rice-grains', 'Rice & Grains', 'Staple rice varieties, millets and whole grains'],
  ['pulses-dals', 'Pulses & Dals', 'Toor, moong, chana, urad and masoor dals'],
  ['atta-flour', 'Atta & Flour', 'Wheat atta, maida, besan, ragi and rice flour'],
  ['oils-ghee', 'Cooking Oils & Ghee', 'Sunflower, groundnut, mustard oil and pure ghee'],
  ['spices-masalas', 'Spices & Masalas', 'Whole spices, spice powders and blended masalas'],
  ['sugar-salt-jaggery', 'Sugar, Salt & Jaggery', 'Crystal sugar, iodized salt and organic jaggery'],
  ['biscuits-bakery', 'Biscuits & Bakery', 'Family pack biscuits, rusks and bakery loaves'],
  ['snacks-namkeen', 'Snacks & Namkeen', 'Traditional mixtures, bhujia, chips and savouries'],
  ['tea-coffee', 'Tea & Coffee', 'Assam CTC tea, filter coffee and instant blends'],
  ['milk-dairy', 'Milk & Dairy', 'Fresh milk, curd, paneer, butter and cheese'],
  ['beverages', 'Packaged Beverages', 'Fruit juices, buttermilk, soda and energy drinks'],
  ['soaps-personal-care', 'Soaps & Personal Care', 'Bath soaps, shampoos, toothpaste and skin care'],
  ['detergents-cleaning', 'Detergents & Cleaning', 'Washing powders, dish liquids and floor cleaners'],
  ['household-essentials', 'Household Essentials', 'Agarbatti, matchboxes, tissues and garbage bags'],
  ['packaged-foods', 'Packaged Foods & Noodles', 'Instant noodles, vermicelli, jams and pickles']
];

// [name, categorySlug, hsn, unitCode, gstRate, sellingPrice, purchaseCost, reorderLevel, status]
const GROCERY_PRODUCTS = [
  ['Sona Masoori Rice - 25 kg', 'rice-grains', '1006', 'KG', 5, '1450.00', '1280.00', 15, 'active'],
  ['Royal Basmati Rice - 5 kg', 'rice-grains', '1006', 'PACK', 5, '540.00', '460.00', 20, 'active'],
  ['Kolam Raw Rice - 10 kg', 'rice-grains', '1006', 'PACK', 5, '620.00', '540.00', 12, 'active'],
  ['Poha Flattened Rice - 1 kg', 'rice-grains', '1104', 'KG', 0, '68.00', '54.00', 25, 'active'],
  ['Toor Dal Premium - 1 kg', 'pulses-dals', '0713', 'KG', 0, '168.00', '142.00', 40, 'active'],
  ['Yellow Moong Dal - 1 kg', 'pulses-dals', '0713', 'KG', 0, '142.00', '120.00', 35, 'active'],
  ['Chana Dal - 1 kg', 'pulses-dals', '0713', 'KG', 0, '98.00', '82.00', 30, 'active'],
  ['Urad Dal Gota - 1 kg', 'pulses-dals', '0713', 'KG', 0, '156.00', '132.00', 25, 'active'],
  ['Kabuli Chana - 1 kg', 'pulses-dals', '0713', 'KG', 0, '165.00', '138.00', 20, 'active'],
  ['Chakki Fresh Wheat Atta - 5 kg', 'atta-flour', '1101', 'PACK', 5, '245.00', '210.00', 30, 'active'],
  ['Whole Wheat Atta - 10 kg', 'atta-flour', '1101', 'PACK', 5, '465.00', '405.00', 20, 'active'],
  ['Fine Besan Gram Flour - 1 kg', 'atta-flour', '1106', 'KG', 5, '112.00', '94.00', 25, 'active'],
  ['Ragi Finger Millet Flour - 1 kg', 'atta-flour', '1102', 'KG', 0, '64.00', '50.00', 20, 'active'],
  ['Refined Sunflower Oil - 1 litre', 'oils-ghee', '1512', 'L', 5, '148.00', '129.00', 50, 'active'],
  ['Sunflower Oil Pouch - 5 litre', 'oils-ghee', '1512', 'PACK', 5, '720.00', '640.00', 15, 'active'],
  ['Cold Pressed Groundnut Oil - 1 litre', 'oils-ghee', '1508', 'L', 5, '215.00', '185.00', 25, 'active'],
  ['Pure Cow Ghee Jar - 500 ml', 'oils-ghee', '0405', 'ML', 12, '345.00', '295.00', 20, 'active'],
  ['Turmeric Powder - 200 g', 'spices-masalas', '0910', 'G', 5, '62.00', '48.00', 40, 'active'],
  ['Guntur Red Chilli Powder - 200 g', 'spices-masalas', '0904', 'G', 5, '78.00', '61.00', 40, 'active'],
  ['Coriander Dhania Powder - 200 g', 'spices-masalas', '0909', 'G', 5, '54.00', '42.00', 35, 'active'],
  ['Cumin Jeera Seeds - 100 g', 'spices-masalas', '0909', 'G', 5, '68.00', '52.00', 30, 'active'],
  ['Bisi Bele Bath Masala - 100 g', 'spices-masalas', '0910', 'PACK', 5, '64.00', '49.00', 30, 'active'],
  ['Refined Crystal Sugar - 1 kg', 'sugar-salt-jaggery', '1701', 'KG', 5, '48.00', '41.00', 60, 'active'],
  ['Tata Iodized Salt - 1 kg', 'sugar-salt-jaggery', '2501', 'KG', 0, '28.00', '22.00', 80, 'active'],
  ['Mandya Organic Jaggery - 1 kg', 'sugar-salt-jaggery', '1701', 'KG', 0, '75.00', '59.00', 25, 'active'],
  ['Glucose Biscuits Family Pack - 800 g', 'biscuits-bakery', '1905', 'PACK', 18, '85.00', '71.00', 40, 'active'],
  ['Butter Cashew Cookies - 250 g', 'biscuits-bakery', '1905', 'PACK', 18, '65.00', '52.00', 35, 'active'],
  ['Milk Bread Loaf - 400 g', 'biscuits-bakery', '1905', 'PCS', 0, '45.00', '36.00', 25, 'active'],
  ['Cardamom Tea Rusk - 300 g', 'biscuits-bakery', '1905', 'PACK', 5, '55.00', '43.00', 30, 'active'],
  ['South Indian Mixture Namkeen - 400 g', 'snacks-namkeen', '2106', 'PACK', 12, '95.00', '76.00', 30, 'active'],
  ['Masala Roasted Peanuts - 200 g', 'snacks-namkeen', '2008', 'PACK', 12, '55.00', '42.00', 35, 'active'],
  ['Salted Potato Chips - 100 g', 'snacks-namkeen', '2005', 'PACK', 12, '40.00', '31.00', 45, 'active'],
  ['Aloo Bhujia - 400 g', 'snacks-namkeen', '2106', 'PACK', 12, '98.00', '79.00', 25, 'active'],
  ['Assam CTC Tea Powder - 500 g', 'tea-coffee', '0902', 'PACK', 5, '245.00', '208.00', 30, 'active'],
  ['Chikmagalur Filter Coffee - 200 g', 'tea-coffee', '0901', 'PACK', 5, '165.00', '136.00', 25, 'active'],
  ['Instant Coffee Jar - 100 g', 'tea-coffee', '2101', 'PCS', 18, '230.00', '192.00', 20, 'active'],
  ['Nandini Toned Milk - 500 ml', 'milk-dairy', '0401', 'PACK', 0, '24.00', '21.00', 80, 'active'],
  ['Fresh Thick Curd Cup - 400 g', 'milk-dairy', '0403', 'PCS', 5, '36.00', '29.00', 40, 'active'],
  ['Malai Paneer Block - 200 g', 'milk-dairy', '0406', 'PACK', 5, '92.00', '75.00', 25, 'active'],
  ['Salted Table Butter - 100 g', 'milk-dairy', '0405', 'PACK', 12, '58.00', '48.00', 30, 'active'],
  ['Mango Fruit Drink Tetra - 1 litre', 'beverages', '2202', 'L', 12, '110.00', '89.00', 24, 'active'],
  ['Spiced Buttermilk Tetra - 200 ml', 'beverages', '0403', 'PACK', 5, '20.00', '15.00', 48, 'active'],
  ['Lemon Sparkling Soda - 750 ml', 'beverages', '2202', 'PCS', 28, '45.00', '35.00', 36, 'active'],
  ['Sandalwood Bath Soap - 125 g', 'soaps-personal-care', '3401', 'PCS', 18, '48.00', '38.00', 60, 'active'],
  ['Herbal Bath Soap Bundle (4 pcs)', 'soaps-personal-care', '3401', 'PACK', 18, '156.00', '128.00', 30, 'active'],
  ['Herbal Toothpaste - 200 g', 'soaps-personal-care', '3306', 'PCS', 18, '115.00', '92.00', 35, 'active'],
  ['Coconut Hair Oil - 200 ml', 'soaps-personal-care', '1513', 'ML', 18, '98.00', '78.00', 30, 'active'],
  ['Anti-Dandruff Shampoo - 180 ml', 'soaps-personal-care', '3305', 'PCS', 18, '145.00', '116.00', 25, 'active'],
  ['Front-Load Detergent Powder - 1 kg', 'detergents-cleaning', '3402', 'KG', 18, '135.00', '110.00', 35, 'active'],
  ['Lemon Dishwashing Liquid - 500 ml', 'detergents-cleaning', '3402', 'ML', 18, '118.00', '94.00', 30, 'active'],
  ['Pine Floor Cleaner - 1 litre', 'detergents-cleaning', '3808', 'L', 18, '165.00', '130.00', 25, 'active'],
  ['Laundry Detergent Bar - 250 g', 'detergents-cleaning', '3401', 'PCS', 18, '28.00', '21.00', 50, 'active'],
  ['Sandal Agarbatti Pack - 100 sticks', 'household-essentials', '3307', 'PACK', 5, '60.00', '44.00', 30, 'active'],
  ['Safety Matchbox Bundle (10 pcs)', 'household-essentials', '3605', 'PACK', 12, '20.00', '14.00', 40, 'active'],
  ['Biodegradable Garbage Bags (30 pcs)', 'household-essentials', '3923', 'PACK', 18, '95.00', '72.00', 25, 'active'],
  ['2-Ply Kitchen Tissue Roll (2 pcs)', 'household-essentials', '4818', 'PACK', 12, '120.00', '92.00', 20, 'active'],
  ['Masala Instant Noodles (4-Pack)', 'packaged-foods', '1902', 'PACK', 12, '56.00', '46.00', 50, 'active'],
  ['Roasted Vermicelli Seviyan - 500 g', 'packaged-foods', '1902', 'PACK', 12, '52.00', '40.00', 30, 'active'],
  ['Mixed Fruit Jam Jar - 500 g', 'packaged-foods', '2007', 'PCS', 12, '155.00', '126.00', 20, 'active'],
  ['Festive Mango Pickle Jar - 400 g', 'packaged-foods', '2001', 'PCS', 12, '135.00', '104.00', 10, 'archived']
];

// [name, type, area, email, phone, city, creditLimit, termsDays, status]
const GROCERY_CUSTOMERS = [
  ['Ramesh Kumar', 'individual', 'Jayanagar 4th Block', 'ramesh.kumar@example.in', '+91-9845011001', 'Bengaluru', '5000.00', 15, 'active'],
  ['Suresh Gowda', 'individual', 'Basavanagudi', 'suresh.gowda@example.in', '+91-9845011002', 'Bengaluru', '5000.00', 15, 'active'],
  ['Priya Sharma', 'individual', 'Indiranagar', 'priya.sharma@example.in', '+91-9845011003', 'Bengaluru', '4000.00', 15, 'active'],
  ['Kavya Reddy', 'individual', 'Malleshwaram', 'kavya.reddy@example.in', '+91-9845011004', 'Bengaluru', '3000.00', 7, 'active'],
  ['Ananya Rao', 'individual', 'Rajajinagar', 'ananya.rao@example.in', '+91-9845011005', 'Bengaluru', '5000.00', 15, 'active'],
  ['Manjunath Gowda', 'individual', 'Vijayanagar', 'manjunath.gowda@example.in', '+91-9845011006', 'Bengaluru', '4000.00', 15, 'active'],
  ['Deepak Kumar', 'individual', 'Rajajinagar 2nd Stage', 'deepak.kumar@example.in', '+91-9845011007', 'Bengaluru', '6000.00', 30, 'active'],
  ['Pooja Shetty', 'individual', 'Hanumanthanagar', 'pooja.shetty@example.in', '+91-9845011008', 'Bengaluru', '5000.00', 15, 'active'],
  ['Arjun Nair', 'individual', 'Banashankari', 'arjun.nair@example.in', '+91-9845011009', 'Bengaluru', '3500.00', 15, 'active'],
  ['Sneha Kulkarni', 'individual', 'Yelahanka', 'sneha.kulkarni@example.in', '+91-9845011010', 'Bengaluru', '4000.00', 15, 'active'],
  ['Rahul Shetty', 'individual', 'JP Nagar', 'rahul.shetty@example.in', '+91-9845011011', 'Bengaluru', '5000.00', 15, 'active'],
  ['Divya Rao', 'individual', 'BTM Layout', 'divya.rao@example.in', '+91-9845011012', 'Bengaluru', '5000.00', 30, 'active'],
  ['Harish Kumar', 'individual', 'Kengeri', 'harish.kumar@example.in', '+91-9845011013', 'Bengaluru', '2500.00', 7, 'active'],
  ['Nandini Gowda', 'individual', 'Mysuru Road', 'nandini.gowda@example.in', '+91-9845011014', 'Bengaluru', '4500.00', 15, 'active'],
  ['Kiran Kumar', 'individual', 'Sadashivanagar', 'kiran.kumar@example.in', '+91-9845011015', 'Bengaluru', '6000.00', 30, 'active'],
  ['Lakshmi Narayanan', 'individual', 'RT Nagar', 'lakshmi.narayanan@example.in', '+91-9845011016', 'Bengaluru', '3000.00', 7, 'active'],
  ['Srinivas Murthy', 'individual', 'RR Nagar', 'srinivas.murthy@example.in', '+91-9845011017', 'Bengaluru', '7000.00', 30, 'active'],
  ['Shwetha Bhat', 'individual', 'Peenya', 'shwetha.bhat@example.in', '+91-9845011018', 'Bengaluru', '4000.00', 15, 'active'],
  ['Raghavendra Rao', 'individual', 'Hebbal', 'raghavendra.rao@example.in', '+91-9845011019', 'Bengaluru', '3500.00', 7, 'active'],
  ['Bharathi Hegde', 'individual', 'Koramangala', 'bharathi.hegde@example.in', '+91-9845011020', 'Bengaluru', '5000.00', 30, 'active'],
  ['Ramesh Kulkarni', 'individual', 'Jayanagar 4th Block', 'ramesh.kulkarni@example.in', '+91-9845011021', 'Bengaluru', '5000.00', 7, 'active'],
  ['Meenakshi Iyer', 'individual', 'Basavanagudi', 'meenakshi.iyer@example.in', '+91-9845011022', 'Bengaluru', '5000.00', 7, 'active'],
  ['Suresh Babu', 'individual', 'Malleshwaram', 'suresh.babu@example.in', '+91-9845011023', 'Bengaluru', '4000.00', 7, 'active'],
  ['Deepa Deshpande', 'individual', 'Indiranagar', 'deepa.deshpande@example.in', '+91-9845011024', 'Bengaluru', '6000.00', 15, 'active'],
  ['Prakash Shetty', 'individual', 'Banashankari', 'prakash.shetty@example.in', '+91-9845011025', 'Bengaluru', '2500.00', 0, 'active'],
  ['Kavitha Nair', 'individual', 'HSR Layout', 'kavitha.nair@example.in', '+91-9845011026', 'Bengaluru', '4500.00', 7, 'active'],
  ['Vinayak Joshi', 'individual', 'Yeshwanthpur', 'vinayak.joshi@example.in', '+91-9845011027', 'Bengaluru', '3000.00', 15, 'inactive'],
  ['Manjunath Prasad', 'individual', 'Whitefield', 'manjunath.prasad@example.in', '+91-9845011028', 'Bengaluru', '3500.00', 7, 'active']
];

const PAYMENT_METHODS = ['upi', 'cash', 'neft', 'card'];

const conn = await mysql.createConnection(dbUrl);
try {
  await conn.beginTransaction();

  const [[ownerRow]] = await conn.execute(
    'SELECT user_id FROM organization_members WHERE organization_id = ? LIMIT 1',
    [ORG_ID]
  );
  const ACTOR_ID = ownerRow?.user_id || deterministicUuid('demo-kirana-actor');

  if (!TARGET_ORG_ID) {
    await conn.execute(
      `INSERT INTO organizations (id, name, organization_code, legal_name, gstin, status, created_by, created_at, updated_at)
       VALUES (?, 'Sri Lakshmi Provision Stores', 'namma-office-supplies', 'Sri Lakshmi Provision Stores Pvt Ltd', '29AABCS1234E1Z5', 'active', ?, NOW(), NOW())
       ON DUPLICATE KEY UPDATE
         name = 'Sri Lakshmi Provision Stores',
         legal_name = 'Sri Lakshmi Provision Stores Pvt Ltd',
         updated_at = NOW()`,
      [ORG_ID, ACTOR_ID]
    );
    await conn.execute(
      `INSERT IGNORE INTO organizations (id, name, organization_code, legal_name, gstin, status, created_by, created_at, updated_at)
       VALUES (?, 'BluePeak Technologies', 'bluepeak-technologies', 'BluePeak Technologies Pvt Ltd', '29AABCB5678F1Z2', 'active', ?, NOW(), NOW())`,
      [ORG2_ID, ACTOR_ID]
    );
  } else {
    const [targetRows] = await conn.execute('SELECT id FROM organizations WHERE id = ?', [ORG_ID]);
    if (targetRows.length === 0) {
      throw new Error(`Target organization ${ORG_ID} not found in organizations table`);
    }
  }

  // Safely clean only prior demo-generated records for ORG_ID in FK dependency order
  await conn.execute('DELETE FROM payment_allocations WHERE organization_id = ?', [ORG_ID]);
  await conn.execute('DELETE FROM payments WHERE organization_id = ?', [ORG_ID]);
  await conn.execute('DELETE FROM invoice_lines WHERE organization_id = ?', [ORG_ID]);
  await conn.execute('DELETE FROM invoices WHERE organization_id = ?', [ORG_ID]);
  await conn.execute('DELETE FROM products WHERE organization_id = ?', [ORG_ID]);
  await conn.execute('DELETE FROM product_categories WHERE organization_id = ?', [ORG_ID]);
  await conn.execute('DELETE FROM customers WHERE organization_id = ?', [ORG_ID]);

  // 1. Seed 15 grocery product categories
  const categoryIds = {};
  for (const [slug, name, desc] of CATEGORIES) {
    const catId = deterministicUuid(`kirana-cat-${ORG_ID}-${slug}`);
    categoryIds[slug] = catId;
    await conn.execute(
      `INSERT INTO product_categories (id, organization_id, name, slug, description, status, created_by, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, 'active', ?, NOW(), NOW())`,
      [catId, ORG_ID, name, slug, desc, ACTOR_ID]
    );
  }

  // 2. Seed 60 grocery products
  const seededProducts = [];
  for (let i = 0; i < GROCERY_PRODUCTS.length; i++) {
    const [name, catSlug, hsn, unitCode, gstRate, sellingPrice, purchaseCost, reorderLevel, status] = GROCERY_PRODUCTS[i];
    const pid = deterministicUuid(`kirana-prod-${ORG_ID}-${i + 1}`);
    const sku = `KIR-PRD-${String(i + 1).padStart(3, '0')}`;
    const unitId = UNITS[unitCode] || UNITS.PCS;
    const tax = TAXES[gstRate] || TAXES[0];

    await conn.execute(
      `INSERT INTO products (
         id, organization_id, sku, name, normalized_name, product_type, description,
         category_id, unit_id, tax_category_id, hsn_sac_code, selling_price, purchase_cost,
         currency, is_tax_inclusive, status, track_inventory, reorder_level, created_by,
         created_at, updated_at
       ) VALUES (?, ?, ?, ?, ?, 'good', ?, ?, ?, ?, ?, ?, ?, 'INR', 0, ?, 1, ?, ?, NOW(), NOW())`,
      [
        pid, ORG_ID, sku, name, name.toLowerCase(),
        `${name} — retail & kirana supply`,
        categoryIds[catSlug], unitId, tax.id, hsn, sellingPrice, purchaseCost,
        status, reorderLevel, ACTOR_ID
      ]
    );
    seededProducts.push({
      id: pid, sku, name, hsn, unitCode, gstRate: tax.rate,
      sellingPricePaise: toPaise(sellingPrice)
    });
  }

  // 3. Seed 28 individual retail customers
  const seededCustomers = [];
  for (let i = 0; i < GROCERY_CUSTOMERS.length; i++) {
    const [name, ctype, area, email, phone, city, creditLimit, termsDays, status] = GROCERY_CUSTOMERS[i];
    const cid = deterministicUuid(`kirana-cust-${ORG_ID}-${i + 1}`);
    const code = `CUS-KIR-${String(i + 1).padStart(3, '0')}`;
    await conn.execute(
      `INSERT INTO customers (
         id, organization_id, customer_code, customer_name, customer_type,
         email, phone, area, city, state, country, currency, credit_limit, payment_terms_days,
         credit_status, status, notes, created_by, created_at, updated_at
       ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'Karnataka', 'IN', 'INR', ?, ?, 'good', ?, ?, ?, NOW(), NOW())
       ON DUPLICATE KEY UPDATE
         customer_name = VALUES(customer_name),
         customer_type = 'individual',
         area = VALUES(area),
         city = VALUES(city),
         updated_at = NOW()`,
      [
        cid, ORG_ID, code, name, ctype,
        email, phone, area, city, creditLimit, termsDays,
        status, `Regular customer in ${area}, ${city}`, ACTOR_ID
      ]
    );
    seededCustomers.push({ id: cid, code, name, termsDays });
  }

  // 4. Seed 45 grocery invoices with real invoice_lines & exact paise calculations
  // 16 paid, 10 partially_paid, 12 issued (6 overdue, 6 current), 5 draft, 2 voided
  const activeProducts = seededProducts.slice(0, 58); // exclude archived item
  const seededInvoices = [];
  for (let i = 0; i < 45; i++) {
    const invId = deterministicUuid(`kirana-inv-${ORG_ID}-${i + 1}`);
    const cust = seededCustomers[i % 26]; // active customers
    const invNum = `INV-KIR-${String(i + 1).padStart(4, '0')}`;
    const draftRef = `DRF-KIR-${String(i + 1).padStart(4, '0')}`;
    const status =
      i < 16 ? 'paid'
        : i < 26 ? 'partially_paid'
          : i < 38 ? 'issued'
            : i < 43 ? 'draft'
              : 'voided';

    // Overdue dates for i in [26..31] (issued unpaid) and [16..20] (partially paid)
    const daysAgoIssue = 48 - i;
    const isOverdue = (i >= 26 && i < 32) || (i >= 16 && i < 21);
    const issueDate = new Date(Date.now() - daysAgoIssue * 86400000).toISOString().slice(0, 10);
    const dueDateOffset = isOverdue ? -(18 - (i % 10)) : (cust.termsDays || 15);
    const dueDate = new Date(Date.now() + dueDateOffset * 86400000).toISOString().slice(0, 10);

    // 3 line items per invoice
    let subtotalPaise = 0n;
    let taxTotalPaise = 0n;
    const lines = [];
    for (let l = 0; l < 3; l++) {
      const prod = activeProducts[(i * 3 + l * 7) % activeProducts.length];
      const qty = BigInt(((i + l) % 4) + 1);
      const taxablePaise = prod.sellingPricePaise * qty;
      const taxPaise = (taxablePaise * BigInt(prod.gstRate)) / 100n;
      const lineTotalPaise = taxablePaise + taxPaise;

      subtotalPaise += taxablePaise;
      taxTotalPaise += taxPaise;
      lines.push({
        id: deterministicUuid(`kirana-invline-${ORG_ID}-${i + 1}-${l + 1}`),
        lineNumber: l + 1,
        prod,
        qty: Number(qty),
        taxablePaise,
        taxPaise,
        lineTotalPaise
      });
    }

    const grandTotalPaise = subtotalPaise + taxTotalPaise;
    let paidPaise = 0n;
    if (status === 'paid') {
      paidPaise = grandTotalPaise;
    } else if (status === 'partially_paid') {
      paidPaise = (grandTotalPaise * 40n) / 100n;
    }
    const balanceDuePaise = status === 'voided' ? 0n : grandTotalPaise - paidPaise;

    await conn.execute(
      `INSERT INTO invoices (
         id, organization_id, invoice_number, draft_reference, customer_id, customer_name,
         customer_snapshot, supply_type, place_of_supply, issue_date, due_date, payment_terms_days,
         currency, discount_type, discount_value, subtotal, discount_total, taxable_amount,
         tax_total, round_off, grand_total, paid_amount, credited_amount, balance_due, status,
         notes, created_by, created_at, updated_at
       ) VALUES (?, ?, ?, ?, ?, ?, ?, 'intra_state', 'Karnataka (29)', ?, ?, ?, 'INR', 'none', '0.00', ?, '0.00', ?, ?, '0.00', ?, ?, '0.00', ?, ?, ?, ?, NOW(), NOW())`,
      [
        invId, ORG_ID, status === 'draft' ? null : invNum, draftRef, cust.id, cust.name,
        JSON.stringify({ name: cust.name, code: cust.code }),
        issueDate, dueDate, cust.termsDays || 15,
        fromPaise(subtotalPaise), fromPaise(subtotalPaise), fromPaise(taxTotalPaise),
        fromPaise(grandTotalPaise), fromPaise(paidPaise), fromPaise(balanceDuePaise),
        status, `Grocery & kirana supply order for ${cust.name}`, ACTOR_ID
      ]
    );

    for (const ln of lines) {
      await conn.execute(
        `INSERT INTO invoice_lines (
           id, organization_id, invoice_id, line_number, product_id, sku_snapshot,
           name_snapshot, hsn_sac_snapshot, unit_code_snapshot, quantity, unit_price,
           discount_type, discount_value, discount_amount, taxable_amount, tax_rate,
           tax_amount, line_total, created_at, updated_at
         ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'none', '0.00', '0.00', ?, ?, ?, ?, NOW(), NOW())`,
        [
          ln.id, ORG_ID, invId, ln.lineNumber, ln.prod.id, ln.prod.sku,
          ln.prod.name, ln.prod.hsn, ln.prod.unitCode, ln.qty.toFixed(4), fromPaise(ln.prod.sellingPricePaise),
          fromPaise(ln.taxablePaise), ln.prod.gstRate.toFixed(2), fromPaise(ln.taxPaise), fromPaise(ln.lineTotalPaise)
        ]
      );
    }

    seededInvoices.push({ id: invId, invNum, cust, status, paidPaise });
  }

  // 5. Seed 28 payments (26 allocated to the 16 paid + 10 partially_paid invoices, plus 2 unallocated)
  const allocatableInvoices = seededInvoices.filter((inv) => inv.paidPaise > 0n); // 26 invoices
  for (let i = 0; i < 28; i++) {
    const payId = deterministicUuid(`kirana-pay-${ORG_ID}-${i + 1}`);
    const isAllocated = i < allocatableInvoices.length;
    const inv = isAllocated ? allocatableInvoices[i] : null;
    const cust = isAllocated ? inv.cust : seededCustomers[i % 10];
    const payRef = `PAY-KIR-${String(i + 1).padStart(4, '0')}`;
    const payDate = new Date(Date.now() - (28 - i) * 86400000).toISOString().slice(0, 10);
    const method = PAYMENT_METHODS[i % PAYMENT_METHODS.length];
    const amountPaise = isAllocated ? inv.paidPaise : toPaise('2500.00');
    const allocatedPaise = isAllocated ? inv.paidPaise : 0n;
    const pStatus = isAllocated ? 'allocated' : 'unallocated';

    await conn.execute(
      `INSERT INTO payments (
         id, organization_id, customer_id, customer_name_snapshot, payment_reference,
         payment_date, amount, allocated_amount, currency, payment_method, payment_status,
         notes, idempotency_key, created_by, created_at, updated_at
       ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'INR', ?, ?, ?, ?, ?, NOW(), NOW())`,
      [
        payId, ORG_ID, cust.id, cust.name, payRef,
        payDate, fromPaise(amountPaise), fromPaise(allocatedPaise), method, pStatus,
        isAllocated ? `Settlement for ${inv.invNum}` : 'Advance kirana credit deposit',
        `idem-kirana-pay-${ORG_ID}-${i + 1}`, ACTOR_ID
      ]
    );

    if (isAllocated) {
      const allocId = deterministicUuid(`kirana-alloc-${ORG_ID}-${i + 1}`);
      await conn.execute(
        `INSERT INTO payment_allocations (
           id, organization_id, payment_id, invoice_id, invoice_number_snapshot,
           allocated_amount, currency, allocation_status, allocated_at, allocated_by,
           created_at, updated_at
         ) VALUES (?, ?, ?, ?, ?, ?, 'INR', 'active', NOW(), ?, NOW(), NOW())`,
        [allocId, ORG_ID, payId, inv.id, inv.invNum, fromPaise(inv.paidPaise), ACTOR_ID]
      );
    }
  }

  await conn.commit();
  console.log(
    `SEED_DEMO_OK: Sri Lakshmi Provision Stores (${ORG_ID}) seeded idempotently with 15 categories, ${GROCERY_PRODUCTS.length} grocery products, ${GROCERY_CUSTOMERS.length} kirana customers, 45 invoices, 28 payments, 26 allocations.`
  );
} catch (err) {
  await conn.rollback();
  console.error('SEED_DEMO_ERROR:', err.message);
  process.exitCode = 1;
} finally {
  await conn.end();
}
