import express from 'express';
import cors from 'cors';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { db, hashPin } from './db.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();
const PORT = process.env.PORT || 4000;

app.use(cors());
app.use(express.json({ limit: '5mb' }));

function getSetting(key, fallback = '') {
  const row = db.prepare('SELECT value FROM settings WHERE key = ?').get(key);
  return row ? row.value : fallback;
}

function setSetting(key, value) {
  db.prepare(
    'INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value'
  ).run(key, String(value));
}

function getBillingInfo() {
  return {
    locked: getSetting('billing_locked', '1') === '1',
    amount: Number(getSetting('billing_amount', '700000')) || 700000,
    message: getSetting(
      'billing_message',
      'Aplikasi belum dapat digunakan karena pembayaran belum dilunasi. Segera hubungi Admin untuk aktivasi.'
    ),
    contact: getSetting('billing_contact', '')
  };
}

function extractToken(req) {
  const auth = req.headers.authorization || '';
  if (auth.startsWith('Bearer ')) return auth.slice(7).trim();
  return '';
}

function requireAuth(req, res, next) {
  const token = extractToken(req);
  if (!token) {
    return res.status(401).json({ error: 'Akses ditolak. Silakan masukkan PIN.' });
  }
  const session = db.prepare('SELECT token, role FROM sessions WHERE token = ?').get(token);
  if (!session) {
    return res.status(401).json({ error: 'Sesi berakhir. Silakan masukkan PIN kembali.' });
  }
  req.authToken = token;
  req.authRole = session.role || 'kasir';
  next();
}

function requireSuperAdmin(req, res, next) {
  if (req.authRole !== 'super_admin') {
    return res.status(403).json({ error: 'Khusus Super Admin.' });
  }
  next();
}

function requireActiveBilling(req, res, next) {
  if (req.authRole === 'super_admin') return next();
  const billing = getBillingInfo();
  if (billing.locked) {
    return res.status(402).json({
      error: 'Pembayaran aplikasi belum dilunasi. Segera hubungi Admin.',
      billing
    });
  }
  next();
}

// Health check
app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', app: 'Kasir Haji Aah Putra API' });
});

// POST login PIN (Kasir 123456 atau Super Admin 271998)
app.post('/api/auth/login', (req, res) => {
  const pin = String(req.body?.pin || '').trim();
  if (!/^\d{4,6}$/.test(pin)) {
    return res.status(400).json({ error: 'PIN harus 4–6 digit angka.' });
  }

  const hashed = hashPin(pin);
  const superHash = getSetting('super_admin_pin_hash');
  const kasirHash = getSetting('pin_hash');

  let role = null;
  if (superHash && hashed === superHash) {
    role = 'super_admin';
  } else if (kasirHash && hashed === kasirHash) {
    role = 'kasir';
  }

  if (!role) {
    return res.status(401).json({ error: 'PIN salah!' });
  }

  const token = crypto.randomBytes(32).toString('hex');
  db.prepare('INSERT INTO sessions (token, role) VALUES (?, ?)').run(token, role);
  res.json({ token, role, billing: getBillingInfo() });
});

// GET cek sesi aktif
app.get('/api/auth/me', requireAuth, (req, res) => {
  res.json({ authenticated: true, role: req.authRole, billing: getBillingInfo() });
});

// POST logout / kunci layar
app.post('/api/auth/logout', requireAuth, (req, res) => {
  db.prepare('DELETE FROM sessions WHERE token = ?').run(req.authToken);
  res.json({ logged_out: true });
});

// POST ganti PIN (Kasir ganti PIN kasir; Super Admin bisa ganti PIN kasir)
app.post('/api/auth/change-pin', requireAuth, (req, res) => {
  const oldPin = String(req.body?.old_pin || '').trim();
  const newPin = String(req.body?.new_pin || '').trim();
  if (!/^\d{6}$/.test(newPin)) {
    return res.status(400).json({ error: 'PIN baru harus tepat 6 digit angka.' });
  }
  const key = req.authRole === 'super_admin' ? 'super_admin_pin_hash' : 'pin_hash';
  const currentHash = getSetting(key);
  if (!currentHash || hashPin(oldPin) !== currentHash) {
    return res.status(401).json({ error: 'PIN lama salah!' });
  }
  setSetting(key, hashPin(newPin));
  res.json({ updated: true });
});

