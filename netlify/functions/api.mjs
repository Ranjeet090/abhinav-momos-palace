import { createHmac, randomUUID } from 'node:crypto';
import { getStore } from '@netlify/blobs';
import { getDatabase } from '@netlify/database';
import bcrypt from 'bcryptjs';
import connectPgSimple from 'connect-pg-simple';
import express from 'express';
import session from 'express-session';
import multer from 'multer';
import serverless from 'serverless-http';

const pool = getDatabase().pool;
const sessionSecret = process.env.SESSION_SECRET?.trim();
const production = process.env.NODE_ENV === 'production';
const secureCookies = production || process.env.URL?.startsWith('https://') === true;

if (!sessionSecret || (secureCookies && sessionSecret.length < 32)) {
  throw new Error('Set SESSION_SECRET to a random string of at least 32 characters.');
}

const app = express();
const PgSessionStore = connectPgSimple(session);
const sessionStore = new PgSessionStore({
  pool,
  tableName: 'admin_sessions',
  createTableIfMissing: false,
});
const uploadStore = () => getStore('restaurant-uploads');

app.disable('x-powered-by');
app.set('trust proxy', 1);
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));
app.use((req, res, next) => {
  const contentType = req.headers['content-type']?.split(';', 1)[0].trim();
  const rawBody = Buffer.isBuffer(req.body) ? req.body.toString('utf8') : req.body;
  if (typeof rawBody === 'string' && contentType === 'application/json') {
    try {
      req.body = JSON.parse(rawBody);
    } catch {
      return res.status(400).json({ error: 'Invalid JSON request body.' });
    }
  }
  next();
});
app.use(
  session({
    name: 'abhinav_admin',
    store: sessionStore,
    secret: sessionSecret,
    resave: false,
    saveUninitialized: false,
    cookie: {
      httpOnly: true,
      secure: secureCookies,
      sameSite: 'lax',
      maxAge: 1000 * 60 * 60 * 12,
    },
  })
);

const query = (text, values = []) => pool.query(text, values);
const boolValue = (value) => Boolean(value);
const publicCategory = (row) => ({ ...row, is_enabled: Boolean(row.is_enabled) });
const publicItem = (row) => ({
  ...row,
  combo_includes:
    typeof row.combo_includes === 'string'
      ? JSON.parse(row.combo_includes)
      : row.combo_includes,
  is_vegetarian: Boolean(row.is_vegetarian),
  is_best_seller: Boolean(row.is_best_seller),
  is_available: Boolean(row.is_available),
  is_combo: Boolean(row.is_combo),
});

const requireAdmin = (req, res, next) => {
  if (!req.session.adminId) return res.status(401).json({ error: 'Admin login required.' });
  next();
};

const audit = (req, action, entityType, entityId, details) =>
  query(
    `INSERT INTO audit_logs (admin_id, action, entity_type, entity_id, details)
     VALUES ($1, $2, $3, $4, $5)`,
    [
      req.session.adminId || null,
      action,
      entityType,
      entityId ? String(entityId) : null,
      details ? JSON.stringify(details) : null,
    ]
  );

const feedbackIpHash = (ip) =>
  createHmac('sha256', sessionSecret).update(ip).digest('hex');

const isAllowedImage = (buffer) =>
  (buffer.length >= 3 &&
    buffer[0] === 0xff &&
    buffer[1] === 0xd8 &&
    buffer[2] === 0xff) ||
  (buffer.length >= 8 &&
    buffer.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))) ||
  buffer.subarray(0, 6).toString('ascii').match(/^GIF8[79]a$/) !== null ||
  (buffer.length >= 12 &&
    buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
    buffer.subarray(8, 12).toString('ascii') === 'WEBP');

const imageTypeFromBuffer = (buffer) => {
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return { extension: 'jpg', contentType: 'image/jpeg' };
  }
  if (buffer.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))) {
    return { extension: 'png', contentType: 'image/png' };
  }
  const gifHeader = buffer.subarray(0, 6).toString('ascii');
  if (gifHeader === 'GIF87a' || gifHeader === 'GIF89a') {
    return { extension: 'gif', contentType: 'image/gif' };
  }
  if (
    buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
    buffer.subarray(8, 12).toString('ascii') === 'WEBP'
  ) {
    return { extension: 'webp', contentType: 'image/webp' };
  }
  return null;
};

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 4 * 1024 * 1024, files: 1 },
  fileFilter: (_req, file, callback) => {
    const acceptedTypes = new Set(['image/jpeg', 'image/png', 'image/webp', 'image/gif']);
    callback(null, acceptedTypes.has(file.mimetype));
  },
});

