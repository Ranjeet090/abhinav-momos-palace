import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { DatabaseSync } from 'node:sqlite';
import { getStore } from '@netlify/blobs';
import pg from 'pg';

const { Pool } = pg;
const scriptDir = path.dirname(fileURLToPath(import.meta.url));
const projectDir = path.resolve(scriptDir, '..');
const sourceArgument = process.argv.slice(2).find((argument) => !argument.startsWith('--'));
const sourcePath = path.resolve(sourceArgument || path.join(projectDir, 'data', 'restaurant.sqlite'));
const uploadsDir = path.join(projectDir, 'uploads');
const dryRun = process.argv.includes('--dry-run');
const connectionString = process.env.NETLIFY_DB_URL || process.env.DATABASE_URL;

if (!connectionString) {
  throw new Error(
    'Set NETLIFY_DB_URL to the target Netlify Database connection string before importing.'
  );
}
if (!fs.existsSync(sourcePath)) {
  throw new Error(`SQLite source database not found: ${sourcePath}`);
}

const tableColumns = {
  admins: [
    'id',
    'email',
    'password_hash',
    'is_primary',
    'created_at',
    'updated_at',
  ],
  categories: [
    'id',
    'name',
    'slug',
    'filter_group',
    'description',
    'image_url',
    'is_enabled',
    'sort_order',
    'created_at',
    'updated_at',
  ],
  menu_items: [
    'id',
    'category_id',
    'name',
    'description',
    'price',
    'half_price',
    'full_price',
    'serving_note',
    'combo_includes',
    'image_url',
    'is_vegetarian',
    'is_best_seller',
    'is_available',
    'is_combo',
    'tag_label',
    'offer_label',
    'offer_price',
    'discount_amount',
    'sort_order',
    'created_at',
    'updated_at',
  ],
  restaurant_settings: [
    'id',
    'restaurant_name',
    'tagline',
    'greeting',
    'phone',
    'whatsapp_number',
    'address',
    'google_maps_url',
    'instagram_url',
    'facebook_url',
    'opening_hours',
    'description',
    'logo_url',
    'cover_image_url',
    'updated_at',
  ],
  audit_logs: [
    'id',
    'admin_id',
    'action',
    'entity_type',
    'entity_id',
    'details',
    'created_at',
  ],
  customer_feedback: ['id', 'rating', 'customer_name', 'message', 'created_at'],
};

const jsonValue = (value) => {
  if (value === null || value === undefined) return null;
  try {
    return JSON.stringify(JSON.parse(value));
  } catch {
    return JSON.stringify(value);
  }
};

const imageContentType = (filename) => {
  const extension = path.extname(filename).toLowerCase();
  const types = {
    '.gif': 'image/gif',
    '.jpeg': 'image/jpeg',
    '.jpg': 'image/jpeg',
    '.png': 'image/png',
    '.webp': 'image/webp',
  };
  return types[extension] || null;
};

const uploadEntries = fs.existsSync(uploadsDir)
  ? fs.readdirSync(uploadsDir, { withFileTypes: true })
  : [];
if (uploadEntries.some((entry) => !entry.isFile())) {
  throw new Error('The uploads directory must contain only flat image files for migration.');
}
const uploadFiles = uploadEntries;
for (const file of uploadFiles) {
  if (!imageContentType(file.name)) {
    throw new Error(`Unsupported file in uploads directory: ${file.name}`);
  }
}

const sqlite = new DatabaseSync(sourcePath, { readOnly: true });
sqlite.exec('PRAGMA query_only = ON');
const sourceRows = Object.fromEntries(
  Object.entries(tableColumns).map(([table]) => [
    table,
    sqlite.prepare(`SELECT * FROM "${table}" ORDER BY id`).all(),
  ])
);
sqlite.close();

for (const admin of sourceRows.admins) admin.is_primary = Boolean(admin.is_primary);
for (const category of sourceRows.categories) category.is_enabled = Boolean(category.is_enabled);
for (const item of sourceRows.menu_items) {
  item.combo_includes = jsonValue(item.combo_includes);
  item.is_vegetarian = Boolean(item.is_vegetarian);
  item.is_best_seller = Boolean(item.is_best_seller);
  item.is_available = Boolean(item.is_available);
  item.is_combo = Boolean(item.is_combo);
}
for (const entry of sourceRows.audit_logs) entry.details = jsonValue(entry.details);