// GET & PUT Settings (KHUSUS SUPER ADMIN)
app.get('/api/settings', requireAuth, requireSuperAdmin, (_req, res) => {
  res.json({ billing: getBillingInfo() });
});

app.put('/api/settings', requireAuth, requireSuperAdmin, (req, res) => {
  const { locked, amount, message, contact, new_kasir_pin } = req.body || {};

  if (typeof locked === 'boolean') {
    setSetting('billing_locked', locked ? '1' : '0');
  }
  if (amount !== undefined) {
    const num = Math.max(0, Number(amount) || 0);
    setSetting('billing_amount', String(num));
  }
  if (typeof message === 'string') {
    setSetting('billing_message', message.trim());
  }
  if (typeof contact === 'string') {
    setSetting('billing_contact', contact.trim());
  }
  if (new_kasir_pin && String(new_kasir_pin).trim()) {
    const kp = String(new_kasir_pin).trim();
    if (!/^\d{6}$/.test(kp)) {
      return res.status(400).json({ error: 'PIN Kasir baru harus 6 digit angka.' });
    }
    setSetting('pin_hash', hashPin(kp));
  }

  res.json({ updated: true, billing: getBillingInfo() });
});

// Kunci semua endpoint data (wajib login + billing aktif untuk non-super-admin)
app.use('/api/products', requireAuth, requireActiveBilling);
app.use('/api/transactions', requireAuth, requireActiveBilling);
app.use('/api/dashboard', requireAuth, requireActiveBilling);
app.use('/api/next-order-no', requireAuth, requireActiveBilling);

// GET semua menu (urut A-Z)
app.get('/api/products', (_req, res) => {
  const rows = db
    .prepare('SELECT id, name, category, img, created_at FROM products ORDER BY name COLLATE NOCASE ASC')
    .all();
  res.json(rows);
});

// POST tambah menu baru
app.post('/api/products', (req, res) => {
  const { name, category, img = '' } = req.body || {};
  if (!name || !String(name).trim()) {
    return res.status(400).json({ error: 'Nama menu wajib diisi.' });
  }
  const validCategories = ['lauk', 'kuah', 'minuman', 'tambahan'];
  const cat = validCategories.includes(category) ? category : 'lauk';

  const result = db
    .prepare('INSERT INTO products (name, category, img) VALUES (?, ?, ?)')
    .run(String(name).trim(), cat, String(img || ''));

  const created = db
    .prepare('SELECT id, name, category, img, created_at FROM products WHERE id = ?')
    .get(result.lastInsertRowid);
  res.status(201).json(created);
});

// PUT edit menu (nama, kategori, gambar)
app.put('/api/products/:id', (req, res) => {
  const id = Number(req.params.id);
  const { name, category, img } = req.body || {};
  if (!name || !String(name).trim()) {
    return res.status(400).json({ error: 'Nama menu wajib diisi.' });
  }
  const existing = db.prepare('SELECT id, img FROM products WHERE id = ?').get(id);
  if (!existing) {
    return res.status(404).json({ error: 'Menu tidak ditemukan.' });
  }
  const validCategories = ['lauk', 'kuah', 'minuman', 'tambahan'];
  const cat = validCategories.includes(category) ? category : 'lauk';
  const nextImg = img === undefined ? existing.img : String(img || '');

  db.prepare('UPDATE products SET name = ?, category = ?, img = ? WHERE id = ?').run(
    String(name).trim(),
    cat,
    nextImg,
    id
  );

  const updated = db
    .prepare('SELECT id, name, category, img, created_at FROM products WHERE id = ?')
    .get(id);
  res.json(updated);
});

// DELETE hapus menu
app.delete('/api/products/:id', (req, res) => {
  const id = Number(req.params.id);
  const result = db.prepare('DELETE FROM products WHERE id = ?').run(id);
  if (result.changes === 0) {
    return res.status(404).json({ error: 'Menu tidak ditemukan.' });
  }
  res.json({ deleted: true, id });
});

