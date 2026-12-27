import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { randomBytes } from 'node:crypto';
import express from 'express';
import session from 'express-session';
import cookieParser from 'cookie-parser';
import bcrypt from 'bcryptjs';
import multer from 'multer';
import { DatabaseSync } from 'node:sqlite';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const port = Number(process.env.PORT || 3001);
const dataDir = path.join(__dirname, 'data');
const uploadDir = path.join(__dirname, 'uploads');
fs.mkdirSync(dataDir, { recursive: true });
fs.mkdirSync(uploadDir, { recursive: true });

const db = new DatabaseSync(path.join(dataDir, 'restaurant.sqlite'));
db.exec('pragma journal_mode = WAL');
db.exec('pragma foreign_keys = ON');

db.exec(`
  create table if not exists admins (
    id integer primary key autoincrement,
    email text not null unique,
    password_hash text not null,
    is_primary integer not null default 0 check (is_primary in (0, 1)),
    created_at text not null default (datetime('now')),
    updated_at text not null default (datetime('now'))
  );
  create table if not exists categories (
    id integer primary key autoincrement,
    name text not null,
    slug text not null unique,
    filter_group text not null default 'momos',
    description text,
    image_url text,
    is_enabled integer not null default 1,
    sort_order integer not null default 0,
    created_at text not null default (datetime('now')),
    updated_at text not null default (datetime('now'))
  );
  create table if not exists menu_items (
    id integer primary key autoincrement,
    category_id integer not null references categories(id) on delete cascade,
    name text not null,
    description text,
    price real,
    half_price real,
    full_price real,
    serving_note text,
    combo_includes text,
    image_url text,
    is_vegetarian integer not null default 1,
    is_best_seller integer not null default 0,
    is_available integer not null default 1,
    is_combo integer not null default 0,
    tag_label text,
    offer_label text,
    offer_price real,
    discount_amount real not null default 0,
    sort_order integer not null default 0,
    created_at text not null default (datetime('now')),
    updated_at text not null default (datetime('now'))
  );
  create table if not exists restaurant_settings (
    id integer primary key check (id = 1),
    restaurant_name text not null,
    tagline text not null,
    greeting text not null,
    phone text not null,
    whatsapp_number text not null,
    address text not null default '',
    google_maps_url text not null default '',
    instagram_url text not null default '',
    facebook_url text not null default '',
    opening_hours text not null default '',
    description text not null default '',
    logo_url text,
    cover_image_url text,
    updated_at text not null default (datetime('now'))
  );
  create table if not exists audit_logs (
    id integer primary key autoincrement,
    admin_id integer,
    action text not null,
    entity_type text not null,
    entity_id text,
    details text,
    created_at text not null default (datetime('now'))
  );
  create table if not exists customer_feedback (
    id integer primary key autoincrement,
    rating integer not null check (rating between 1 and 5),
    customer_name text,
    message text not null,
    created_at text not null default (datetime('now'))
  );
`);

const adminColumns = new Set(
  db.prepare('pragma table_info(admins)').all().map((column) => column.name)
);
if (!adminColumns.has('is_primary')) {
  db.exec('alter table admins add column is_primary integer not null default 0');
}

const menuItemColumns = new Set(
  db.prepare('pragma table_info(menu_items)').all().map((column) => column.name)
);
if (!menuItemColumns.has('discount_amount')) {
  db.exec('alter table menu_items add column discount_amount real not null default 0');
}

const bootstrapPath = path.join(dataDir, 'bootstrap.json');
if (!fs.existsSync(bootstrapPath)) {
  fs.writeFileSync(
    bootstrapPath,
    JSON.stringify(
      {
        categories: [
          ['Best Sellers', 'best-sellers', 'best-sellers', 'Our most-loved signature dishes.', 1],
          ['Kuch Crunchy Ho Jaye', 'kuch-crunchy-ho-jaye', 'momos', 'Golden crisp Kurkure momos.', 2],
          ['Cheesy Momos', 'cheesy-momos', 'momos', 'Molten cheese and sweet corn momos.', 3],
          ['Steam Momos', 'steam-momos', 'momos', 'Classic steamed and fried momos.', 4],
          ['Samosa', 'samosa', 'snacks', 'Flaky golden samosas.', 5],
          ['Spring Roll & Sides', 'spring-roll-sides', 'snacks', 'Crunchy rolls and loaded fries.', 6],
          ['Tandoor Ka Tadka', 'tandoor-ka-tadka', 'momos', 'Smoky tandoori favourites.', 7],
          ['Momos Combos', 'momos-combos', 'combos', 'Signature momo tasting platters.', 8],
        ],
      },
      null,
      2
    )
  );
}

