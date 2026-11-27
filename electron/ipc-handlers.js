const { ipcMain } = require('electron');
const { getDatabase, getDatabasePath, seedDemoData, normalizeProductImage } = require('./database');

function setupIpcHandlers() {
  // Obtener la ruta de la base de datos
  ipcMain.handle('db:get-path', () => {
    return getDatabasePath();
  });

  // ==================== SEED DEMO DATA ====================
  ipcMain.handle('db:seed-demo-data', (event, { archetypeId, config }) => {
    return seedDemoData(archetypeId, config);
  });

  // ==================== BUSINESS CONFIG ====================
  ipcMain.handle('db:get-business-config', () => {
    const db = getDatabase();
    const config = db.prepare('SELECT * FROM business_config WHERE id = 1').get();
    if (!config) return null;
    return {
      name: config.name,
      currency: config.currency,
      taxRate: config.tax_rate,
      taxIncluded: config.tax_included === 1,
      isConfigured: config.is_configured === 1,
      activeLanguage: config.active_language,
      address: config.address || '',
      phone: config.phone || '',
      taxId: config.tax_id || '',
      receiptMessage: config.receipt_message || ''
    };
  });

  ipcMain.handle('db:save-business-config', (event, config) => {
    const db = getDatabase();
    const stmt = db.prepare(`
      INSERT OR REPLACE INTO business_config (id, name, currency, tax_rate, tax_included, is_configured, active_language, address, phone, tax_id, receipt_message)
      VALUES (1, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    stmt.run(
      config.name,
      config.currency,
      config.taxRate,
      config.taxIncluded ? 1 : 0,
      config.isConfigured ? 1 : 0,
      config.activeLanguage || 'es',
      config.address || '',
      config.phone || '',
      config.taxId || '',
      config.receiptMessage || ''
    );
    return { success: true };
  });

  // ==================== USERS ====================
  ipcMain.handle('db:get-users', () => {
    const db = getDatabase();
    return db.prepare('SELECT * FROM users').all();
  });

  ipcMain.handle('db:add-user', (event, user) => {
    const db = getDatabase();
    db.prepare(`INSERT INTO users (id, name, email, password, role) VALUES (?, ?, ?, ?, ?)`).run(
      user.id, user.name, user.email, user.password, user.role
    );
    return { success: true };
  });

  ipcMain.handle('db:update-user', (event, user) => {
    const db = getDatabase();
    db.prepare(`UPDATE users SET name = ?, email = ?, password = ?, role = ? WHERE id = ?`).run(
      user.name, user.email, user.password, user.role, user.id
    );
    return { success: true };
  });

  ipcMain.handle('db:delete-user', (event, id) => {
    const db = getDatabase();
    db.prepare('DELETE FROM users WHERE id = ?').run(id);
    return { success: true };
  });

  // ==================== CATEGORIES ====================
  ipcMain.handle('db:get-categories', () => {
    const db = getDatabase();
    const rows = db.prepare('SELECT name FROM categories ORDER BY name').all();
    return rows.map(r => r.name);
  });

  ipcMain.handle('db:add-category', (event, name) => {
    const db = getDatabase();
    try {
      db.prepare('INSERT INTO categories (name) VALUES (?)').run(name);
      return { success: true };
    } catch (error) {
      return { success: false, error: error.message };
    }
  });

  ipcMain.handle('db:update-category', (event, { oldName, newName }) => {
    const db = getDatabase();
    db.transaction(() => {
      db.prepare('UPDATE categories SET name = ? WHERE name = ?').run(newName, oldName);
      db.prepare('UPDATE products SET category = ? WHERE category = ?').run(newName, oldName);
    })();
    return { success: true };
  });

  ipcMain.handle('db:delete-category', (event, name) => {
    const db = getDatabase();
    db.transaction(() => {
      db.prepare('DELETE FROM categories WHERE name = ?').run(name);
      db.prepare("UPDATE products SET category = 'General' WHERE category = ?").run(name);
    })();
    return { success: true };
  });

  // ==================== PRODUCTS ====================
  ipcMain.handle('db:get-products', () => {
    const db = getDatabase();
    return db.prepare('SELECT * FROM products').all().map(row => ({
      id: row.id,
      name: row.name,
      description: row.description,
      barcode: row.barcode,
      category: row.category,
      salePrice: row.sale_price,
      costPrice: row.cost_price,
      stock: row.stock,
      minStock: row.min_stock,
      image: normalizeProductImage(row.image)
    }));
  });

  ipcMain.handle('db:add-product', (event, product) => {
    const db = getDatabase();
    db.prepare(`
      INSERT INTO products (id, name, description, barcode, category, sale_price, cost_price, stock, min_stock, image)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      product.id, product.name, product.description || '',
      product.barcode || null, product.category,
      product.salePrice, product.costPrice,
      product.stock, product.minStock, product.image || null
    );
    return { success: true };
  });

  ipcMain.handle('db:update-product', (event, product) => {
    const db = getDatabase();
    db.prepare(`
      UPDATE products SET name=?, description=?, barcode=?, category=?,
        sale_price=?, cost_price=?, stock=?, min_stock=?, image=?
      WHERE id=?
    `).run(
      product.name, product.description || '',
      product.barcode || null, product.category,
      product.salePrice, product.costPrice,
      product.stock, product.minStock, product.image || null,
      product.id
    );
    return { success: true };
  });

  ipcMain.handle('db:delete-product', (event, id) => {
    const db = getDatabase();
    db.transaction(() => {
      db.prepare('DELETE FROM products WHERE id = ?').run(id);
      db.prepare('DELETE FROM kardex_movements WHERE product_id = ?').run(id);
    })();
    return { success: true };
  });

  // ==================== KARDEX ====================
  ipcMain.handle('db:get-kardex-movements', () => {
    const db = getDatabase();
    return db.prepare('SELECT * FROM kardex_movements ORDER BY timestamp DESC').all().map(row => ({
      id: row.id,
      productId: row.product_id,
      productName: row.product_name,
      type: row.type,
      quantity: row.quantity,
      reason: row.reason,
      timestamp: row.timestamp
    }));
  });

  ipcMain.handle('db:add-kardex-movement', (event, movement) => {
    const db = getDatabase();
    db.prepare(`
      INSERT INTO kardex_movements (id, product_id, product_name, type, quantity, reason, timestamp)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `).run(movement.id, movement.productId, movement.productName, movement.type, movement.quantity, movement.reason, movement.timestamp);
    return { success: true };
  });

  // ==================== CUSTOMERS ====================
  ipcMain.handle('db:get-customers', () => {
    const db = getDatabase();
    return db.prepare('SELECT * FROM customers ORDER BY created_at DESC').all().map(row => ({
      id: row.id,
      name: row.name,
      taxId: row.tax_id,
      email: row.email,
      phone: row.phone,
      createdAt: row.created_at
    }));
  });

  ipcMain.handle('db:add-customer', (event, customer) => {
    const db = getDatabase();
    db.prepare(`INSERT INTO customers (id, name, tax_id, email, phone, created_at) VALUES (?, ?, ?, ?, ?, ?)`)
      .run(customer.id, customer.name, customer.taxId || null, customer.email || null, customer.phone || null, customer.createdAt);
    return { success: true };
  });

  ipcMain.handle('db:update-customer', (event, customer) => {
    const db = getDatabase();
    db.prepare(`UPDATE customers SET name=?, tax_id=?, email=?, phone=? WHERE id=?`)
      .run(customer.name, customer.taxId || null, customer.email || null, customer.phone || null, customer.id);
    return { success: true };
  });

  ipcMain.handle('db:delete-customer', (event, id) => {
    const db = getDatabase();
    db.prepare('DELETE FROM customers WHERE id = ?').run(id);
    return { success: true };
  });

  // ==================== COUPONS ====================
  ipcMain.handle('db:get-coupons', () => {
    const db = getDatabase();
    return db.prepare('SELECT * FROM coupons').all().map(row => ({
      id: row.id,
      code: row.code,
      type: row.type,
      value: row.value,
      startDate: row.start_date,
      endDate: row.end_date,
      isActive: row.is_active === 1,
      minPurchase: row.min_purchase
    }));
  });

  ipcMain.handle('db:add-coupon', (event, coupon) => {
    const db = getDatabase();
    db.prepare(`INSERT INTO coupons (id, code, type, value, start_date, end_date, is_active, min_purchase) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`)
      .run(coupon.id, coupon.code, coupon.type, coupon.value, coupon.startDate, coupon.endDate, coupon.isActive ? 1 : 0, coupon.minPurchase || null);
    return { success: true };
  });

  ipcMain.handle('db:update-coupon', (event, coupon) => {
    const db = getDatabase();
    db.prepare(`UPDATE coupons SET code=?, type=?, value=?, start_date=?, end_date=?, is_active=?, min_purchase=? WHERE id=?`)
      .run(coupon.code, coupon.type, coupon.value, coupon.startDate, coupon.endDate, coupon.isActive ? 1 : 0, coupon.minPurchase || null, coupon.id);
    return { success: true };
  });

  ipcMain.handle('db:delete-coupon', (event, id) => {
    const db = getDatabase();
    db.prepare('DELETE FROM coupons WHERE id = ?').run(id);
    return { success: true };
  });

  // ==================== SHIFTS ====================
  ipcMain.handle('db:get-shifts', () => {
    const db = getDatabase();
    return db.prepare('SELECT * FROM shifts ORDER BY opened_at DESC').all().map(row => ({
      id: row.id,
      openedBy: row.opened_by,
      openedByName: row.opened_by_name,
      openedAt: row.opened_at,
      closedAt: row.closed_at,
      initialCash: row.initial_cash,
      finalCashPhysical: row.final_cash_physical,
      totalSalesEfectivo: row.total_sales_efectivo,
      totalSalesTarjeta: row.total_sales_tarjeta,
      totalSalesTransferencia: row.total_sales_transferencia,
      cashInTotal: row.cash_in_total,
      cashOutTotal: row.cash_out_total,
      cashDifference: row.cash_difference,
      isActive: row.is_active === 1
    }));
  });

  ipcMain.handle('db:add-shift', (event, shift) => {
    const db = getDatabase();
    db.prepare(`
      INSERT INTO shifts (id, opened_by, opened_by_name, opened_at, closed_at, initial_cash,
        final_cash_physical, total_sales_efectivo, total_sales_tarjeta, total_sales_transferencia,
        cash_in_total, cash_out_total, cash_difference, is_active)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      shift.id, shift.openedBy, shift.openedByName, shift.openedAt, shift.closedAt || null,
      shift.initialCash, shift.finalCashPhysical || null,
      shift.totalSalesEfectivo || 0, shift.totalSalesTarjeta || 0, shift.totalSalesTransferencia || 0,
      shift.cashInTotal || 0, shift.cashOutTotal || 0, shift.cashDifference || null,
      shift.isActive ? 1 : 0
    );
    return { success: true };
  });

  ipcMain.handle('db:update-shift', (event, shift) => {
    const db = getDatabase();
    db.prepare(`
      UPDATE shifts SET closed_at=?, final_cash_physical=?, total_sales_efectivo=?,
        total_sales_tarjeta=?, total_sales_transferencia=?,
        cash_in_total=?, cash_out_total=?, cash_difference=?, is_active=?
      WHERE id=?
    `).run(
      shift.closedAt || null, shift.finalCashPhysical || null,
      shift.totalSalesEfectivo || 0, shift.totalSalesTarjeta || 0, shift.totalSalesTransferencia || 0,
      shift.cashInTotal || 0, shift.cashOutTotal || 0, shift.cashDifference || null,
      shift.isActive ? 1 : 0,
      shift.id
    );
    return { success: true };
  });

  // ==================== SALES ====================
  ipcMain.handle('db:get-sales', () => {
    const db = getDatabase();
    const sales = db.prepare('SELECT * FROM sales ORDER BY timestamp DESC').all();
    return sales.map(sale => {
      const items = db.prepare('SELECT * FROM sale_items WHERE sale_id = ?').all(sale.id);
      return {
        id: sale.id,
        ticketNumber: sale.ticket_number || sale.id.substr(0, 8).toUpperCase(),
        shiftId: sale.shift_id,
        userId: sale.user_id,
        userName: sale.user_name,
        customerId: sale.customer_id,
        customerName: sale.customer_name,
        subtotal: sale.subtotal,
        tax: sale.tax,
        discount: sale.discount,
        total: sale.total,
        paymentMethod: sale.payment_method,
        amountReceived: sale.amount_received,
        changeAmount: sale.change_amount,
        couponCode: sale.coupon_code,
        timestamp: sale.timestamp,
        createdAt: sale.timestamp,
        items: items.map(item => ({
          productId: item.product_id,
          productName: item.product_name,
          quantity: item.quantity,
          unitPrice: item.unit_price,
          lineTotal: item.line_total,
          unitCost: item.unit_cost
        }))
      };
    });
  });

  ipcMain.handle('db:add-sale', (event, sale) => {
    const db = getDatabase();
    db.transaction(() => {
      db.prepare(`
        INSERT INTO sales (id, ticket_number, shift_id, user_id, user_name, customer_id, customer_name,
          subtotal, tax, discount, total, payment_method, amount_received, change_amount, coupon_code, timestamp)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `).run(
        sale.id, sale.ticketNumber || null, sale.shiftId, sale.userId, sale.userName,
        sale.customerId || null, sale.customerName || null,
        sale.subtotal, sale.tax, sale.discount || 0, sale.total,
        sale.paymentMethod, sale.amountReceived, sale.changeAmount || 0,
        sale.couponCode || null, sale.timestamp
      );
      const itemStmt = db.prepare(`
        INSERT INTO sale_items (sale_id, product_id, product_name, quantity, unit_price, line_total, unit_cost)
        VALUES (?, ?, ?, ?, ?, ?, ?)
      `);
      for (const item of (sale.items || [])) {
        itemStmt.run(sale.id, item.productId, item.productName, item.quantity, item.unitPrice, item.lineTotal, item.unitCost);
      }
    })();
    return { success: true };
  });

  // ==================== CASH TRANSACTIONS ====================
  ipcMain.handle('db:get-cash-transactions', () => {
    const db = getDatabase();
    return db.prepare('SELECT * FROM cash_transactions ORDER BY timestamp DESC').all().map(row => ({
      id: row.id,
      shiftId: row.shift_id,
      type: row.type,
      amount: row.amount,
      reason: row.reason,
      timestamp: row.timestamp
    }));
  });

  ipcMain.handle('db:add-cash-transaction', (event, transaction) => {
    const db = getDatabase();
    db.prepare(`INSERT INTO cash_transactions (id, shift_id, type, amount, reason, timestamp) VALUES (?, ?, ?, ?, ?, ?)`)
      .run(transaction.id, transaction.shiftId, transaction.type, transaction.amount, transaction.reason, transaction.timestamp);
    return { success: true };
  });

  // ==================== PAUSED SALES ====================
  ipcMain.handle('db:get-paused-sales', () => {
    const db = getDatabase();
    return db.prepare('SELECT * FROM paused_sales ORDER BY paused_at DESC').all().map(row => ({
      id: row.id,
      shiftId: row.shift_id,
      userId: row.user_id,
      userName: row.user_name,
      customerId: row.customer_id,
      customerName: row.customer_name,
      items: JSON.parse(row.items),
      subtotal: row.subtotal,
      notes: row.notes,
      pausedAt: row.paused_at
    }));
  });

  ipcMain.handle('db:add-paused-sale', (event, pausedSale) => {
    const db = getDatabase();
    db.prepare(`
      INSERT INTO paused_sales (id, shift_id, user_id, user_name, customer_id, customer_name, items, subtotal, notes, paused_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      pausedSale.id, pausedSale.shiftId, pausedSale.userId, pausedSale.userName,
      pausedSale.customerId || null, pausedSale.customerName || null,
      JSON.stringify(pausedSale.items), pausedSale.subtotal, pausedSale.notes || null, pausedSale.pausedAt
    );
    return { success: true };
  });

  ipcMain.handle('db:delete-paused-sale', (event, id) => {
    const db = getDatabase();
    db.prepare('DELETE FROM paused_sales WHERE id = ?').run(id);
    return { success: true };
  });

  // ==================== RESET DATABASE ====================
  ipcMain.handle('db:reset-all', () => {
    const db = getDatabase();
    const tables = [
      'paused_sales', 'cash_transactions', 'sale_items', 'sales',
      'shifts', 'coupons', 'customers', 'kardex_movements',
      'products', 'categories', 'users', 'business_config'
    ];
    db.transaction(() => {
      for (const table of tables) {
        db.prepare(`DELETE FROM ${table}`).run();
      }
    })();
    return { success: true };
  });
}

module.exports = { setupIpcHandlers };
