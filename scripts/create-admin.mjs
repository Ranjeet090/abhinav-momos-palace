import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { DatabaseSync } from 'node:sqlite';
import bcrypt from 'bcryptjs';

const [email, password] = process.argv.slice(2);
if (!email || !password) {
  console.error('Usage: npm run create-admin -- owner@example.com "StrongPassword123!"');
  process.exit(1);
}
if (!/^.+@.+\..+$/.test(email)) {
  console.error('Enter a valid email address.');
  process.exit(1);
}
if (password.length < 8) {
  console.error('Password must be at least 8 characters.');
  process.exit(1);
}

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const db = new DatabaseSync(path.join(__dirname, '..', 'data', 'restaurant.sqlite'));
db.exec(`
  create table if not exists admins (
    id integer primary key autoincrement,
    email text not null unique,
    password_hash text not null,
    is_primary integer not null default 0,
    created_at text not null default (datetime('now')),
    updated_at text not null default (datetime('now'))
  );
`);
const normalizedEmail = email.trim().toLowerCase();
const existing = db.prepare('select id, is_primary from admins where email = ?').get(normalizedEmail);
if (existing) {
  if (existing.is_primary) {
    console.error('The primary admin password is configured in .env. Edit PRIMARY_ADMIN_PASSWORD and restart the server.');
    process.exit(1);
  }
  db.prepare('update admins set password_hash = ?, updated_at = datetime(\'now\') where id = ?').run(
    bcrypt.hashSync(password, 12),
    existing.id
  );
  console.log(`Updated admin password for ${normalizedEmail}`);
} else {
  db.prepare('insert into admins (email, password_hash) values (?, ?)').run(
    normalizedEmail,
    bcrypt.hashSync(password, 12)
  );
  console.log(`Created admin account for ${normalizedEmail}`);
}