const categoryCount = db.prepare('select count(*) as count from categories').get().count;
if (categoryCount === 0) {
  const insertCategory = db.prepare(
    'insert into categories (name, slug, filter_group, description, sort_order) values (?, ?, ?, ?, ?)'
  );
  const bootstrap = JSON.parse(fs.readFileSync(bootstrapPath, 'utf8'));
  for (const category of bootstrap.categories) insertCategory.run(...category);
}

const settingsCount = db.prepare('select count(*) as count from restaurant_settings').get().count;
if (settingsCount === 0) {
  db.prepare(
  `insert into restaurant_settings
    (id, restaurant_name, tagline, greeting, phone, whatsapp_number, address, google_maps_url, description)
   values (1, 'ABHINAV MOMOS PALACE', 'FEEL YOUR FOOD', 'राम राम जी', '9311966576', '919311966576', ?, ?, '100% Pure Vegetarian Restaurant')`
  ).run(
  'Ambience Island is an integrated luxury township in DLF Phase 3, Sector 24, Gurugram, right along NH-8 at the Delhi–Gurugram border',
  'https://www.google.com/maps/dir/?api=1&destination=Ambience%20Island%2C%20DLF%20Phase%203%2C%20Sector%2024%2C%20Gurugram%2C%20Haryana&travelmode=driving'
  );
}