const parseId = (value) => {
  const id = Number(value);
  return Number.isInteger(id) && id > 0 ? id : null;
};

app.get('/api/public/menu', async (_req, res) => {
  const [categories, items, settings] = await Promise.all([
    query('SELECT * FROM categories WHERE is_enabled = TRUE ORDER BY sort_order, name'),
    query('SELECT * FROM menu_items ORDER BY sort_order, name'),
    query('SELECT * FROM restaurant_settings WHERE id = 1'),
  ]);
  res.json({
    categories: categories.rows.map(publicCategory),
    items: items.rows.map(publicItem),
    settings: settings.rows[0] || null,
    source: 'netlify',
  });
});

app.post('/api/public/feedback', async (req, res) => {
  const rating = Number(req.body?.rating);
  const customerName = String(req.body?.customer_name || '').trim().slice(0, 80);
  const message = String(req.body?.message || '').trim();
  if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
    return res.status(400).json({ error: 'Choose a rating from 1 to 5 stars.' });
  }
  if (message.length < 5 || message.length > 2000) {
    return res.status(400).json({ error: 'Feedback must be between 5 and 2000 characters.' });
  }

  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const ipHash = feedbackIpHash(req.ip || 'unknown');
    await client.query('SELECT pg_advisory_xact_lock(hashtext($1))', [ipHash]);
    await client.query(
      `DELETE FROM feedback_rate_limits
       WHERE submitted_at < now() - INTERVAL '1 minute'`
    );
    const countResult = await client.query(
      `SELECT count(*)::INTEGER AS count
       FROM feedback_rate_limits
       WHERE ip_hash = $1 AND submitted_at >= now() - INTERVAL '1 minute'`,
      [ipHash]
    );
    if (countResult.rows[0].count >= 5) {
      await client.query('ROLLBACK');
      return res.status(429).json({ error: 'Please wait a minute before sending more feedback.' });
    }

    const result = await client.query(
      `INSERT INTO customer_feedback (rating, customer_name, message)
       VALUES ($1, $2, $3)
       RETURNING id`,
      [rating, customerName || null, message]
    );
    await client.query('INSERT INTO feedback_rate_limits (ip_hash) VALUES ($1)', [ipHash]);
    await client.query('COMMIT');
    res.status(201).json({ submitted: true, id: result.rows[0].id });
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
});

app.post('/api/admin/login', async (req, res, next) => {
  const email = String(req.body?.email || '').trim().toLowerCase();
  const password = String(req.body?.password || '');
  if (!email || !password) {
    return res.status(400).json({ error: 'Email and password are required.' });
  }
  const result = await query('SELECT * FROM admins WHERE email = $1', [email]);
  const admin = result.rows[0];
  if (!admin || !bcrypt.compareSync(password, admin.password_hash)) {
    return res.status(401).json({ error: 'Invalid email or password.' });
  }
  req.session.regenerate((error) => {
    if (error) return next(error);
    req.session.adminId = admin.id;
    req.session.adminEmail = admin.email;
    req.session.save((saveError) => {
      if (saveError) return next(saveError);
      res.json({
        authenticated: true,
        email: admin.email,
        is_primary: Boolean(admin.is_primary),
      });
    });
  });
});

app.get('/api/admin/me', requireAdmin, async (req, res) => {
  const result = await query(
    'SELECT email, is_primary FROM admins WHERE id = $1',
    [req.session.adminId]
  );
  const admin = result.rows[0];
  if (!admin) return res.status(401).json({ error: 'Admin account no longer exists.' });
  res.json({ authenticated: true, email: admin.email, is_primary: Boolean(admin.is_primary) });
});

app.post('/api/admin/logout', requireAdmin, (req, res, next) => {
  req.session.destroy((error) => {
    if (error) return next(error);
    res.clearCookie('abhinav_admin', {
      httpOnly: true,
      secure: secureCookies,
      sameSite: 'lax',
    });
    res.json({ authenticated: false });
  });
});

