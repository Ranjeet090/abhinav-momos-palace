import bcrypt from 'bcryptjs';
import pg from 'pg';

const { Pool } = pg;
const email = process.env.PRIMARY_ADMIN_EMAIL?.trim().toLowerCase();
const password = process.env.PRIMARY_ADMIN_PASSWORD;
const connectionString = process.env.NETLIFY_DB_URL || process.env.DATABASE_URL;

if (!email || !password) {
  throw new Error('Set PRIMARY_ADMIN_EMAIL and PRIMARY_ADMIN_PASSWORD before initializing the admin.');
}
if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
  throw new Error('PRIMARY_ADMIN_EMAIL must be a valid email address.');
}
if (password.length < 12) {
  throw new Error('PRIMARY_ADMIN_PASSWORD must be at least 12 characters.');
}
if (!connectionString) {
  throw new Error('Set NETLIFY_DB_URL to the target Netlify Database connection string.');
}

const pool = new Pool({ connectionString, max: 1 });
const client = await pool.connect();

try {
  await client.query('BEGIN');
  const primaryResult = await client.query(
    'SELECT id, email FROM admins WHERE is_primary = TRUE FOR UPDATE'
  );
  const existingResult = await client.query(
    'SELECT id, is_primary FROM admins WHERE email = $1 FOR UPDATE',
    [email]
  );
  const primary = primaryResult.rows[0];
  const existing = existingResult.rows[0];

  if (primary && primary.email !== email && existing) {
    throw new Error(
      'PRIMARY_ADMIN_EMAIL belongs to a non-primary account. Resolve the email conflict before changing the primary admin.'
    );
  }

  await client.query('UPDATE admins SET is_primary = FALSE WHERE is_primary = TRUE');
  const passwordHash = bcrypt.hashSync(password, 12);
  if (primary) {
    await client.query(
      `UPDATE admins SET email = $1, password_hash = $2, is_primary = TRUE,
         updated_at = to_char(now(), 'YYYY-MM-DD HH24:MI:SS')
       WHERE id = $3`,
      [email, passwordHash, primary.id]
    );
  } else if (existing) {
    await client.query(
      `UPDATE admins SET password_hash = $1, is_primary = TRUE,
         updated_at = to_char(now(), 'YYYY-MM-DD HH24:MI:SS')
       WHERE id = $2`,
      [passwordHash, existing.id]
    );
  } else {
    await client.query(
      'INSERT INTO admins (email, password_hash, is_primary) VALUES ($1, $2, TRUE)',
      [email, passwordHash]
    );
  }
  await client.query('COMMIT');
  console.log(`Primary admin initialized for ${email}.`);
} catch (error) {
  await client.query('ROLLBACK');
  throw error;
} finally {
  client.release();
  await pool.end();
}