const itemCount = db.prepare('select count(*) as count from menu_items').get().count;
if (itemCount === 0) {
  const initialItems = [
    ['best-sellers', 'Paneer Afghani Momos', 'Soft paneer dumplings in rich creamy Afghani sauce.', 200, null, null, '8 pcs', null, '/images/afghani-momos.jpg', 1, 1],
    ['best-sellers', 'Veg. Afghani Momos', 'Fresh vegetable momos coated in creamy Afghani marinade.', 180, null, null, '8 pcs', null, '/images/afghani-momos.jpg', 1, 1],
    ['best-sellers', 'Veg. Gravy Momos', 'Juicy veg momos in spicy red chili-garlic gravy.', 180, null, null, '8 pcs', null, '/images/gravy-momos.jpg', 1, 1],
    ['best-sellers', 'Paneer Gravy Momos', 'Paneer momos coated in tangy tomato gravy.', 160, null, null, '8 pcs', null, '/images/gravy-momos.jpg', 1, 1],
    ['best-sellers', 'Paneer Kurkure Afghani', 'Crispy paneer momos with creamy Afghani drizzle.', 220, null, null, '8 pcs', null, '/images/kurkure-afghani.jpg', 1, 1],
    ['best-sellers', 'Veg. Kurkure Afghani', 'Crunchy vegetable momos with creamy Afghani sauce.', 220, null, null, '8 pcs', null, '/images/kurkure-afghani.jpg', 1, 1],
    ['kuch-crunchy-ho-jaye', 'Paneer Kurkure Momos', 'Extra-crispy paneer momos with spicy chutney.', null, 120, 160, 'Half / Full', null, '/images/kurkure-momos.jpg', 0, 1],
    ['kuch-crunchy-ho-jaye', 'Veg. Kurkure Momos', 'Golden crunchy vegetable momos.', null, 100, 150, 'Half / Full', null, '/images/kurkure-momos.jpg', 0, 2],
    ['cheesy-momos', 'Cheese + Corn Kurkure', 'Crispy shell packed with melted cheese and sweet corn.', null, 120, 200, 'Half / Full', null, '/images/cheese-corn-kurkure.jpg', 1, 1],
    ['steam-momos', 'Veg. Steam Momos', 'Hand-pleated steamed vegetable dumplings.', 100, null, null, null, null, '/images/steam-momos.jpg', 0, 1],
    ['steam-momos', 'Veg. Fried Momos', 'Vegetable momos fried crisp and golden.', 110, null, null, null, null, '/images/fried-momos.jpg', 0, 2],
    ['steam-momos', 'Paneer Steam Momos', 'Steamed dumplings filled with paneer masala.', 120, null, null, null, null, '/images/steam-combo-crop.jpg', 0, 3],
    ['steam-momos', 'Paneer Fried Momos', 'Crisp fried paneer-filled momos.', 120, null, null, null, null, '/images/fried-momos.jpg', 0, 4],
    ['steam-momos', 'Nutri (Soya) Steam Momos', 'Protein-rich spiced soya steamed momos.', 100, null, null, null, null, '/images/steam-combo-crop.jpg', 0, 5],
    ['steam-momos', 'Nutri (Soya) Fried Momos', 'Golden fried soya granule momos.', 110, null, null, null, null, '/images/fried-momos.jpg', 0, 6],
    ['samosa', 'Aloo Samosa', 'Crisp pastry filled with spiced potato masala.', 20, null, null, null, null, '/images/samosa.jpg', 0, 1],
    ['samosa', 'Matar Samosa', 'Flaky samosa filled with green peas and spices.', 25, null, null, null, null, '/images/samosa-pexels.jpg', 0, 2],
    ['samosa', 'Veg Samosa', 'Triangular pastry loaded with vegetable stuffing.', 30, null, null, null, null, '/images/samosa-alt.jpg', 0, 3],
    ['spring-roll-sides', 'Veg. Spring Roll', 'Crisp rolls stuffed with stir-fried vegetables.', 100, null, null, '2 pcs', null, '/images/spring-roll.jpg', 0, 1],
    ['spring-roll-sides', 'Cheesy Fries', 'Golden fries with creamy melted cheese.', 100, null, null, null, null, '/images/cheesy-fries.jpg', 0, 2],
    ['spring-roll-sides', 'Peri Peri Fries', 'Crunchy fries tossed in peri peri seasoning.', 80, null, null, null, null, '/images/peri-peri-fries.jpg', 0, 3],
    ['tandoor-ka-tadka', 'Paneer Tandoori Momos', 'Smoky paneer momos marinated in tikka spices.', 260, null, null, null, null, '/images/tandoori-momos.jpg', 0, 1],
    ['tandoor-ka-tadka', 'Veg. Tandoori Momos', 'Flame-charred vegetable momos in yogurt tikka blend.', 240, null, null, null, null, '/images/tandoori-momos.jpg', 0, 2],
    ['tandoor-ka-tadka', 'Tandoori Afghani Paneer', 'Smoky paneer momos with creamy Afghani marinade.', 280, null, null, null, null, '/images/afghani-momos.jpg', 1, 3],
    ['tandoor-ka-tadka', 'Tandoori Afghani Veg. Momos', 'Char-kissed vegetable momos finished with Afghani sauce.', 260, null, null, null, null, '/images/afghani-momos.jpg', 0, 4],
    ['momos-combos', 'Veg Momos Combo', 'A 10-piece tasting platter of signature vegetarian favourites.', 200, null, null, '10 pcs', JSON.stringify(['2 Afghani', '2 Gravy', '2 Kurkure', '2 Steam', '2 Fried']), '/images/momos-combo.jpg', 1, 1],
    ['momos-combos', 'Paneer Momos Combo', 'A 10-piece paneer tasting platter for sharing.', 220, null, null, '10 pcs', JSON.stringify(['2 Afghani', '2 Gravy', '2 Kurkure', '2 Steam', '2 Fried']), '/images/momos-combo.jpg', 1, 2],
  ];
  const categoryBySlug = new Map(
    db.prepare('select id, slug from categories').all().map((row) => [row.slug, row.id])
  );
  const insertItem = db.prepare(`
    insert into menu_items
      (category_id, name, description, price, half_price, full_price, serving_note, combo_includes, image_url, is_vegetarian, is_best_seller, is_available, is_combo, tag_label, sort_order)
    values (?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?, 1, ?, null, ?)
  `);
  initialItems.forEach((item, index) => {
    const slug = item[0];
    const categoryId = categoryBySlug.get(slug);
    const isCombo = slug === 'momos-combos' ? 1 : 0;
    insertItem.run(categoryId, item[1], item[2], item[3], item[4], item[5], item[6], item[7], item[8], item[9], isCombo, item[10]);
  });
}