app.post('/api/admin/password', requireAdmin, async (req, res) => {
  const adminResult = await query(
    'SELECT is_primary FROM admins WHERE id = $1',
    [req.session.adminId]
  );
  if (adminResult.rows[0]?.is_primary) {
    return res.status(403).json({
      error: 'Change the primary admin password in the Functions environment and run the admin initialization script.',
    });
  }
  const password = String(req.body?.password || '');
  if (password.length < 8) {
    return res.status(400).json({ error: 'Password must be at least 8 characters.' });
  }
  await query(
    `UPDATE admins SET password_hash = $1,
       updated_at = to_char(now(), 'YYYY-MM-DD HH24:MI:SS')
     WHERE id = $2`,
    [bcrypt.hashSync(password, 12), req.session.adminId]
  );
  await audit(req, 'changed_password', 'account');
  res.json({ ok: true });
});

app.get('/api/admin/accounts', requireAdmin, async (_req, res) => {
  const result = await query(
    `SELECT id, email, is_primary, created_at, updated_at
     FROM admins ORDER BY is_primary DESC, id`
  );
  res.json(result.rows.map((admin) => ({ ...admin, is_primary: Boolean(admin.is_primary) })));
});

app.post('/api/admin/accounts', requireAdmin, async (req, res) => {
  const email = String(req.body?.email || '').trim().toLowerCase();
  const password = String(req.body?.password || '');
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return res.status(400).json({ error: 'Enter a valid admin email address.' });
  }
  if (password.length < 8) {
    return res.status(400).json({ error: 'Admin password must be at least 8 characters.' });
  }
  try {
    const result = await query(
      `INSERT INTO admins (email, password_hash)
       VALUES ($1, $2)
       RETURNING id, email, is_primary, created_at, updated_at`,
      [email, bcrypt.hashSync(password, 12)]
    );
    const admin = result.rows[0];
    await audit(req, 'created_admin', 'admin', admin.id, { email });
    res.status(201).json({ ...admin, is_primary: Boolean(admin.is_primary) });
  } catch (error) {
    if (error.code === '23505') {
      return res.status(409).json({ error: 'An admin account with this email already exists.' });
    }
    console.error('Failed to create admin account:', error);
    res.status(500).json({ error: 'Could not create the admin account.' });
  }
});

app.delete('/api/admin/accounts/:id', requireAdmin, async (req, res) => {
  const targetId = parseId(req.params.id);
  if (!targetId) return res.status(400).json({ error: 'Invalid admin account.' });
  if (targetId === req.session.adminId) {
    return res.status(400).json({ error: 'You cannot delete the account you are currently using.' });
  }

  const targetResult = await query('SELECT id, email, is_primary FROM admins WHERE id = $1', [
    targetId,
  ]);
  const target = targetResult.rows[0];
  if (!target) return res.status(404).json({ error: 'Admin account not found.' });
  if (target.is_primary) {
    return res.status(403).json({ error: 'The primary admin cannot be deleted.' });
  }
  const countResult = await query('SELECT count(*)::INTEGER AS count FROM admins');
  if (countResult.rows[0].count <= 1) {
    return res.status(400).json({ error: 'The last admin account cannot be deleted.' });
  }
  await audit(req, 'deleted_admin', 'admin', target.id, { email: target.email });
  await query('DELETE FROM admins WHERE id = $1', [target.id]);
  res.json({ ok: true });
});

const uploadImage = (req, res, next) => {
  upload.single('image')(req, res, (error) => {
    if (!error) return next();
    const message =
      error.code === 'LIMIT_FILE_SIZE'
        ? 'Image size must be under 4 MB.'
        : 'A valid image file is required.';
    res.status(error.code === 'LIMIT_FILE_SIZE' ? 413 : 400).json({ error: message });
  });
};

app.post('/api/admin/upload', requireAdmin, uploadImage, async (req, res) => {
  if (!req.file || !isAllowedImage(req.file.buffer)) {
    return res.status(400).json({ error: 'A valid JPEG, PNG, WebP, or GIF image is required.' });
  }
  const imageType = imageTypeFromBuffer(req.file.buffer);
  if (!imageType || imageType.contentType !== req.file.mimetype) {
    return res.status(400).json({ error: 'The image content does not match its file type.' });
  }

  const key = `${Date.now()}-${randomUUID()}.${imageType.extension}`;
  await uploadStore().set(key, req.file.buffer, {
    metadata: { contentType: imageType.contentType },
  });
  res.json({ url: `/uploads/${key}` });
});