// GET nomor antrean berikutnya (O(1) pakai MAX(id))
app.get('/api/next-order-no', (_req, res) => {
  const row = db.prepare('SELECT COALESCE(MAX(id), 0) as last_id FROM transactions').get();
  const nextNum = (row?.last_id || 0) + 1;
  res.json({ order_no: '#' + String(nextNum).padStart(3, '0') });
});

// Helper filter rentang tanggal (memakai index created_at)
function getDateFilterStart(range, customDate) {
  if (customDate && /^\d{4}-\d{2}-\d{2}$/.test(customDate)) {
    return {
      where: 'created_at >= ? AND created_at <= ?',
      params: [`${customDate} 00:00:00`, `${customDate} 23:59:59`]
    };
  }
  if (range === 'today') {
    return { where: "created_at >= date('now', 'localtime') || ' 00:00:00'", params: [] };
  }
  if (range === '7d') {
    return { where: "created_at >= date('now', 'localtime', '-6 days') || ' 00:00:00'", params: [] };
  }
  if (range === '30d') {
    return { where: "created_at >= date('now', 'localtime', '-29 days') || ' 00:00:00'", params: [] };
  }
  return { where: '1=1', params: [] };
}

// GET riwayat transaksi dengan filter tanggal & tipe order
app.get('/api/transactions', (req, res) => {
  const { range = 'today', date = '', order_type = 'all', q = '' } = req.query;
  const df = getDateFilterStart(range, date);

  const conditions = [df.where];
  const params = [...df.params];

  if (order_type && order_type !== 'all') {
    conditions.push('order_type = ?');
    params.push(order_type);
  }

  const whereSql = conditions.join(' AND ');
  const txRows = db
    .prepare(`SELECT * FROM transactions WHERE ${whereSql} ORDER BY id DESC LIMIT 200`)
    .all(...params);

  const itemStmt = db.prepare(
    'SELECT product_id, product_name, price, qty, subtotal FROM transaction_items WHERE transaction_id = ?'
  );

  let transactions = txRows.map((tx) => ({
    ...tx,
    items: itemStmt.all(tx.id)
  }));

  if (q && String(q).trim()) {
    const kw = String(q).trim().toLowerCase();
    transactions = transactions.filter(
      (tx) =>
        tx.order_no.toLowerCase().includes(kw) ||
        tx.items.some((it) => it.product_name.toLowerCase().includes(kw))
    );
  }

  const summary = db
    .prepare(
      `SELECT COUNT(*) as total_orders,
              COALESCE(SUM(total_qty), 0) as total_qty,
              COALESCE(SUM(total_amount), 0) as total_revenue
       FROM transactions
       WHERE ${whereSql}`
    )
    .get(...params);

  res.json({ summary, transactions });
});

// DELETE hapus transaksi (opsional untuk pembatalan / data tes)
app.delete('/api/transactions/:id', (req, res) => {
  const id = Number(req.params.id);
  const result = db.prepare('DELETE FROM transactions WHERE id = ?').run(id);
  if (result.changes === 0) {
    return res.status(404).json({ error: 'Transaksi tidak ditemukan.' });
  }
  res.json({ deleted: true, id });
});

// GET rekap / dashboard analytics
app.get('/api/dashboard', (req, res) => {
  const { range = 'today', date = '' } = req.query;
  const df = getDateFilterStart(range, date);

  const kpi = db
    .prepare(
      `SELECT COUNT(*) as total_orders,
              COALESCE(SUM(total_qty), 0) as total_qty,
              COALESCE(SUM(total_amount), 0) as total_revenue,
              COALESCE(ROUND(AVG(total_amount)), 0) as avg_order
       FROM transactions
       WHERE ${df.where}`
    )
    .get(...df.params);

  const byOrderType = db
    .prepare(
      `SELECT order_type,
              COUNT(*) as orders,
              COALESCE(SUM(total_amount), 0) as revenue
       FROM transactions
       WHERE ${df.where}
       GROUP BY order_type`
    )
    .all(...df.params);

  const byPaymentMethod = db
    .prepare(
      `SELECT COALESCE(payment_method, 'Tunai') as payment_method,
              COUNT(*) as orders,
              COALESCE(SUM(total_amount), 0) as revenue
       FROM transactions
       WHERE ${df.where}
       GROUP BY COALESCE(payment_method, 'Tunai')`
    )
    .all(...df.params);

  const topMenus = db
    .prepare(
      `SELECT ti.product_name,
              SUM(ti.qty) as qty_sold,
              SUM(ti.subtotal) as revenue
       FROM transaction_items ti
       JOIN transactions t ON t.id = ti.transaction_id
       WHERE ${df.where.replaceAll('created_at', 't.created_at')}
       GROUP BY ti.product_name
       ORDER BY qty_sold DESC, revenue DESC
       LIMIT 10`
    )
    .all(...df.params);

  // Rekap omzet harian 7 hari terakhir (selalu tampil sebagai grafik tren)
  const dailyTrend = db
    .prepare(
      `SELECT substr(created_at, 1, 10) as day,
              COUNT(*) as orders,
              COALESCE(SUM(total_amount), 0) as revenue
       FROM transactions
       WHERE created_at >= date('now', 'localtime', '-6 days') || ' 00:00:00'
       GROUP BY substr(created_at, 1, 10)
       ORDER BY day ASC`
    )
    .all();

  res.json({ kpi, byOrderType, byPaymentMethod, topMenus, dailyTrend });
});