const primaryAdminEmail = process.env.PRIMARY_ADMIN_EMAIL?.trim().toLowerCase();
const primaryAdminPassword = process.env.PRIMARY_ADMIN_PASSWORD;
if (Boolean(primaryAdminEmail) !== Boolean(primaryAdminPassword)) {
  throw new Error('Set both PRIMARY_ADMIN_EMAIL and PRIMARY_ADMIN_PASSWORD in .env.');
}
if (primaryAdminEmail && primaryAdminPassword) {
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(primaryAdminEmail)) {
    throw new Error('PRIMARY_ADMIN_EMAIL must be a valid email address.');
  }
  if (primaryAdminPassword.length < 12) {
    throw new Error('PRIMARY_ADMIN_PASSWORD must be at least 12 characters.');
  }
  db.exec('begin immediate');
  try {
    const currentPrimary = db.prepare('select id, email from admins where is_primary = 1').get();
    const configuredAccount = db.prepare('select id from admins where email = ?').get(primaryAdminEmail);
    if (currentPrimary && currentPrimary.email !== primaryAdminEmail && configuredAccount) {
      throw new Error('PRIMARY_ADMIN_EMAIL belongs to another admin. Remove that account before changing the primary email.');
    }
    db.prepare('update admins set is_primary = 0').run();
    if (currentPrimary) {
      db.prepare(`
        update admins
        set email = ?, password_hash = ?, is_primary = 1, updated_at = datetime('now')
        where id = ?
      `).run(primaryAdminEmail, bcrypt.hashSync(primaryAdminPassword, 12), currentPrimary.id);
    } else {
      db.prepare(`
        insert into admins (email, password_hash, is_primary)
        values (?, ?, 1)
        on conflict(email) do update set
          password_hash = excluded.password_hash,
          is_primary = 1,
          updated_at = datetime('now')
      `).run(primaryAdminEmail, bcrypt.hashSync(primaryAdminPassword, 12));
    }
    db.exec('commit');
  } catch (error) {
    db.exec('rollback');
    throw error;
  }
} else {
  const primaryExists = db.prepare('select id from admins where is_primary = 1').get();
  if (!primaryExists) {
    db.prepare('update admins set is_primary = 1 where id = (select min(id) from admins)').run();
  }
}

const app = express();
app.disable('x-powered-by');
const sessionSecret = process.env.SESSION_SECRET?.trim();
if (process.env.NODE_ENV === 'production' && (!sessionSecret || sessionSecret.length < 32)) {
  throw new Error('Set SESSION_SECRET to a random string of at least 32 characters in .env for production.');
}
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());
app.use(
  session({
    name: 'abhinav_admin',
    secret: sessionSecret || randomBytes(48).toString('hex'),
    resave: false,
    saveUninitialized: false,
    cookie: {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: 1000 * 60 * 60 * 12,
    },
  })
);
app.use('/uploads', express.static(uploadDir));

const boolValue = (value) => (value ? 1 : 0);
const publicCategory = (row) => ({
  ...row,
  is_enabled: Boolean(row.is_enabled),
});
const publicItem = (row) => ({
  ...row,
  combo_includes: row.combo_includes ? JSON.parse(row.combo_includes) : null,
  is_vegetarian: Boolean(row.is_vegetarian),
  is_best_seller: Boolean(row.is_best_seller),
  is_available: Boolean(row.is_available),
  is_combo: Boolean(row.is_combo),
});
const requireAdmin = (req, res, next) => {
  if (!req.session.adminId) return res.status(401).json({ error: 'Admin login required.' });
  next();
};
const feedbackSubmissions = new Map();
const audit = (req, action, entityType, entityId, details) => {
  db.prepare(
    'insert into audit_logs (admin_id, action, entity_type, entity_id, details) values (?, ?, ?, ?, ?)'
  ).run(
    req.session.adminId || null,
    action,
    entityType,
    entityId ? String(entityId) : null,
    details ? JSON.stringify(details) : null
  );
};

