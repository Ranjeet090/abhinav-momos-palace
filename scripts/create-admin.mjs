import bcrypt from 'bcryptjs';
import pg from 'pg';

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

const connectionString = process.env.NETLIFY_DB_URL || process.env.DATABASE_URL;
if (!connectionString) {
  throw new Error('Set NETLIFY_DB_URL to the target Netlify Database connection string.');
}

const pool = new pg.Pool({ connectionString, max: 1 });
const normalizedEmail = email.trim().toLowerCase();
try {
  const result = await pool.query(
    `INSERT INTO admins (email, password_hash)
     VALUES ($1, $2)
     RETURNING id`,
    [normalizedEmail, bcrypt.hashSync(password, 12)]
  );
  console.log(`Created admin account for ${normalizedEmail} (id ${result.rows[0].id}).`);
} catch (error) {
  if (error.code === '23505') {
    throw new Error(`An admin account with ${normalizedEmail} already exists.`);
  }
  throw error;
} finally {
  await pool.end();
}