// POST simpan transaksi
app.post('/api/transactions', (req, res) => {
  const {
    order_type = 'Makan di Tempat',
    payment_method = 'Tunai',
    cash_paid = 0,
    items = []
  } = req.body || {};

  if (!Array.isArray(items) || items.length === 0) {
    return res.status(400).json({ error: 'Keranjang kosong.' });
  }

  const validMethods = ['Tunai', 'QRIS'];
  const payMethod = validMethods.includes(payment_method) ? payment_method : 'Tunai';

  const totalQty = items.reduce((sum, it) => sum + Number(it.qty || 0), 0);
  const totalAmount = items.reduce((sum, it) => sum + Number(it.price || 0) * Number(it.qty || 0), 0);
  const cashPaidNum = payMethod === 'QRIS' ? totalAmount : Number(cash_paid || 0);

  if (cashPaidNum < totalAmount) {
    return res.status(400).json({ error: 'Uang diterima kurang dari total tagihan.' });
  }

  const changeAmount = cashPaidNum - totalAmount;
  const lastRow = db.prepare('SELECT COALESCE(MAX(id), 0) as last_id FROM transactions').get();
  const nextSeq = (lastRow?.last_id || 0) + 1;
  const orderNo = '#' + String(nextSeq).padStart(3, '0');

  db.exec('BEGIN IMMEDIATE');
  try {
    const txRes = db
      .prepare(
        `INSERT INTO transactions (order_no, order_type, payment_method, total_qty, total_amount, cash_paid, change_amount)
         VALUES (?, ?, ?, ?, ?, ?, ?)`
      )
      .run(orderNo, order_type, payMethod, totalQty, totalAmount, cashPaidNum, changeAmount);

    const txId = txRes.lastInsertRowid;
    const itemInsert = db.prepare(
      `INSERT INTO transaction_items (transaction_id, product_id, product_name, price, qty, subtotal)
       VALUES (?, ?, ?, ?, ?, ?)`
    );

    for (const it of items) {
      const price = Number(it.price || 0);
      const qty = Number(it.qty || 1);
      itemInsert.run(txId, it.id || null, String(it.name || ''), price, qty, price * qty);
    }

    db.exec('COMMIT');

    const nextOrderNo = '#' + String(nextSeq + 1).padStart(3, '0');
    res.status(201).json({
      id: txId,
      order_no: orderNo,
      next_order_no: nextOrderNo,
      payment_method: payMethod,
      total_amount: totalAmount,
      cash_paid: cashPaidNum,
      change_amount: changeAmount
    });
  } catch (err) {
    db.exec('ROLLBACK');
    res.status(500).json({ error: err.message });
  }
});

// Serve hasil build React (dist/) untuk mode produksi (npm start)
const distDir = path.join(__dirname, '..', 'dist');
if (fs.existsSync(distDir)) {
  app.use(express.static(distDir));
  app.get('*', (_req, res) => {
    res.sendFile(path.join(distDir, 'index.html'));
  });
}

app.listen(PORT, () => {
  console.log(`Kasir Haji Aah Putra aktif di http://localhost:${PORT}`);
});