app.get('/api/public/menu', (req, res) => {
  const categories = db
    .prepare('select * from categories where is_enabled = 1 order by sort_order, name')
    .all()
    .map(publicCategory);
  const items = db
    .prepare('select * from menu_items order by sort_order, name')
    .all()
    .map(publicItem);
  const settings = db.prepare('select * from restaurant_settings where id = 1').get();
  res.json({ categories, items, settings, source: 'sqlite' });
});

app.post('/api/public/feedback', (req, res) => {
  const ip = req.ip || req.socket.remoteAddress || 'unknown';
  const now = Date.now();
  const recent = (feedbackSubmissions.get(ip) || []).filter((time) => now - time < 60_000);
  if (recent.length >= 5) {
    return res.status(429).json({ error: 'Please wait a minute before sending more feedback.' });
  }
  const rating = Number(req.body.rating);
  const customerName = String(req.body.customer_name || '').trim().slice(0, 80);
  const message = String(req.body.message || '').trim();
  if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
    return res.status(400).json({ error: 'Choose a rating from 1 to 5 stars.' });
  }
  if (message.length < 5 || message.length > 2000) {
    return res.status(400).json({ error: 'Feedback must be between 5 and 2000 characters.' });
  }
  const result = db.prepare(
    'insert into customer_feedback (rating, customer_name, message) values (?, ?, ?)'
  ).run(rating, customerName || null, message);
  feedbackSubmissions.set(ip, [...recent, now]);
  res.status(201).json({ submitted: true, id: result.lastInsertRowid });
});

app.post('/api/admin/login', (req, res) => {
  const email = String(req.body.email || '').trim().toLowerCase();
  const password = String(req.body.password || '');
  if (!email || !password) return res.status(400).json({ error: 'Email and password are required.' });
  const admin = db.prepare('select * from admins where email = ?').get(email);
  if (!admin || !bcrypt.compareSync(password, admin.password_hash)) {
    return res.status(401).json({ error: 'Invalid email or password.' });
  }
  req.session.regenerate((error) => {
    if (error) return res.status(500).json({ error: 'Could not create login session.' });
    req.session.adminId = admin.id;
    req.session.adminEmail = admin.email;
    req.session.save((saveError) => {
      if (saveError) return res.status(500).json({ error: 'Could not save login session.' });
      res.json({ authenticated: true, email: admin.email, is_primary: Boolean(admin.is_primary) });
    });
  });
});

app.get('/api/admin/me', requireAdmin, (req, res) => {
  const admin = db.prepare('select email, is_primary from admins where id = ?').get(req.session.adminId);
  if (!admin) return res.status(401).json({ error: 'Admin account no longer exists.' });
  res.json({ authenticated: true, email: admin.email, is_primary: Boolean(admin.is_primary) });
});

app.post('/api/admin/logout', requireAdmin, (req, res) => {
  req.session.destroy(() => res.json({ authenticated: false }));
});

app.post('/api/admin/password', requireAdmin, (req, res) => {
  const admin = db.prepare('select is_primary from admins where id = ?').get(req.session.adminId);
  if (admin?.is_primary) {
    return res.status(403).json({ error: 'Change the primary admin password in .env and restart the server.' });
  }
  const password = String(req.body.password || '');
  if (password.length < 8) return res.status(400).json({ error: 'Password must be at least 8 characters.' });
  db.prepare('update admins set password_hash = ?, updated_at = datetime(\'now\') where id = ?').run(
    bcrypt.hashSync(password, 12),
    req.session.adminId
  );
  audit(req, 'changed_password', 'account');
  res.json({ ok: true });
});

