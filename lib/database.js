import * as SQLite from 'expo-sqlite';

const db = SQLite.openDatabaseSync('receipts.db');

function toIsoDate(dateValue = new Date()) {
  const d = typeof dateValue === 'string' ? new Date(dateValue) : dateValue;
  return d.toISOString().slice(0, 10);
}

export async function initDatabase() {
  await db.execAsync(`
    PRAGMA foreign_keys = ON;

    CREATE TABLE IF NOT EXISTS receipts (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      date TEXT NOT NULL,
      total REAL NOT NULL,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS items (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      receipt_id INTEGER NOT NULL,
      name TEXT NOT NULL,
      price REAL NOT NULL,
      FOREIGN KEY (receipt_id) REFERENCES receipts (id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS app_settings (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL
    );
  `);
}

export async function saveReceipt({ date, total, items }) {
  await db.execAsync('BEGIN TRANSACTION');

  try {
    const receiptDate = toIsoDate(date);
    const createdAt = new Date().toISOString();
    const receiptResult = await db.runAsync(
      'INSERT INTO receipts (date, total, created_at) VALUES (?, ?, ?)',
      receiptDate,
      total,
      createdAt
    );
    const receiptId = receiptResult.lastInsertRowId;

    for (const item of items) {
      await db.runAsync(
        'INSERT INTO items (receipt_id, name, price) VALUES (?, ?, ?)',
        receiptId,
        item.name,
        item.price
      );
    }

    await db.execAsync('COMMIT');
    return receiptId;
  } catch (error) {
    await db.execAsync('ROLLBACK');
    throw error;
  }
}

export async function updateReceipt({ id, date, total, items }) {
  await db.execAsync('BEGIN TRANSACTION');

  try {
    const receiptDate = toIsoDate(date);
    await db.runAsync(
      'UPDATE receipts SET date = ?, total = ? WHERE id = ?',
      receiptDate,
      total,
      id
    );

    await db.runAsync('DELETE FROM items WHERE receipt_id = ?', id);

    for (const item of items) {
      await db.runAsync(
        'INSERT INTO items (receipt_id, name, price) VALUES (?, ?, ?)',
        id,
        item.name,
        item.price
      );
    }

    await db.execAsync('COMMIT');
  } catch (error) {
    await db.execAsync('ROLLBACK');
    throw error;
  }
}

export async function getMonthSummary(referenceDate = new Date()) {
  const start = new Date(referenceDate.getFullYear(), referenceDate.getMonth(), 1);
  const next = new Date(referenceDate.getFullYear(), referenceDate.getMonth() + 1, 1);

  const row = await db.getFirstAsync(
    `
      SELECT 
        COALESCE(SUM(total), 0) AS totalSpent,
        COUNT(*) AS receiptsScanned
      FROM receipts
      WHERE date >= ? AND date < ?
    `,
    toIsoDate(start),
    toIsoDate(next)
  );

  return {
    totalSpent: Number(row?.totalSpent ?? 0),
    receiptsScanned: Number(row?.receiptsScanned ?? 0),
  };
}

export async function getReceipts() {
  const rows = await db.getAllAsync(
    `
      SELECT id, date, total, created_at
      FROM receipts
      ORDER BY date DESC, id DESC
    `
  );

  return rows ?? [];
}

export async function getReceiptById(id) {
  const receipt = await db.getFirstAsync('SELECT id, date, total, created_at FROM receipts WHERE id = ?', id);
  if (!receipt) {
    return null;
  }

  const items = await db.getAllAsync(
    `
      SELECT id, name, price
      FROM items
      WHERE receipt_id = ?
      ORDER BY id ASC
    `,
    id
  );

  return {
    ...receipt,
    items: items ?? [],
  };
}

export async function setOpenAiApiKey(apiKey) {
  const value = typeof apiKey === 'string' ? apiKey.trim() : '';
  await db.runAsync(
    `
      INSERT INTO app_settings (key, value)
      VALUES ('openai_api_key', ?)
      ON CONFLICT(key) DO UPDATE SET value = excluded.value
    `,
    value
  );
}

export async function getOpenAiApiKey() {
  const row = await db.getFirstAsync('SELECT value FROM app_settings WHERE key = ?', 'openai_api_key');
  return typeof row?.value === 'string' ? row.value : '';
}