app.get('/uploads/:filename', async (req, res) => {
  const filename = req.params.filename;
  if (!/^[a-zA-Z0-9._-]+$/.test(filename) || filename === '.' || filename === '..') {
    return res.status(400).json({ error: 'Invalid image path.' });
  }
  const store = uploadStore();
  const image = await store.get(filename, { type: 'arrayBuffer' });
  if (!image) return res.status(404).json({ error: 'Image not found.' });
  const metadata = await store.getMetadata(filename);
  const contentType = metadata?.metadata?.contentType || 'application/octet-stream';
  res
    .set('Content-Type', contentType)
    .set('Cache-Control', 'public, max-age=31536000, immutable')
    .send(Buffer.from(image));
});

app.get('/api/admin/categories', requireAdmin, async (_req, res) => {
  const result = await query('SELECT * FROM categories ORDER BY sort_order, name');
  res.json(result.rows.map(publicCategory));
});

app.post('/api/admin/categories', requireAdmin, async (req, res) => {
  const body = req.body || {};
  const name = String(body.name || '').trim();
  const slug = String(body.slug || name)
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
  if (!name || !slug) return res.status(400).json({ error: 'Category name is required.' });
  try {
    const result = await query(
      `INSERT INTO categories
         (name, slug, filter_group, description, image_url, is_enabled, sort_order)
       VALUES ($1, $2, $3, $4, $5, $6, $7)
       RETURNING *`,
      [
        name,
        slug,
        body.filter_group || 'momos',
        body.description || null,
        body.image_url || null,
        body.is_enabled !== false,
        Number(body.sort_order) || 0,
      ]
    );
    const category = result.rows[0];
    await audit(req, 'created_category', 'category', category.id, { name });
    res.status(201).json(publicCategory(category));
  } catch (error) {
    if (error.code === '23505') {
      return res.status(400).json({ error: 'A category with this slug already exists.' });
    }
    throw error;
  }
});

app.put('/api/admin/categories/:id', requireAdmin, async (req, res) => {
  const id = parseId(req.params.id);
  if (!id) return res.status(400).json({ error: 'Invalid category.' });
  const existingResult = await query('SELECT * FROM categories WHERE id = $1', [id]);
  const existing = existingResult.rows[0];
  if (!existing) return res.status(404).json({ error: 'Category not found.' });
  const body = req.body || {};
  const slug = body.slug === undefined
    ? existing.slug
    : String(body.slug).toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  try {
    const result = await query(
      `UPDATE categories SET name = $1, slug = $2, filter_group = $3,
         description = $4, image_url = $5, is_enabled = $6, sort_order = $7,
         updated_at = to_char(now(), 'YYYY-MM-DD HH24:MI:SS')
       WHERE id = $8 RETURNING *`,
      [
        body.name ?? existing.name,
        slug,
        body.filter_group ?? existing.filter_group,
        body.description ?? existing.description,
        body.image_url ?? existing.image_url,
        body.is_enabled === undefined ? existing.is_enabled : boolValue(body.is_enabled),
        body.sort_order ?? existing.sort_order,
        id,
      ]
    );
    await audit(req, 'updated_category', 'category', id, { name: body.name });
    res.json(publicCategory(result.rows[0]));
  } catch (error) {
    if (error.code === '23505') {
      return res.status(400).json({ error: 'A category with this slug already exists.' });
    }
    throw error;
  }
});

app.delete('/api/admin/categories/:id', requireAdmin, async (req, res) => {
  const id = parseId(req.params.id);
  if (!id) return res.status(400).json({ error: 'Invalid category.' });
  const countResult = await query(
    'SELECT count(*)::INTEGER AS count FROM menu_items WHERE category_id = $1',
    [id]
  );
  if (countResult.rows[0].count > 0) {
    return res.status(400).json({ error: 'Move or delete items in this category first.' });
  }
  const existingResult = await query('SELECT * FROM categories WHERE id = $1', [id]);
  const existing = existingResult.rows[0];
  if (!existing) return res.status(404).json({ error: 'Category not found.' });
  await query('DELETE FROM categories WHERE id = $1', [id]);
  await audit(req, 'deleted_category', 'category', id, { name: existing.name });
  res.json({ ok: true });
});