app.get('/api/admin/accounts', requireAdmin, (_req, res) => {
  const admins = db
    .prepare('select id, email, is_primary, created_at, updated_at from admins order by is_primary desc, id')
    .all();
  res.json(admins.map((admin) => ({ ...admin, is_primary: Boolean(admin.is_primary) })));
});

app.post('/api/admin/accounts', requireAdmin, (req, res) => {
  const email = String(req.body.email || '').trim().toLowerCase();
  const password = String(req.body.password || '');
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return res.status(400).json({ error: 'Enter a valid admin email address.' });
  }
  if (password.length < 8) {
    return res.status(400).json({ error: 'Admin password must be at least 8 characters.' });
  }
  try {
    const result = db
      .prepare('insert into admins (email, password_hash) values (?, ?)')
      .run(email, bcrypt.hashSync(password, 12));
    audit(req, 'created_admin', 'admin', result.lastInsertRowid, { email });
    const admin = db
      .prepare('select id, email, is_primary, created_at, updated_at from admins where id = ?')
      .get(result.lastInsertRowid);
    res.status(201).json(admin);
  } catch (error) {
    if (error.code === 'SQLITE_CONSTRAINT_UNIQUE') {
      return res.status(409).json({ error: 'An admin account with this email already exists.' });
    }
    console.error('Failed to create admin account:', error);
    res.status(500).json({ error: 'Could not create the admin account.' });
  }
});

app.delete('/api/admin/accounts/:id', requireAdmin, (req, res) => {
  const targetId = Number(req.params.id);
  if (!Number.isInteger(targetId)) return res.status(400).json({ error: 'Invalid admin account.' });
  if (targetId === req.session.adminId) {
    return res.status(400).json({ error: 'You cannot delete the account you are currently using.' });
  }
  const target = db.prepare('select id, email from admins where id = ?').get(targetId);
  if (!target) return res.status(404).json({ error: 'Admin account not found.' });
  const protectedTarget = db.prepare('select is_primary from admins where id = ?').get(targetId);
  if (protectedTarget.is_primary) {
    return res.status(403).json({ error: 'The primary admin cannot be deleted. Change it in .env.' });
  }
  const adminCount = db.prepare('select count(*) as count from admins').get().count;
  if (adminCount <= 1) return res.status(400).json({ error: 'The last admin account cannot be deleted.' });
  audit(req, 'deleted_admin', 'admin', target.id, { email: target.email });
  db.prepare('delete from admins where id = ?').run(target.id);
  res.json({ ok: true });
});

const storage = multer.diskStorage({
  destination: (_req, _file, callback) => callback(null, uploadDir),
  filename: (_req, file, callback) => {
    const safeBase = path.basename(file.originalname).replace(/[^a-zA-Z0-9.-]/g, '-');
    callback(null, `${Date.now()}-${safeBase}`);
  },
});
const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (_req, file, callback) =>
    callback(null, /^image\/(jpeg|png|webp|gif)$/.test(file.mimetype)),
});

app.post('/api/admin/upload', requireAdmin, upload.single('image'), (req, res) => {
  if (!req.file) return res.status(400).json({ error: 'A valid image file is required.' });
  res.json({ url: `/uploads/${req.file.filename}` });
});

app.get('/api/admin/categories', requireAdmin, (req, res) => {
  res.json(db.prepare('select * from categories order by sort_order, name').all().map(publicCategory));
});

