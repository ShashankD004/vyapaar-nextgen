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

const ORG_ID = deterministicUuid('demo-org-namma-office-supplies');
const ORG2_ID = deterministicUuid('demo-org-bluepeak-technologies');

const COMPANIES = [
  'Deccan Industrial Systems', 'Aster Retail Solutions', 'GreenRoute Logistics',
  'UrbanCraft Manufacturing', 'Pristine Packaging Works', 'Meridian Business Services',
  'SouthStar Components', 'Vertex Digital Solutions', 'Cauvery Precision Tools',
  'Malnad Agro Traders', 'Kaveri Electricals', 'Sahyadri Engineering',
  'Bengaluru Cloud Systems', 'Mysuru Silk Exports', 'Mangalore Marine Supplies',
  'Hubli Steel Fabricators', 'Belgaum Hydraulics', 'Udupi Food Processors',
  'Shimoga Paper Mills', 'Tumkur Auto Ancillaries'
];

const PRODUCTS = [
  ['Precision Brass Valve', '8481', '1250.00'], ['Industrial Servo Motor', '8501', '14500.00'],
  ['Heavy Duty Packaging Tape', '3919', '180.00'], ['Corrugated Shipping Box (50pk)', '4819', '2400.00'],
  ['Hydraulic Pressure Gauge', '9026', '3200.00'], ['Stainless Steel Flange 2in', '7307', '890.00'],
  ['LED Highbay Luminaires 150W', '9405', '4600.00'], ['Thermal Barcode Printer', '8443', '11800.00'],
  ['A4 Copier Paper (10 Reams)', '4802', '2950.00'], ['Ergonomic Office Chair', '9401', '8500.00'],
  ['UPS Battery Backup 2kVA', '8504', '16200.00'], ['Cat6 Shielded Cable 305m', '8544', '7400.00'],
  ['Safety Helmet & Vest Kit', '6506', '650.00'], ['CNC Coolant Concentrate 20L', '3403', '5100.00'],
  ['Digital Vernier Caliper', '9017', '2150.00'], ['Pallet Stretch Film Roll', '3920', '1450.00'],
  ['Three-Phase Contactor 32A', '8536', '1950.00'], ['Laser Toner Cartridge', '8443', '3400.00'],
  ['Warehouse Racking Bay', '7308', '18900.00'], ['Annual AMC Support Plan', '9987', '24000.00']
];