const availableUploadNames = new Set(uploadFiles.map((file) => file.name));
const referencedUploadUrls = [
  ...sourceRows.categories.map((row) => row.image_url),
  ...sourceRows.menu_items.map((row) => row.image_url),
  ...sourceRows.restaurant_settings.flatMap((row) => [row.logo_url, row.cover_image_url]),
].filter((url) => typeof url === 'string' && url.startsWith('/uploads/'));
for (const url of referencedUploadUrls) {
  const filename = url.slice('/uploads/'.length);
  if (!/^[a-zA-Z0-9._-]+$/.test(filename) || filename === '.' || filename === '..') {
    throw new Error(`Unsupported uploaded image URL in SQLite data: ${url}`);
  }
  if (!availableUploadNames.has(filename)) {
    throw new Error(`Referenced uploaded image is missing from uploads: ${filename}`);
  }
}

const pool = new Pool({ connectionString, max: 2 });
const client = await pool.connect();
let transactionOpen = false;

try {
  await client.query('BEGIN');
  transactionOpen = true;
  await client.query("SELECT pg_advisory_xact_lock(hashtext('abhinav-sqlite-import'))");

  const targetCounts = {};
  for (const table of Object.keys(tableColumns)) {
    const result = await client.query(`SELECT count(*)::INTEGER AS count FROM "${table}"`);
    targetCounts[table] = result.rows[0].count;
  }
  const populatedTables = Object.entries(targetCounts)
    .filter(([, count]) => count > 0)
    .map(([table]) => table);
  if (populatedTables.length) {
    throw new Error(
      `Import stopped without changing data: target tables are not empty (${populatedTables.join(', ')}).`
    );
  }

  console.log('SQLite source counts:');
  for (const [table, rows] of Object.entries(sourceRows)) {
    console.log(`  ${table}: ${rows.length}`);
  }
  console.log(`  uploaded images: ${uploadFiles.length}`);
  if (dryRun) {
    await client.query('ROLLBACK');
    transactionOpen = false;
    console.log('Dry run complete; no database or blob data was written.');
    process.exitCode = 0;
  } else {
    let store;
    if (uploadFiles.length > 0) {
      const storeOptions = {};
      if (process.env.NETLIFY_SITE_ID) storeOptions.siteID = process.env.NETLIFY_SITE_ID;
      if (process.env.NETLIFY_AUTH_TOKEN) storeOptions.token = process.env.NETLIFY_AUTH_TOKEN;
      store = getStore('restaurant-uploads', storeOptions);
      for (const file of uploadFiles) {
        const contentType = imageContentType(file.name);
        const bytes = fs.readFileSync(path.join(uploadsDir, file.name));
        await store.set(file.name, bytes, { metadata: { contentType } });
      }
    }

    for (const [table, columns] of Object.entries(tableColumns)) {
      const placeholders = columns.map((_, index) => `$${index + 1}`).join(', ');
      const statement = `INSERT INTO "${table}" (${columns.map((column) => `"${column}"`).join(', ')}) VALUES (${placeholders})`;
      for (const row of sourceRows[table]) {
        const values = columns.map((column) => row[column] ?? null);
        await client.query(statement, values);
      }
    }

    for (const table of ['admins', 'categories', 'menu_items', 'audit_logs', 'customer_feedback']) {
      await client.query(
        `SELECT setval(
           pg_get_serial_sequence('"${table}"', 'id'),
           COALESCE(MAX(id), 1),
           count(*) > 0
         ) FROM "${table}"`
      );
    }

    await client.query('COMMIT');
    transactionOpen = false;
    console.log('Import committed. Source SQLite files were left untouched.');
  }
} catch (error) {
  if (transactionOpen) await client.query('ROLLBACK');
  throw error;
} finally {
  client.release();
  await pool.end();
}