app.post('/api/admin/categories', requireAdmin, (req, res) => {
  const body = req.body;
  const slug = String(body.slug || body.name || '').toLower().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  try {
    const result = db.prepare(`
      insert into categories (name, slug, filter_group, description, image_url, is_enabled, sort_order)
      values (?, ?, ?, ?, ?, ?, ?)
    `).run(body.name, slug, body.filter_group || 'momos', body.description || null, body.image_url || null, boolValue(body.is_enabled !== false), Number(body.sort_order) || 0);
    audit(req, 'created_category', 'category', result.lastInsertRowid, { name: body.name });
    res.status(201).json(publicCategory(db.prepare('select * from categories where id = ?').get(result.lastInsertRowid)));
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

app.put('/api/admin/categories/:id', requireAdmin, (req, res) => {
  const existing = db.prepare('select * from categories where id = ?').get(req.params.id);
  if (!existing) return res.status(404).json({ error: 'Category not found.' });
  const body = req.body;
  db.prepare(`
    update categories set name=?, slug=?, filter_group=?, description=?, image_url=?, is_enabled=?, sort_order=?, updated_at=datetime('now')
    where id=?
  `).run(
    body.name ?? existing.name,
    body.slug ?? existing.slug,
    body.filter_group ?? existing.filter_group,
    body.description ?? existing.description,
    body.image_url ?? existing.image_url,
    body.is_enabled === undefined ? existing.is_enabled : boolValue(body.is_enabled),
    body.sort_order ?? existing.sort_order,
    req.params.id
  );
  audit(req, 'updated_category', 'category', req.params.id, { name: body.name });
  res.json(publicCategory(db.prepare('select * from categories where id = ?').get(req.params.id)));
});

app.delete('/api/admin/categories/:id', requireAdmin, (req, res) => {
  const itemCount = db.prepare('select count(*) as count from menu_items where category_id = ?').get(req.params.id).count;
  if (itemCount > 0) return res.status(400).json({ error: 'Move or delete items in this category first.' });
  const existing = db.prepare('select * from categories where id = ?').get(req.params.id);
  if (!existing) return res.status(404).json({ error: 'Category not found.' });
  db.prepare('delete from categories where id = ?').run(req.params.id);
  audit(req, 'deleted_category', 'category', req.params.id, { name: existing.name });
  res.json({ ok: true });
});

app.get('/api/admin/items', requireAdmin, (req, res) => {
  res.json(db.prepare('select * from menu_items order by sort_order, name').all().map(publicItem));
});

app.post('/api/admin/items', requireAdmin, (req, res) => {
  const body = req.body;
  if (!body.name || !body.category_id) return res.status(400).json({ error: 'Name and category are required.' });
  const discount = Number(body.discount_amount) || 0;
  const minimumPrice = body.half_price != null && body.full_price != null
    ? Math.min(Number(body.half_price), Number(body.full_price))
    : Number(body.price);
  if (discount < 0 || (discount > 0 && (!Number.isFinite(minimumPrice) || discount >= minimumPrice))) {
    return res.status(400).json({ error: 'Discount must be less than the item price.' });
  }
  const result = db.prepare(`
    insert into menu_items
      (category_id, name, description, price, half_price, full_price, serving_note, combo_includes,
       image_url, is_vegetarian, is_best_seller, is_available, is_combo, tag_label, offer_label, offer_price, discount_amount, sort_order)
    values (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    body.category_id, body.name, body.description || null,
    body.price ?? null, body.half_price ?? null, body.full_price ?? null,
    body.serving_note || null,
    body.combo_includes ? JSON.stringify(body.combo_includes) : null,
    body.image_url || null, boolValue(body.is_vegetarian !== false),
    boolValue(body.is_best_seller), boolValue(body.is_available !== false),
    boolValue(body.is_combo), body.tag_label || null, body.offer_label || null,
    body.offer_price ?? null, discount, Number(body.sort_order) || 0
  );
  audit(req, 'created_item', 'menu_item', result.lastInsertRowid, { name: body.name });
  res.status(201).json(publicItem(db.prepare('select * from menu_items where id = ?').get(result.lastInsertRowid)));
});

app.put('/api/admin/items/:id', requireAdmin, (req, res) => {
  const existing = db.prepare('select * from menu_items where id = ?').get(req.params.id);
  if (!existing) return res.status(404).json({ error: 'Menu item not found.' });
  const body = req.body;
  const nextHalfPrice = body.half_price ?? existing.half_price;
  const nextFullPrice = body.full_price ?? existing.full_price;
  const nextPrice = body.price ?? existing.price;
  const nextDiscount = body.discount_amount === undefined
    ? (existing.discount_amount || 0)
    : Number(body.discount_amount) || 0;
  const minimumPrice = nextHalfPrice != null && nextFullPrice != null
    ? Math.min(Number(nextHalfPrice), Number(nextFullPrice))
    : Number(nextPrice);
  if (nextDiscount < 0 || (nextDiscount > 0 && (!Number.isFinite(minimumPrice) || nextDiscount >= minimumPrice))) {
    return res.status(400).json({ error: 'Discount must be less than the item price.' });
  }
  db.prepare(`
    update menu_items set
      category_id=?, name=?, description=?, price=?, half_price=?, full_price=?, serving_note=?,
      combo_includes=?, image_url=?, is_vegetarian=?, is_best_seller=?, is_available=?, is_combo=?,
      tag_label=?, offer_label=?, offer_price=?, discount_amount=?, sort_order=?, updated_at=datetime('now')
    where id=?
  `).run(
    body.category_id ?? existing.category_id,
    body.name ?? existing.name,
    body.description ?? existing.description,
    body.price ?? existing.price,
    body.half_price ?? existing.half_price,
    body.full_price ?? existing.full_price,
    body.serving_note ?? existing.serving_note,
    body.combo_includes ? JSON.stringify(body.combo_includes) : existing.combo_includes,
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
    req.params.id
  );
  audit(req, 'updated_item', 'menu_item', req.params.id, { name: body.name, price: body.price });
  res.json(publicItem(db.prepare('select * from menu_items where id = ?').get(req.params.id)));
});

app.delete('/api/admin/items/:id', requireAdmin, (req, res) => {
  const existing = db.prepare('select * from menu_items where id = ?').get(req.params.id);
  if (!existing) return res.status(404).json({ error: 'Menu item not found.' });
  db.prepare('delete from menu_items where id = ?').run(req.params.id);
  audit(req, 'deleted_item', 'menu_item', req.params.id, { name: existing.name });
  res.json({ ok: true });
});

app.get('/api/admin/settings', requireAdmin, (req, res) => {
  res.json(db.prepare('select * from restaurant_settings where id = 1').get());
});

app.put('/api/admin/settings', requireAdmin, (req, res) => {
  const existing = db.prepare('select * from restaurant_settings where id = 1').get();
  const body = req.body;
  db.prepare(`
    update restaurant_settings set
      restaurant_name=?, tagline=?, greeting=?, phone=?, whatsapp_number=?, address=?,
      google_maps_url=?, instagram_url=?, facebook_url=?, opening_hours=?, description=?,
      logo_url=?, cover_image_url=?, updated_at=datetime('now')
    where id=1
  `).run(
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
    body.cover_image_url ?? existing.cover_image_url
  );
  audit(req, 'updated_restaurant_settings', 'restaurant_settings', '1');
  res.json(db.prepare('select * from restaurant_settings where id = 1').get());
});

app.get('/api/admin/audit', requireAdmin, (req, res) => {
  res.json(db.prepare('select * from audit_logs order by id desc limit 100').all());
});

app.get('/api/admin/feedback', requireAdmin, (_req, res) => {
  const feedback = db.prepare(`
    select id, rating, customer_name, message, created_at
    from customer_feedback
    order by id desc
    limit 500
  `).all();
  res.json(feedback);
});

const distDir = path.join(__dirname, 'dist');
if (fs.existsSync(distDir)) app.use(express.static(distDir));
app.get('/{*path}', (req, res, next) => {
  if (req.path.startsWith('/api/') || req.path.startsWith('/uploads/')) return next();
  const indexFile = path.join(distDir, 'index.html');
  if (fs.existsSync(indexFile)) return res.sendFile(indexFile);
  res.status(404).send('Build the frontend with npm run build.');
});

app.listen(port, '0.0.0.0', () => {
  console.log(`Abhinav Momos Palace server running on http://localhost:${port}`);
  const adminCount = db.prepare('select count(*) as count from admins').get().count;
  if (adminCount === 0) {
    console.log('No admin account configured. Run: npm run create-admin -- owner@example.com "StrongPassword"');
  }
});