const conn = await mysql.createConnection(dbUrl);
try {
  await conn.beginTransaction();

  await conn.execute(
    `INSERT IGNORE INTO organizations (id, name, organization_code, legal_name, gstin, status)
     VALUES (?, 'Namma Office Supplies', 'namma-office-supplies', 'Namma Office Supplies Pvt Ltd', '29AABCN1234E1Z5', 'active'),
            (?, 'BluePeak Technologies', 'bluepeak-technologies', 'BluePeak Technologies Pvt Ltd', '29AABCB5678F1Z2', 'active')`,
    [ORG_ID, ORG2_ID]
  );

  for (let i = 0; i < COMPANIES.length; i++) {
    const cid = deterministicUuid(`demo-cust-${i + 1}`);
    const code = `CUS-DEMO-${String(i + 1).padStart(3, '0')}`;
    const email = `accounts.${i + 1}@example.com`;
    const status = i === 18 ? 'inactive' : 'active';
    await conn.execute(
      `INSERT IGNORE INTO customers (id, organization_id, customer_code, customer_name, customer_type, email, currency, payment_terms_days, status)
       VALUES (?, ?, ?, ?, 'business', ?, 'INR', ?, ?)`,
      [cid, ORG_ID, code, COMPANIES[i], email, [15, 30, 45][i % 3], status]
    );
  }

  for (let i = 0; i < PRODUCTS.length; i++) {
    const pid = deterministicUuid(`demo-prod-${i + 1}`);
    const sku = `PRD-DEMO-${String(i + 1).padStart(3, '0')}`;
    const [name, hsn, price] = PRODUCTS[i];
    await conn.execute(
      `INSERT IGNORE INTO products (id, organization_id, sku, name, hsn_sac_code, selling_price, currency, status)
       VALUES (?, ?, ?, ?, ?, ?, 'INR', 'active')`,
      [pid, ORG_ID, sku, name, hsn, price]
    );
  }

  for (let i = 0; i < 30; i++) {
    const invId = deterministicUuid(`demo-inv-${i + 1}`);
    const custId = deterministicUuid(`demo-cust-${(i % 20) + 1}`);
    const custName = COMPANIES[i % 20];
    const invNum = `INV-DEMO-${String(i + 1).padStart(4, '0')}`;
    const status = i < 10 ? 'paid' : i < 18 ? 'partially_paid' : i < 26 ? 'issued' : i < 29 ? 'draft' : 'voided';
    const total = ((i + 1) * 2500).toFixed(2);
    const paid = status === 'paid' ? total : status === 'partially_paid' ? ((i + 1) * 1000).toFixed(2) : '0.00';
    const due = status === 'voided' ? '0.00' : (Number(total) - Number(paid)).toFixed(2);
    const issueDate = new Date(Date.now() - (45 - i) * 86400000).toISOString().slice(0, 10);
    const dueDate = new Date(Date.now() - (15 - i) * 86400000).toISOString().slice(0, 10);

    await conn.execute(
      `INSERT IGNORE INTO invoices (id, organization_id, invoice_number, draft_reference, customer_id, customer_name, customer_snapshot, issue_date, due_date, currency, subtotal, taxable_amount, grand_total, paid_amount, balance_due, status)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'INR', ?, ?, ?, ?, ?, ?)`,
      [invId, ORG_ID, status === 'draft' ? null : invNum, `DRF-DEMO-${i + 1}`, custId, custName, JSON.stringify({ name: custName }), issueDate, dueDate, total, total, total, paid, due, status]
    );
  }

  for (let i = 0; i < 20; i++) {
    const payId = deterministicUuid(`demo-pay-${i + 1}`);
    const custId = deterministicUuid(`demo-cust-${(i % 20) + 1}`);
    const custName = COMPANIES[i % 20];
    const payRef = `PAY-DEMO-${String(i + 1).padStart(4, '0')}`;
    const payDate = new Date(Date.now() - (20 - i) * 86400000).toISOString().slice(0, 10);
    const isAllocated = i < 18;
    const invTotal = ((i + 1) * 2500).toFixed(2);
    const invPaid = i < 10 ? invTotal : ((i + 1) * 1000).toFixed(2);
    const amount = isAllocated ? invPaid : '5000.00';
    const allocated = isAllocated ? invPaid : '0.00';
    const pStatus = isAllocated ? 'allocated' : 'unallocated';

    await conn.execute(
      `INSERT IGNORE INTO payments (id, organization_id, customer_id, customer_name_snapshot, payment_reference, payment_date, amount, allocated_amount, currency, payment_method, payment_status, idempotency_key)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'INR', 'neft', ?, ?)`,
      [payId, ORG_ID, custId, custName, payRef, payDate, amount, allocated, pStatus, `idem-demo-pay-${i + 1}`]
    );

    if (isAllocated) {
      const allocId = deterministicUuid(`demo-alloc-${i + 1}`);
      const invId = deterministicUuid(`demo-inv-${i + 1}`);
      const invNum = `INV-DEMO-${String(i + 1).padStart(4, '0')}`;
      await conn.execute(
        `INSERT IGNORE INTO payment_allocations (id, organization_id, payment_id, invoice_id, invoice_number_snapshot, allocated_amount, currency, allocation_status, allocated_at)
         VALUES (?, ?, ?, ?, ?, ?, 'INR', 'active', NOW())`,
        [allocId, ORG_ID, payId, invId, invNum, invPaid]
      );
    }
  }

  await conn.commit();
  console.log('SEED_DEMO_OK: 2 organizations, 20 customers, 20 products, 30 invoices, 20 payments, 18 allocations seeded idempotently.');
} catch (err) {
  await conn.rollback();
  console.error('SEED_DEMO_ERROR:', err.message);
  process.exitCode = 1;
} finally {
  await conn.end();
}
