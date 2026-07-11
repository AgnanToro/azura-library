import { existsSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import mysql from 'mysql2/promise';
import { cacheCover } from './cover.js';
import { hashPassword } from './password.js';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const seedPath = path.join(__dirname, 'data', 'seed.json');
const legacyDbPath = path.join(__dirname, 'data', 'db.json');
const DEFAULT_PASSWORD = 'azura123';

const databaseUrl = process.env.DATABASE_URL;

if (!databaseUrl) {
  throw new Error('DATABASE_URL is not configured.');
}

const pool = mysql.createPool({
  uri: databaseUrl,
  waitForConnections: true,
  connectionLimit: 10,
});

let initialized = false;

async function mergeLegacyJsonDatabase() {
  if (!existsSync(legacyDbPath)) {
    return;
  }

  const legacyContent = await readFile(legacyDbPath, 'utf8');
  const legacy = JSON.parse(legacyContent);
  const legacyCategories = Array.isArray(legacy.categories) ? legacy.categories : [];
  const legacyBooks = Array.isArray(legacy.books) ? legacy.books : [];

  for (const category of legacyCategories) {
    await pool.query(
      'INSERT IGNORE INTO categories (id, name) VALUES (?, ?)',
      [category.id, category.name],
    );
  }

  for (const book of legacyBooks) {
    await pool.query(
      `INSERT IGNORE INTO books
        (id, title, author, publication_date, publisher, number_of_pages, category_id, cover_url, description, isbn, content_data, content_name, content_type)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        book.id,
        book.title,
        book.author,
        book.publicationDate,
        book.publisher,
        book.numberOfPages,
        book.categoryId,
        book.coverUrl || '',
        book.description || '',
        book.isbn || '',
        book.contentData || '',
        book.contentName || '',
        book.contentType || '',
      ],
    );
  }
}

async function cacheExistingCovers() {
  const [rows] = await pool.query("SELECT id, cover_url AS coverUrl FROM books WHERE cover_url LIKE 'http%'");

  await Promise.all(rows.map(async (book) => {
    const cachedCover = await cacheCover(book.coverUrl, 5_000);

    if (cachedCover !== book.coverUrl) {
      await pool.query('UPDATE books SET cover_url = ? WHERE id = ?', [cachedCover, book.id]);
    }
  }));
}
async function ensureDatabase() {
  if (initialized) {
    return;
  }

  await pool.query(`
    CREATE TABLE IF NOT EXISTS users (
      id VARCHAR(191) PRIMARY KEY,
      name VARCHAR(255) NOT NULL,
      email VARCHAR(255) NOT NULL UNIQUE,
      role VARCHAR(32) NOT NULL,
      status VARCHAR(32) NOT NULL,
      last_login VARCHAR(255) NOT NULL,
      password_hash VARCHAR(255) NULL
    )
  `);

  await pool.query('ALTER TABLE books MODIFY COLUMN cover_url MEDIUMTEXT NULL');
  for (const statement of [
    'ALTER TABLE books ADD COLUMN content_data MEDIUMTEXT NULL',
    'ALTER TABLE books ADD COLUMN content_name VARCHAR(255) NULL',
    'ALTER TABLE books ADD COLUMN content_type VARCHAR(100) NULL',
  ]) {
    try {
      await pool.query(statement);
    } catch (error) {
      if (error.code !== 'ER_DUP_FIELDNAME') throw error;
    }
  }

  try {
    await pool.query('ALTER TABLE users ADD COLUMN password_hash VARCHAR(255) NULL');
  } catch (error) {
    if (error.code !== 'ER_DUP_FIELDNAME') {
      throw error;
    }
  }

  await pool.query(`
    CREATE TABLE IF NOT EXISTS categories (
      id VARCHAR(191) PRIMARY KEY,
      name VARCHAR(255) NOT NULL UNIQUE
    )
  `);

  await pool.query(`
    CREATE TABLE IF NOT EXISTS favorites (
      user_id VARCHAR(191) NOT NULL,
      book_id VARCHAR(191) NOT NULL,
      created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
      PRIMARY KEY (user_id, book_id),
      CONSTRAINT fk_favorites_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
      CONSTRAINT fk_favorites_book FOREIGN KEY (book_id) REFERENCES books(id) ON DELETE CASCADE
    )
  `);

  await pool.query(`
    CREATE TABLE IF NOT EXISTS user_settings (
      user_id VARCHAR(191) PRIMARY KEY,
      email_notifications TINYINT(1) NOT NULL DEFAULT 1,
      compact_mode TINYINT(1) NOT NULL DEFAULT 0,
      updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      CONSTRAINT fk_settings_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    )
  `);

  await pool.query(`
    CREATE TABLE IF NOT EXISTS books (
      id VARCHAR(191) PRIMARY KEY,
      title VARCHAR(255) NOT NULL,
      author VARCHAR(255) NOT NULL,
      publication_date DATE NOT NULL,
      publisher VARCHAR(255) NOT NULL,
      number_of_pages INT NOT NULL,
      category_id VARCHAR(191) NOT NULL,
      cover_url TEXT NULL,
      description TEXT NULL,
      isbn VARCHAR(64) NULL,
      CONSTRAINT fk_books_category
        FOREIGN KEY (category_id) REFERENCES categories(id)
        ON DELETE CASCADE
        ON UPDATE CASCADE
    )
  `);

  const [[{ totalUsers }]] = await pool.query('SELECT COUNT(*) AS totalUsers FROM users');
  const [[{ totalCategories }]] = await pool.query('SELECT COUNT(*) AS totalCategories FROM categories');
  const [[{ totalBooks }]] = await pool.query('SELECT COUNT(*) AS totalBooks FROM books');

  const seedContent = await readFile(seedPath, 'utf8');
  const seed = JSON.parse(seedContent);

  if (Number(totalUsers) === 0) {
    const defaultPasswordHash = await hashPassword(DEFAULT_PASSWORD);

    if (Array.isArray(seed.users) && seed.users.length > 0) {
      await pool.query(
        'INSERT INTO users (id, name, email, role, status, last_login, password_hash) VALUES ?',
        [seed.users.map((user) => [user.id, user.name, user.email, user.role, user.status, user.lastLogin || 'Belum pernah login', defaultPasswordHash])],
      );
    }
  }

  const defaultPasswordHash = await hashPassword(DEFAULT_PASSWORD);
  await pool.query('UPDATE users SET password_hash = ? WHERE password_hash IS NULL OR password_hash = \'\'', [defaultPasswordHash]);

  if (Number(totalCategories) === 0) {
    if (Array.isArray(seed.categories) && seed.categories.length > 0) {
      await pool.query(
        'INSERT INTO categories (id, name) VALUES ?',
        [seed.categories.map((category) => [category.id, category.name])],
      );
    }
  }

  if (Number(totalBooks) === 0) {
    if (Array.isArray(seed.books) && seed.books.length > 0) {
      await pool.query(
        `INSERT INTO books
          (id, title, author, publication_date, publisher, number_of_pages, category_id, cover_url, description, isbn, content_data, content_name, content_type)
         VALUES ?`,
        [seed.books.map((book) => [
          book.id,
          book.title,
          book.author,
          book.publicationDate,
          book.publisher,
          book.numberOfPages,
          book.categoryId,
          book.coverUrl || '',
          book.description || '',
          book.isbn || '',
          book.contentData || '',
          book.contentName || '',
          book.contentType || '',
        ])],
      );
    }
  }

  await mergeLegacyJsonDatabase();
  await cacheExistingCovers();

  initialized = true;
}

function mapCategory(row) {
  return {
    id: row.id,
    name: row.name,
  };
}

function mapUser(row) {
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    role: row.role,
    status: row.status,
    lastLogin: row.lastLogin,
    passwordHash: row.passwordHash || '',
  };
}

function mapBook(row) {
  return {
    id: row.id,
    title: row.title,
    author: row.author,
    publicationDate: row.publicationDate instanceof Date
      ? row.publicationDate.toISOString().slice(0, 10)
      : String(row.publicationDate),
    publisher: row.publisher,
    numberOfPages: row.numberOfPages,
    categoryId: row.categoryId,
    coverUrl: row.coverUrl || '',
    description: row.description || '',
    isbn: row.isbn || '',
    contentData: row.contentData || '',
    contentName: row.contentName || '',
    contentType: row.contentType || '',
  };
}

export async function readDatabase() {
  await ensureDatabase();

  const [userRows] = await pool.query(`
    SELECT
      id,
      name,
      email,
      role,
      status,
      last_login AS lastLogin,
      password_hash AS passwordHash
    FROM users
    ORDER BY name ASC
  `);
  const [categoryRows] = await pool.query('SELECT id, name FROM categories ORDER BY name ASC');
  const [bookRows] = await pool.query(`
    SELECT
      id,
      title,
      author,
      publication_date AS publicationDate,
      publisher,
      number_of_pages AS numberOfPages,
      category_id AS categoryId,
      cover_url AS coverUrl,
      description,
      isbn,
      content_data AS contentData,
      content_name AS contentName,
      content_type AS contentType
    FROM books
    ORDER BY title ASC
  `);

  return {
    users: userRows.map(mapUser),
    categories: categoryRows.map(mapCategory),
    books: bookRows.map(mapBook),
  };
}

export async function writeDatabase(data) {
  await ensureDatabase();

  const defaultPasswordHash = await hashPassword(DEFAULT_PASSWORD);

  const connection = await pool.getConnection();

  try {
    await connection.beginTransaction();
    const [favoriteRows] = await connection.query('SELECT user_id AS userId, book_id AS bookId FROM favorites');
    const [settingsRows] = await connection.query('SELECT user_id AS userId, email_notifications AS emailNotifications, compact_mode AS compactMode FROM user_settings');
    await connection.query('DELETE FROM books');
    await connection.query('DELETE FROM categories');
    await connection.query('DELETE FROM users');

    if (Array.isArray(data.users) && data.users.length > 0) {
      await connection.query(
        'INSERT INTO users (id, name, email, role, status, last_login, password_hash) VALUES ?',
        [data.users.map((user) => [
          user.id,
          user.name,
          user.email,
          user.role,
          user.status || 'active',
          user.lastLogin || 'Belum pernah login',
          user.passwordHash || defaultPasswordHash,
        ])],
      );
    }

    if (Array.isArray(data.categories) && data.categories.length > 0) {
      await connection.query(
        'INSERT INTO categories (id, name) VALUES ?',
        [data.categories.map((category) => [category.id, category.name])],
      );
    }

    if (Array.isArray(data.books) && data.books.length > 0) {
      await connection.query(
        `INSERT INTO books
          (id, title, author, publication_date, publisher, number_of_pages, category_id, cover_url, description, isbn, content_data, content_name, content_type)
         VALUES ?`,
        [data.books.map((book) => [
          book.id,
          book.title,
          book.author,
          book.publicationDate,
          book.publisher,
          book.numberOfPages,
          book.categoryId,
          book.coverUrl || '',
          book.description || '',
          book.isbn || '',
          book.contentData || '',
          book.contentName || '',
          book.contentType || '',
        ])],
      );
    }

    const currentUserIds = new Set((data.users || []).map((user) => user.id));
    const currentBookIds = new Set((data.books || []).map((book) => book.id));
    const validFavorites = favoriteRows.filter((row) => currentUserIds.has(row.userId) && currentBookIds.has(row.bookId));
    const validSettings = settingsRows.filter((row) => currentUserIds.has(row.userId));
    if (validFavorites.length > 0) {
      await connection.query('INSERT IGNORE INTO favorites (user_id, book_id) VALUES ?', [validFavorites.map((row) => [row.userId, row.bookId])]);
    }
    if (validSettings.length > 0) {
      await connection.query('INSERT INTO user_settings (user_id, email_notifications, compact_mode) VALUES ? ON DUPLICATE KEY UPDATE email_notifications = VALUES(email_notifications), compact_mode = VALUES(compact_mode)', [validSettings.map((row) => [row.userId, row.emailNotifications, row.compactMode])]);
    }
    await connection.commit();
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}

export async function getFavoriteBookIds(userId) {
  await ensureDatabase();
  const [rows] = await pool.query('SELECT book_id AS bookId FROM favorites WHERE user_id = ? ORDER BY created_at DESC', [userId]);
  return rows.map((row) => row.bookId);
}

export async function setFavoriteBook(userId, bookId, isFavorite) {
  await ensureDatabase();
  if (isFavorite) {
    await pool.query('INSERT IGNORE INTO favorites (user_id, book_id) VALUES (?, ?)', [userId, bookId]);
  } else {
    await pool.query('DELETE FROM favorites WHERE user_id = ? AND book_id = ?', [userId, bookId]);
  }
}

export async function getUserSettings(userId) {
  await ensureDatabase();
  await pool.query('INSERT IGNORE INTO user_settings (user_id) VALUES (?)', [userId]);
  const [rows] = await pool.query('SELECT email_notifications AS emailNotifications, compact_mode AS compactMode FROM user_settings WHERE user_id = ?', [userId]);
  const settings = rows[0];
  return settings
    ? { emailNotifications: Boolean(settings.emailNotifications), compactMode: Boolean(settings.compactMode) }
    : { emailNotifications: true, compactMode: false };
}

export async function updateUserSettings(userId, settings) {
  await ensureDatabase();
  const emailNotifications = settings.emailNotifications ? 1 : 0;
  const compactMode = settings.compactMode ? 1 : 0;
  await pool.query(
    `INSERT INTO user_settings (user_id, email_notifications, compact_mode)
     VALUES (?, ?, ?)
     ON DUPLICATE KEY UPDATE email_notifications = VALUES(email_notifications), compact_mode = VALUES(compact_mode)`,
    [userId, emailNotifications, compactMode],
  );
  return { emailNotifications: Boolean(emailNotifications), compactMode: Boolean(compactMode) };
}