app.get('/api/admin/items', requireAdmin, async (_req, res) => {
  const result = await query('SELECT * FROM menu_items ORDER BY sort_order, name');
  res.json(result.rows.map(publicItem));
});

app.post('/api/admin/items', requireAdmin, async (req, res) => {
  const body = req.body || {};
  if (!body.name || !body.category_id) {
    return res.status(400).json({ error: 'Name and category are required.' });
  }
  const discount = Number(body.discount_amount) || 0;
  const minimumPrice =
    body.half_price != null && body.full_price != null
      ? Math.min(Number(body.half_price), Number(body.full_price))
      : Number(body.price);
  if (discount < 0 || (discount > 0 && (!Number.isFinite(minimumPrice) || discount >= minimumPrice))) {
    return res.status(400).json({ error: 'Discount must be less than the item price.' });
  }
  const result = await query(
    `INSERT INTO menu_items
       (category_id, name, description, price, half_price, full_price, serving_note,
        combo_includes, image_url, is_vegetarian, is_best_seller, is_available, is_combo,
        tag_label, offer_label, offer_price, discount_amount, sort_order)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8::jsonb, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18)
     RETURNING *`,
    [
      body.category_id,
      body.name,
      body.description || null,
      body.price ?? null,
      body.half_price ?? null,
      body.full_price ?? null,
      body.serving_note || null,
      body.combo_includes ? JSON.stringify(body.combo_includes) : null,
      body.image_url || null,
      body.is_vegetarian !== false,
      Boolean(body.is_best_seller),
      body.is_available !== false,
      Boolean(body.is_combo),
      body.tag_label || null,
      body.offer_label || null,
      body.offer_price ?? null,
      discount,
      Number(body.sort_order) || 0,
    ]
  );
  const item = result.rows[0];
  await audit(req, 'created_item', 'menu_item', item.id, { name: body.name });
  res.status(201).json(publicItem(item));
});

app.put('/api/admin/items/:id', requireAdmin, async (req, res) => {
  const id = parseId(req.params.id);
  if (!id) return res.status(400).json({ error: 'Invalid menu item.' });
  const existingResult = await query('SELECT * FROM menu_items WHERE id = $1', [id]);
  const existing = existingResult.rows[0];
  if (!existing) return res.status(404).json({ error: 'Menu item not found.' });
  const body = req.body || {};
  const nextHalfPrice = body.half_price ?? existing.half_price;
  const nextFullPrice = body.full_price ?? existing.full_price;
  const nextPrice = body.price ?? existing.price;
  const nextDiscount =
    body.discount_amount === undefined
      ? existing.discount_amount || 0
      : Number(body.discount_amount) || 0;
  const minimumPrice =
    nextHalfPrice != null && nextFullPrice != null
      ? Math.min(Number(nextHalfPrice), Number(nextFullPrice))
      : Number(nextPrice);
  if (
    nextDiscount < 0 ||
    (nextDiscount > 0 && (!Number.isFinite(minimumPrice) || nextDiscount >= minimumPrice))
  ) {
    return res.status(400).json({ error: 'Discount must be less than the item price.' });
  }
  const result = await query(
    `UPDATE menu_items SET
       category_id = $1, name = $2, description = $3, price = $4, half_price = $5,
       full_price = $6, serving_note = $7, combo_includes = $8::jsonb, image_url = $9,
       is_vegetarian = $10, is_best_seller = $11, is_available = $12, is_combo = $13,
       tag_label = $14, offer_label = $15, offer_price = $16, discount_amount = $17,
       sort_order = $18, updated_at = to_char(now(), 'YYYY-MM-DD HH24:MI:SS')
     WHERE id = $19 RETURNING *`,
    [
      body.category_id ?? existing.category_id,
      body.name ?? existing.name,
      body.description ?? existing.description,
      body.price ?? existing.price,
      body.half_price ?? existing.half_price,
      body.full_price ?? existing.full_price,
      body.serving_note ?? existing.serving_note,
      body.combo_includes === undefined
        ? existing.combo_includes === null
          ? null
          : JSON.stringify(existing.combo_includes)
        : body.combo_includes === null
          ? null
          : JSON.stringify(body.combo_includes),
      body.image_url ?? existing.image_url,
      body.is_vegetarian === undefined ? existing.is_vegetarian : boolValue(body.is_vegetarian),
      body.is_best_seller === undefined ? existing.is_best_seller : boolValue(body.is_best_seller),
      body.is_available === undefined ? existing.is_available : boolValue(body.is_available),
      body.is_combo === undefined ? existing.is_combo : boolValue(body.is_combo),
      body.tag_label ?? existing.tag_label,
      body.offer_label ?? existing.offer_label,
      Object.hasOwn(body, 'offer_price') ? body.offer_price : existing.offer_price,
      nextDiscount,
      body.sort_order ?? existing.sort_order,
      id,
    ]
  );
  await audit(req, 'updated_item', 'menu_item', id, { name: body.name, price: body.price });
  res.json(publicItem(result.rows[0]));
});

