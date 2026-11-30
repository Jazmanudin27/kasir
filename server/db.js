import { DatabaseSync } from 'node:sqlite';
import crypto from 'node:crypto';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const dbPath = path.join(__dirname, 'kasir.db');

export const db = new DatabaseSync(dbPath);

export function hashPin(pin) {
  return crypto.createHash('sha256').update(`haji-aah-putra-pin:${String(pin)}`).digest('hex');
}

db.exec(`
  PRAGMA journal_mode = WAL;
  PRAGMA synchronous = NORMAL;
  PRAGMA busy_timeout = 5000;
  PRAGMA foreign_keys = ON;

  CREATE TABLE IF NOT EXISTS settings (
    key TEXT PRIMARY KEY,
    value TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS sessions (
    token TEXT PRIMARY KEY,
    created_at TEXT DEFAULT (datetime('now', 'localtime'))
  );

  CREATE TABLE IF NOT EXISTS products (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    category TEXT NOT NULL,
    img TEXT DEFAULT '',
    created_at TEXT DEFAULT (datetime('now', 'localtime'))
  );

  CREATE TABLE IF NOT EXISTS transactions (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    order_no TEXT NOT NULL,
    order_type TEXT NOT NULL,
    payment_method TEXT NOT NULL DEFAULT 'Tunai',
    total_qty INTEGER NOT NULL,
    total_amount INTEGER NOT NULL,
    cash_paid INTEGER NOT NULL,
    change_amount INTEGER NOT NULL,
    created_at TEXT DEFAULT (datetime('now', 'localtime'))
  );

  CREATE TABLE IF NOT EXISTS transaction_items (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    transaction_id INTEGER NOT NULL,
    product_id INTEGER,
    product_name TEXT NOT NULL,
    price INTEGER NOT NULL,
    qty INTEGER NOT NULL,
    subtotal INTEGER NOT NULL,
    FOREIGN KEY (transaction_id) REFERENCES transactions(id) ON DELETE CASCADE
  );

  CREATE INDEX IF NOT EXISTS idx_products_category ON products(category);
  CREATE INDEX IF NOT EXISTS idx_transactions_created_at ON transactions(created_at DESC);
  CREATE INDEX IF NOT EXISTS idx_transaction_items_tx_id ON transaction_items(transaction_id);
`);

// Migrasi aman untuk database lama yang belum punya kolom payment_method
const txCols = db.prepare('PRAGMA table_info(transactions)').all();
if (!txCols.some((c) => c.name === 'payment_method')) {
  db.exec("ALTER TABLE transactions ADD COLUMN payment_method TEXT NOT NULL DEFAULT 'Tunai'");
}

const countRow = db.prepare('SELECT COUNT(*) as count FROM products').get();
if (countRow.count === 0) {
  const initialMenus = [
    ['Nasi Putih', 'lauk'],
    ['Ayam Goreng', 'lauk'],
    ['Ayam Bakar', 'lauk'],
    ['Rendang Sapi', 'lauk'],
    ['Ikan Goreng', 'lauk'],
    ['Telur Balado', 'lauk'],
    ['Soto Ayam', 'kuah'],
    ['Sayur Asem', 'kuah'],
    ['Sop Daging', 'kuah'],
    ['Es Teh Manis', 'minuman'],
    ['Es Jeruk', 'minuman'],
    ['Teh Hangat', 'minuman'],
    ['Air Mineral', 'minuman'],
    ['Tahu & Tempe', 'tambahan'],
    ['Perkedel', 'tambahan'],
    ['Kerupuk', 'tambahan']
  ];

  const insert = db.prepare('INSERT INTO products (name, category, img) VALUES (?, ?, ?)');
  for (const [name, category] of initialMenus) {
    insert.run(name, category, '');
  }
}

// Seed PIN default (123456 atau dari env KASIR_PIN) jika belum ada
const pinRow = db.prepare("SELECT value FROM settings WHERE key = 'pin_hash'").get();
if (!pinRow) {
  const defaultPin = process.env.KASIR_PIN || '123456';
  db.prepare("INSERT INTO settings (key, value) VALUES ('pin_hash', ?)").run(hashPin(defaultPin));
}
