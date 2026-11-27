const Database = require('better-sqlite3');
const fs = require('fs');
const path = require('path');
const { app } = require('electron');

let db = null;

function getDatabasePath() {
  const userDataPath = app.getPath('userData');
  return path.join(userDataPath, 'pos-database.db');
}

function initDatabase() {
  if (db) return db;
  const dbPath = getDatabasePath();
  console.log('Inicializando base de datos en:', dbPath);
  db = new Database(dbPath);
  db.pragma('journal_mode = WAL');
  createTables();
  return db;
}

function createTables() {
  db.exec(`
    CREATE TABLE IF NOT EXISTS business_config (
      id INTEGER PRIMARY KEY CHECK (id = 1),
      name TEXT NOT NULL,
      currency TEXT NOT NULL,
      tax_rate REAL NOT NULL,
      tax_included INTEGER NOT NULL,
      is_configured INTEGER NOT NULL DEFAULT 0,
      active_language TEXT DEFAULT 'es',
      address TEXT DEFAULT '',
      phone TEXT DEFAULT '',
      tax_id TEXT DEFAULT '',
      receipt_message TEXT DEFAULT ''
    )
  `);

  // Add missing columns to existing tables if needed (safe migration)
  try { db.exec(`ALTER TABLE business_config ADD COLUMN address TEXT DEFAULT ''`); } catch(e) {}
  try { db.exec(`ALTER TABLE business_config ADD COLUMN phone TEXT DEFAULT ''`); } catch(e) {}
  try { db.exec(`ALTER TABLE business_config ADD COLUMN tax_id TEXT DEFAULT ''`); } catch(e) {}
  try { db.exec(`ALTER TABLE business_config ADD COLUMN receipt_message TEXT DEFAULT ''`); } catch(e) {}

  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      email TEXT UNIQUE NOT NULL,
      password TEXT NOT NULL,
      role TEXT NOT NULL CHECK(role IN ('admin', 'cashier'))
    )
  `);

  db.exec(`
    CREATE TABLE IF NOT EXISTS categories (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT UNIQUE NOT NULL
    )
  `);

  db.exec(`
    CREATE TABLE IF NOT EXISTS products (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      description TEXT,
      barcode TEXT UNIQUE,
      category TEXT NOT NULL,
      sale_price REAL NOT NULL,
      cost_price REAL NOT NULL,
      stock INTEGER NOT NULL DEFAULT 0,
      min_stock INTEGER NOT NULL DEFAULT 5,
      image TEXT,
      FOREIGN KEY (category) REFERENCES categories(name)
    )
  `);

  db.exec(`
    CREATE TABLE IF NOT EXISTS kardex_movements (
      id TEXT PRIMARY KEY,
      product_id TEXT NOT NULL,
      product_name TEXT NOT NULL,
      type TEXT NOT NULL CHECK(type IN ('in', 'out', 'adjustment')),
      quantity INTEGER NOT NULL,
      reason TEXT NOT NULL,
      timestamp TEXT NOT NULL,
      FOREIGN KEY (product_id) REFERENCES products(id)
    )
  `);

  db.exec(`
    CREATE TABLE IF NOT EXISTS customers (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      tax_id TEXT,
      email TEXT,
      phone TEXT,
      created_at TEXT NOT NULL
    )
  `);

  db.exec(`
    CREATE TABLE IF NOT EXISTS coupons (
      id TEXT PRIMARY KEY,
      code TEXT UNIQUE NOT NULL,
      type TEXT NOT NULL CHECK(type IN ('percent', 'fixed')),
      value REAL NOT NULL,
      start_date TEXT NOT NULL,
      end_date TEXT NOT NULL,
      is_active INTEGER NOT NULL DEFAULT 1,
      min_purchase REAL
    )
  `);

  db.exec(`
    CREATE TABLE IF NOT EXISTS shifts (
      id TEXT PRIMARY KEY,
      opened_by TEXT NOT NULL,
      opened_by_name TEXT NOT NULL,
      opened_at TEXT NOT NULL,
      closed_at TEXT,
      initial_cash REAL NOT NULL,
      final_cash_physical REAL,
      total_sales_efectivo REAL DEFAULT 0,
      total_sales_tarjeta REAL DEFAULT 0,
      total_sales_transferencia REAL DEFAULT 0,
      cash_in_total REAL DEFAULT 0,
      cash_out_total REAL DEFAULT 0,
      cash_difference REAL,
      is_active INTEGER NOT NULL DEFAULT 1,
      FOREIGN KEY (opened_by) REFERENCES users(id)
    )
  `);

  db.exec(`
    CREATE TABLE IF NOT EXISTS sales (
      id TEXT PRIMARY KEY,
      ticket_number TEXT,
      shift_id TEXT NOT NULL,
      user_id TEXT NOT NULL,
      user_name TEXT NOT NULL,
      customer_id TEXT,
      customer_name TEXT,
      subtotal REAL NOT NULL,
      tax REAL NOT NULL,
      discount REAL DEFAULT 0,
      total REAL NOT NULL,
      payment_method TEXT NOT NULL CHECK(payment_method IN ('efectivo', 'tarjeta', 'transferencia')),
      amount_received REAL NOT NULL,
      change_amount REAL DEFAULT 0,
      coupon_code TEXT,
      timestamp TEXT NOT NULL,
      FOREIGN KEY (shift_id) REFERENCES shifts(id),
      FOREIGN KEY (user_id) REFERENCES users(id)
    )
  `);

  try { db.exec(`ALTER TABLE sales ADD COLUMN ticket_number TEXT`); } catch(e) {}

  db.exec(`
    CREATE TABLE IF NOT EXISTS sale_items (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      sale_id TEXT NOT NULL,
      product_id TEXT NOT NULL,
      product_name TEXT NOT NULL,
      quantity INTEGER NOT NULL,
      unit_price REAL NOT NULL,
      line_total REAL NOT NULL,
      unit_cost REAL NOT NULL,
      FOREIGN KEY (sale_id) REFERENCES sales(id)
    )
  `);

  db.exec(`
    CREATE TABLE IF NOT EXISTS cash_transactions (
      id TEXT PRIMARY KEY,
      shift_id TEXT NOT NULL,
      type TEXT NOT NULL CHECK(type IN ('in', 'out')),
      amount REAL NOT NULL,
      reason TEXT NOT NULL,
      timestamp TEXT NOT NULL,
      FOREIGN KEY (shift_id) REFERENCES shifts(id)
    )
  `);

  db.exec(`
    CREATE TABLE IF NOT EXISTS paused_sales (
      id TEXT PRIMARY KEY,
      shift_id TEXT NOT NULL,
      user_id TEXT NOT NULL,
      user_name TEXT NOT NULL,
      customer_id TEXT,
      customer_name TEXT,
      items TEXT NOT NULL,
      subtotal REAL NOT NULL,
      notes TEXT,
      paused_at TEXT NOT NULL,
      FOREIGN KEY (shift_id) REFERENCES shifts(id),
      FOREIGN KEY (user_id) REFERENCES users(id)
    )
  `);

  db.exec(`
    CREATE INDEX IF NOT EXISTS idx_sales_shift ON sales(shift_id);
    CREATE INDEX IF NOT EXISTS idx_sales_timestamp ON sales(timestamp);
    CREATE INDEX IF NOT EXISTS idx_sale_items_sale ON sale_items(sale_id);
    CREATE INDEX IF NOT EXISTS idx_kardex_product ON kardex_movements(product_id);
    CREATE INDEX IF NOT EXISTS idx_shifts_active ON shifts(is_active);
  `);

  console.log('Tablas de base de datos creadas exitosamente');
}

// ─────────────────────────────────────────────────────────────
// SEED DEMO DATA
// ─────────────────────────────────────────────────────────────

function getMimeTypeFromExtension(ext) {
  const map = {
    '.png': 'image/png',
    '.jpg': 'image/jpeg',
    '.jpeg': 'image/jpeg',
    '.webp': 'image/webp',
    '.gif': 'image/gif',
    '.svg': 'image/svg+xml',
    '.bmp': 'image/bmp'
  };
  return map[ext.toLowerCase()] || 'image/png';
}

function normalizeProductImage(imageValue) {
  if (!imageValue || typeof imageValue !== 'string') return null;
  if (imageValue.startsWith('data:')) return imageValue;
  if (!imageValue.startsWith('file://')) return imageValue;

  try {
    const normalizedPath = imageValue.replace(/^file:\/\//i, '').replace(/^\/+/, '');
    const decodedPath = decodeURIComponent(normalizedPath);
    const buffer = fs.readFileSync(decodedPath);
    const mimeType = getMimeTypeFromExtension(path.extname(decodedPath));
    return `data:${mimeType};base64,${buffer.toString('base64')}`;
  } catch (error) {
    console.warn('[seed] No se pudo cargar la imagen local:', imageValue, error.message);
    return imageValue;
  }
}

function uid() {
  return Math.random().toString(36).substr(2, 9);
}

function daysAgo(n, hourOffset = 9) {
  const d = new Date();
  d.setDate(d.getDate() - n);
  d.setHours(hourOffset, Math.floor(Math.random() * 59), 0, 0);
  return d.toISOString();
}

function seedDemoData(archetypeId, config) {
  const currency = config.currency || '$';
  const taxRate  = config.taxRate  || 16;
  const taxMult  = taxRate / 100;

  // ── 1. DEMO DATA DEFINITIONS PER ARCHETYPE ────────────────
  const DATA = {
    retail: {
      categories: ['Abarrotes', 'Bebidas', 'Snacks', 'Lácteos', 'Limpieza'],
      products: [
        { name: 'Arroz Grano Largo 1kg',  cat: 'Abarrotes', sale: 18.50, cost: 12.00, stock: 80, minStock: 20, barcode: '7501000111110', image: 'file:///C:/Users/paola/Desktop/imagenes/arroz.webp' },
        { name: 'Aceite Vegetal 1L',       cat: 'Abarrotes', sale: 32.00, cost: 21.00, stock: 40, minStock: 10, barcode: '7501000222220', image: 'file:///C:/Users/paola/Desktop/imagenes/aceite.webp' },
        { name: 'Frijol Negro 1kg',        cat: 'Abarrotes', sale: 22.00, cost: 15.00, stock: 60, minStock: 15, barcode: '7501000333330', image: 'file:///C:/Users/paola/Desktop/imagenes/frijol.webp' },
        { name: 'Coca-Cola 600ml',         cat: 'Bebidas',   sale: 16.00, cost:  9.00, stock: 72, minStock: 24, barcode: '7501055300013', image: 'file:///C:/Users/paola/Desktop/imagenes/cocacola.webp' },
        { name: 'Agua Natural 1.5L',       cat: 'Bebidas',   sale:  8.00, cost:  4.00, stock: 96, minStock: 30, barcode: '7502226560018', image: 'file:///C:/Users/paola/Desktop/imagenes/agua.webp' },
        { name: 'Sabritas Original 45g',   cat: 'Snacks',    sale: 12.00, cost:  7.00, stock: 48, minStock: 12, barcode: '7501011106041', image: 'file:///C:/Users/paola/Desktop/imagenes/sabritas.webp' },
        { name: 'Galletas Marias 200g',    cat: 'Snacks',    sale: 10.00, cost:  6.00, stock: 36, minStock: 10, barcode: '7622200002046', image: 'file:///C:/Users/paola/Desktop/imagenes/galletas.webp' },
        { name: 'Leche Entera 1L',         cat: 'Lácteos',   sale: 20.00, cost: 13.00, stock: 60, minStock: 20, barcode: '7501055108512', image: 'file:///C:/Users/paola/Desktop/imagenes/leche.webp' },
        { name: 'Yogurt Natural 900g',     cat: 'Lácteos',   sale: 28.00, cost: 18.00, stock: 24, minStock:  8, barcode: '7501005101017', image: 'file:///C:/Users/paola/Desktop/imagenes/yogurt.webp' },
        { name: 'Detergente Polvo 1kg',    cat: 'Limpieza',  sale: 42.00, cost: 28.00, stock: 25, minStock:  8, barcode: '7501003133011', image: 'file:///C:/Users/paola/Desktop/imagenes/detergente.webp' },
      ],
      customers: [
        { name: 'Rosa Méndez',    taxId: 'MERR801214', email: 'rosa.mendez@gmail.com', phone: '5551234567' },
        { name: 'Luis Hernández', taxId: 'HERL750630', email: 'luis.hdz@outlook.com',  phone: '5559876543' },
        { name: 'Ana García',     taxId: null,          email: 'ana.garcia@yahoo.com',  phone: '5554567890' },
      ]
    },
    food: {
      categories: ['Cafetería', 'Bebidas', 'Platos Fuertes', 'Postres', 'Panadería'],
      products: [
        { name: 'Café Americano',           cat: 'Cafetería',      sale: 35.00, cost: 10.00, stock: 200, minStock: 50, barcode: '8001000111110', image: 'file:///C:/Users/paola/Desktop/imagenes2/cafe.jpg' },
        { name: 'Cappuccino',               cat: 'Cafetería',      sale: 45.00, cost: 15.00, stock: 200, minStock: 50, barcode: '8001000222220', image: 'file:///C:/Users/paola/Desktop/imagenes2/capuchino.jpg' },
        { name: 'Latte Vainilla',           cat: 'Cafetería',      sale: 50.00, cost: 18.00, stock: 200, minStock: 50, barcode: '8001000333330', image: 'file:///C:/Users/paola/Desktop/imagenes2/lattevainilla.webp' },
        { name: 'Agua Natural 500ml',       cat: 'Bebidas',        sale: 15.00, cost:  5.00, stock: 100, minStock: 30, barcode: '8002000111110', image: 'file:///C:/Users/paola/Desktop/imagenes2/agua.png' },
        { name: 'Refresco de la Casa',      cat: 'Bebidas',        sale: 28.00, cost: 10.00, stock: 100, minStock: 30, barcode: '8002000222220', image: 'file:///C:/Users/paola/Desktop/imagenes2/refrescodelacasa.webp' },
        { name: 'Hamburguesa Clásica',      cat: 'Platos Fuertes', sale: 95.00, cost: 42.00, stock:  80, minStock: 20, barcode: '8003000111110', image: 'file:///C:/Users/paola/Desktop/imagenes2/hamburguesa.jpg' },
        { name: 'Club Sandwich',            cat: 'Platos Fuertes', sale: 85.00, cost: 38.00, stock:  80, minStock: 20, barcode: '8003000222220', image: 'file:///C:/Users/paola/Desktop/imagenes2/sandwich.png' },
        { name: 'Pay de Manzana',           cat: 'Postres',        sale: 45.00, cost: 15.00, stock:  40, minStock: 10, barcode: '8004000111110', image: 'file:///C:/Users/paola/Desktop/imagenes2/paymanzana.jpg' },
        { name: 'Brownie de Chocolate',     cat: 'Postres',        sale: 38.00, cost: 12.00, stock:  40, minStock: 10, barcode: '8004000222220', image: 'file:///C:/Users/paola/Desktop/imagenes2/brownie.jpg' },
        { name: 'Croissant de Mantequilla', cat: 'Panadería',      sale: 28.00, cost:  9.00, stock:  60, minStock: 15, barcode: '8005000111110', image: 'file:///C:/Users/paola/Desktop/imagenes2/croissant.jpg' },
      ],
      customers: [
        { name: 'Sandra Flores',  taxId: 'FLOS820415', email: 'sandra.f@gmail.com',    phone: '5551111111' },
        { name: 'Roberto Vega',   taxId: null,          email: 'roberto.v@outlook.com', phone: '5552222222' },
        { name: 'Mariana Soto',   taxId: 'SOTM910820', email: 'mariana.s@yahoo.com',   phone: '5553333333' },
      ]
    },
    pharma: {
      categories: ['Medicamentos', 'Cuidado Personal', 'Higiene', 'Primeros Auxilios', 'Vitaminas'],
      products: [
        { name: 'Paracetamol 500mg 20 tabs',    cat: 'Medicamentos',      sale: 28.00, cost: 14.00, stock: 120, minStock: 30, barcode: '7501234100010' },
        { name: 'Ibuprofeno 400mg 12 tabs',     cat: 'Medicamentos',      sale: 35.00, cost: 18.00, stock:  90, minStock: 25, barcode: '7501234100020' },
        { name: 'Amoxicilina 500mg 15 caps',    cat: 'Medicamentos',      sale: 85.00, cost: 48.00, stock:  60, minStock: 15, barcode: '7501234100030' },
        { name: 'Crema Hidratante 250ml',       cat: 'Cuidado Personal',  sale: 55.00, cost: 30.00, stock:  45, minStock: 10, barcode: '7501234200010' },
        { name: 'Shampoo Control Caída 400ml',  cat: 'Cuidado Personal',  sale: 89.00, cost: 52.00, stock:  30, minStock:  8, barcode: '7501234200020' },
        { name: 'Jabón Antibacterial 250ml',    cat: 'Higiene',           sale: 32.00, cost: 17.00, stock:  80, minStock: 20, barcode: '7501234300010' },
        { name: 'Papel Higiénico 12-pack',      cat: 'Higiene',           sale: 58.00, cost: 36.00, stock:  50, minStock: 12, barcode: '7501234300020' },
        { name: 'Alcohol 70% 500ml',            cat: 'Primeros Auxilios', sale: 38.00, cost: 20.00, stock:  70, minStock: 20, barcode: '7501234400010' },
        { name: 'Termómetro Digital',           cat: 'Primeros Auxilios', sale: 95.00, cost: 55.00, stock:  15, minStock:  5, barcode: '7501234400030' },
        { name: 'Vitamina C 1000mg 30 tabs',    cat: 'Vitaminas',         sale: 75.00, cost: 40.00, stock:  50, minStock: 12, barcode: '7501234500010' },
      ],
      customers: [
        { name: 'Graciela Muñoz',   taxId: null,          email: 'graciela.m@gmail.com',  phone: '5556666666' },
        { name: 'Ernesto Castillo', taxId: 'CAEE690715', email: 'ernesto.c@outlook.com',  phone: '5557777777' },
        { name: 'Patricia León',    taxId: null,          email: null,                    phone: '5558888888' },
      ]
    },
    boutique: {
      categories: ['Ropa Dama', 'Ropa Caballero', 'Calzado', 'Accesorios', 'Temporada'],
      products: [
        { name: 'Blusa Floral Talla M',         cat: 'Ropa Dama',      sale: 280.00, cost: 140.00, stock: 18, minStock: 4, barcode: '9001000111110' },
        { name: 'Vestido Casual Talla S',        cat: 'Ropa Dama',      sale: 420.00, cost: 210.00, stock: 12, minStock: 3, barcode: '9001000222220' },
        { name: 'Jeans Ajustado Dama 28',       cat: 'Ropa Dama',      sale: 380.00, cost: 190.00, stock: 15, minStock: 4, barcode: '9001000333330' },
        { name: 'Camisa Oxford Talla L',         cat: 'Ropa Caballero', sale: 340.00, cost: 170.00, stock: 14, minStock: 4, barcode: '9002000111110' },
        { name: 'Jeans Clásico Caballero 32',   cat: 'Ropa Caballero', sale: 390.00, cost: 195.00, stock: 16, minStock: 4, barcode: '9002000222220' },
        { name: 'Tenis Deportivo Dama #6',       cat: 'Calzado',        sale: 580.00, cost: 290.00, stock:  8, minStock: 2, barcode: '9003000111110' },
        { name: 'Bota Casual Caballero #27',    cat: 'Calzado',        sale: 650.00, cost: 325.00, stock:  6, minStock: 2, barcode: '9003000222220' },
        { name: 'Bolsa de Mano Piel',           cat: 'Accesorios',     sale: 480.00, cost: 240.00, stock:  8, minStock: 2, barcode: '9004000111110' },
        { name: 'Cinturón de Cuero',            cat: 'Accesorios',     sale: 180.00, cost:  90.00, stock: 15, minStock: 4, barcode: '9004000222220' },
        { name: 'Vestido de Fiesta Temporada',  cat: 'Temporada',      sale: 680.00, cost: 340.00, stock:  6, minStock: 2, barcode: '9005000111110' },
      ],
      customers: [
        { name: 'Valeria Morales',  taxId: 'MOVV900318', email: 'valeria.m@gmail.com',    phone: '5550000001' },
        { name: 'Alejandra Reyes',  taxId: null,          email: 'alejandra.r@outlook.com',phone: '5550000002' },
        { name: 'Gabriela Ortiz',   taxId: 'OOTG850512', email: 'gabriela.o@yahoo.com',   phone: '5550000003' },
      ]
    }
  };

  const schema = DATA[archetypeId] || DATA['retail'];

  const transaction = db.transaction(() => {
    // ── 2. CATEGORIES ─────────────────────────────────────────
    const catStmt = db.prepare(`INSERT OR IGNORE INTO categories (name) VALUES (?)`);
    for (const cat of schema.categories) {
      catStmt.run(cat);
    }

    // ── 3. PRODUCTS + KARDEX INICIAL ──────────────────────────
    const prodStmt = db.prepare(`
      INSERT OR IGNORE INTO products (id, name, description, barcode, category, sale_price, cost_price, stock, min_stock, image)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    const kdxStmt = db.prepare(`
      INSERT OR IGNORE INTO kardex_movements (id, product_id, product_name, type, quantity, reason, timestamp)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `);

    const productIds = [];
    for (const p of schema.products) {
      const pid = 'prod_' + uid();
      const normalizedImage = normalizeProductImage(p.image);
      productIds.push({ pid, ...p, image: normalizedImage || p.image || null });
      prodStmt.run(pid, p.name, '', p.barcode, p.cat, p.sale, p.cost, p.stock, p.minStock, normalizedImage || null);
      // Kardex de entrada inicial (hace 35 días)
      kdxStmt.run(
        'kdx_' + uid(), pid, p.name, 'in', p.stock,
        'Carga inicial de inventario', daysAgo(35, 8)
      );
    }

    // ── 4. CUSTOMERS ──────────────────────────────────────────
    const custStmt = db.prepare(`
      INSERT OR IGNORE INTO customers (id, name, tax_id, email, phone, created_at)
      VALUES (?, ?, ?, ?, ?, ?)
    `);
    const customerIds = [];
    for (const c of schema.customers) {
      const cid = 'cust_' + uid();
      customerIds.push({ cid, name: c.name });
      custStmt.run(cid, c.name, c.taxId || null, c.email || null, c.phone || null, daysAgo(40));
    }

    // ── 5. COUPONS (3) ────────────────────────────────────────
    const yearEnd = new Date().getFullYear() + '-12-31';
    const yearStart = new Date().getFullYear() + '-01-01';
    const couponStmt = db.prepare(`
      INSERT OR IGNORE INTO coupons (id, code, type, value, start_date, end_date, is_active, min_purchase)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `);
    couponStmt.run('coup_demo1', 'DESCUENTO10', 'percent', 10, yearStart, yearEnd, 1, null);
    couponStmt.run('coup_demo2', 'AHORRO50', 'fixed', 50, yearStart, yearEnd, 1, 200);

    // ── 6. READ USERS ─────────────────────────────────────────
    const allUsers = db.prepare('SELECT * FROM users').all();
    if (allUsers.length === 0) return; // safety: no users yet

    const adminUser   = allUsers.find(u => u.role === 'admin')  || allUsers[0];
    const cashierUser = allUsers.find(u => u.role === 'cashier') || adminUser;

    // ── 7. HISTORICAL SHIFTS + SALES ─────────────────────────
    const shiftStmt = db.prepare(`
      INSERT OR IGNORE INTO shifts (
        id, opened_by, opened_by_name, opened_at, closed_at,
        initial_cash, final_cash_physical,
        total_sales_efectivo, total_sales_tarjeta, total_sales_transferencia,
        cash_in_total, cash_out_total, cash_difference, is_active
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0)
    `);

    const saleStmt = db.prepare(`
      INSERT OR IGNORE INTO sales (
        id, ticket_number, shift_id, user_id, user_name,
        customer_id, customer_name,
        subtotal, tax, discount, total,
        payment_method, amount_received, change_amount,
        coupon_code, timestamp
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    const itemStmt = db.prepare(`
      INSERT OR IGNORE INTO sale_items (sale_id, product_id, product_name, quantity, unit_price, line_total, unit_cost)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `);

    const saleKdxStmt = db.prepare(`
      INSERT OR IGNORE INTO kardex_movements (id, product_id, product_name, type, quantity, reason, timestamp)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `);

    // Create 5 closed historical shifts (1 per week for past 5 weeks)
    const shiftDays   = [28, 21, 14, 7, 3];
    const payMethods  = ['efectivo', 'efectivo', 'tarjeta', 'efectivo', 'tarjeta', 'tarjeta'];
    let   ticketSeq   = 1;

    for (let si = 0; si < shiftDays.length; si++) {
      const dAgo     = shiftDays[si];
      const user     = si % 2 === 0 ? adminUser : cashierUser;
      const openTime = daysAgo(dAgo, 9);
      const closeHr  = 10 + Math.floor(Math.random() * 8); // 10–18
      const closeTime= daysAgo(dAgo, closeHr);
      const initCash = 500;

      const shiftId = 'shf_' + uid();
      let totalEfectivo = 0, totalTarjeta = 0;

      // ── INSERT SHIFT FIRST so sales FK is satisfied ──────────
      // Use placeholder totals; will update at end of loop
      shiftStmt.run(
        shiftId, user.id, user.name, openTime, closeTime,
        initCash, initCash,
        0, 0, 0,
        0, 0, 0
      );

      // 8–16 sales per shift
      const salesCount = 8 + Math.floor(Math.random() * 9);

      for (let vi = 0; vi < salesCount; vi++) {
        const saleId  = 'sal_' + uid();
        const ticketN = `T-${String(ticketSeq++).padStart(5, '0')}`;
        const method  = payMethods[(si + vi) % payMethods.length];

        // pick 1–3 random products
        const itemCount = 1 + Math.floor(Math.random() * 3);
        const usedProds = new Set();
        const items = [];
        let subtotal = 0;

        for (let ii = 0; ii < itemCount; ii++) {
          let p;
          let tries = 0;
          do {
            p = productIds[Math.floor(Math.random() * productIds.length)];
            tries++;
          } while (usedProds.has(p.pid) && tries < 20);
          usedProds.add(p.pid);
          const qty = 1 + Math.floor(Math.random() * 3);
          const lineTotal = parseFloat((p.sale * qty).toFixed(2));
          subtotal += lineTotal;
          items.push({ pid: p.pid, name: p.name, qty, price: p.sale, cost: p.cost, lineTotal });
        }

        subtotal = parseFloat(subtotal.toFixed(2));
        const taxAmt  = parseFloat(((subtotal * taxMult) / (1 + taxMult)).toFixed(2));
        const total   = subtotal;
        const received= method === 'efectivo' ? total + (Math.random() > 0.5 ? 20 : 0) : total;
        const change  = parseFloat((received - total).toFixed(2));

        // random customer (30% chance)
        const hasCust = Math.random() < 0.3 && customerIds.length > 0;
        const cust    = hasCust ? customerIds[Math.floor(Math.random() * customerIds.length)] : null;

        // timestamp within shift hours
        const saleTs = daysAgo(dAgo, 9 + Math.floor(Math.random() * (closeHr - 9)));

        saleStmt.run(
          saleId, ticketN, shiftId, user.id, user.name,
          cust ? cust.cid : null, cust ? cust.name : null,
          subtotal, taxAmt, 0, total,
          method, received, change,
          null, saleTs
        );

        for (const item of items) {
          itemStmt.run(saleId, item.pid, item.name, item.qty, item.price, item.lineTotal, item.cost);
          saleKdxStmt.run(
            'kdx_' + uid(), item.pid, item.name, 'out', item.qty,
            `Venta ticket ${ticketN}`, saleTs
          );
        }

        if (method === 'efectivo') totalEfectivo += total;
        else                       totalTarjeta  += total;
      }

      // ── UPDATE SHIFT with real totals ─────────────────────────
      const finalCash = parseFloat((initCash + totalEfectivo).toFixed(2));
      db.prepare(`
        UPDATE shifts SET
          final_cash_physical = ?,
          total_sales_efectivo = ?,
          total_sales_tarjeta = ?,
          cash_difference = ?
        WHERE id = ?
      `).run(
        finalCash,
        parseFloat(totalEfectivo.toFixed(2)),
        parseFloat(totalTarjeta.toFixed(2)),
        0,
        shiftId
      );
    }
  });

  transaction();
  console.log(`[seed] Demo data sembrada para arquetipo: ${archetypeId}`);
  return { success: true };
}

function closeDatabase() {
  if (db) { db.close(); db = null; }
}

function getDatabase() {
  if (!db) initDatabase();
  return db;
}

module.exports = { initDatabase, closeDatabase, getDatabase, getDatabasePath, seedDemoData, normalizeProductImage };