app.delete('/api/admin/items/:id', requireAdmin, async (req, res) => {
  const id = parseId(req.params.id);
  if (!id) return res.status(400).json({ error: 'Invalid menu item.' });
  const existingResult = await query('SELECT * FROM menu_items WHERE id = $1', [id]);
  const existing = existingResult.rows[0];
  if (!existing) return res.status(404).json({ error: 'Menu item not found.' });
  await query('DELETE FROM menu_items WHERE id = $1', [id]);
  await audit(req, 'deleted_item', 'menu_item', id, { name: existing.name });
  res.json({ ok: true });
});

app.get('/api/admin/settings', requireAdmin, async (_req, res) => {
  const result = await query('SELECT * FROM restaurant_settings WHERE id = 1');
  res.json(result.rows[0] || null);
});

app.put('/api/admin/settings', requireAdmin, async (req, res) => {
  const existingResult = await query('SELECT * FROM restaurant_settings WHERE id = 1');
  const existing = existingResult.rows[0];
  if (!existing) return res.status(404).json({ error: 'Restaurant settings not found.' });
  const body = req.body || {};
  const result = await query(
    `UPDATE restaurant_settings SET
       restaurant_name = $1, tagline = $2, greeting = $3, phone = $4, whatsapp_number = $5,
       address = $6, google_maps_url = $7, instagram_url = $8, facebook_url = $9,
       opening_hours = $10, description = $11, logo_url = $12, cover_image_url = $13,
       updated_at = to_char(now(), 'YYYY-MM-DD HH24:MI:SS')
     WHERE id = 1 RETURNING *`,
    [
      body.restaurant_name ?? existing.restaurant_name,
      body.tagline ?? existing.tagline,
      body.greeting ?? existing.greeting,
      body.phone ?? existing.phone,
      body.whatsapp_number ?? existing.whatsapp_number,
      body.address ?? existing.address,
      body.google_maps_url ?? existing.google_maps_url,
      body.instagram_url ?? existing.instagram_url,
      body.facebook_url ?? existing.facebook_url,
      body.opening_hours ?? existing.opening_hours,
      body.description ?? existing.description,
      body.logo_url ?? existing.logo_url,
      body.cover_image_url ?? existing.cover_image_url,
    ]
  );
  await audit(req, 'updated_restaurant_settings', 'restaurant_settings', '1');
  res.json(result.rows[0]);
});

app.get('/api/admin/audit', requireAdmin, async (_req, res) => {
  const result = await query('SELECT * FROM audit_logs ORDER BY id DESC LIMIT 100');
  res.json(result.rows);
});

app.get('/api/admin/feedback', requireAdmin, async (_req, res) => {
  const result = await query(
    `SELECT id, rating, customer_name, message, created_at
     FROM customer_feedback ORDER BY id DESC LIMIT 500`
  );
  res.json(result.rows);
});

app.use((error, _req, res, next) => {
  if (res.headersSent) return next(error);
  console.error('Netlify API request failed:', error);
  if (error.name === 'MissingBlobsEnvironmentError') {
    return res.status(503).json({
      error: 'Netlify Blobs is not configured for this environment. Link this local project to a Netlify site to enable uploads.',
    });
  }
  res.status(500).json({ error: 'The request could not be completed.' });
});

const handler = serverless(app);

export const handlerFunction = (event, context) => {
  const functionPrefix = '/.netlify/functions/api';
  const eventPath = event.path || '/';
  const pathWithoutFunctionPrefix = eventPath.startsWith(functionPrefix)
    ? eventPath.slice(functionPrefix.length) || '/'
    : eventPath;
  return handler({ ...event, path: pathWithoutFunctionPrefix }, context);
};

export { handlerFunction as handler };
