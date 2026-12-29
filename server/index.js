import "dotenv/config";
import express from "express";
import {
  createHash,
  randomBytes,
  scrypt as scryptCallback,
  timingSafeEqual,
} from "node:crypto";
import { mkdir } from "node:fs/promises";
import { DatabaseSync } from "node:sqlite";
import { promisify } from "node:util";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import seedBooks from "./seed-books.json" with { type: "json" };

const scrypt = promisify(scryptCallback);
const serverDirectory = dirname(fileURLToPath(import.meta.url));
const projectDirectory = join(serverDirectory, "..");
const databasePath = process.env.DATABASE_PATH
  ? resolve(process.env.DATABASE_PATH)
  : join(serverDirectory, "data", "library.sqlite");
const sessionCookie = "ruangbaca_session";
const sessionDuration = 7 * 24 * 60 * 60 * 1000;
const allowedColors = new Set(["coral", "blue", "sage", "yellow", "lilac", "orange", "mint", "cream"]);
const adminEmail = process.env.ADMIN_EMAIL?.trim().toLowerCase();
const adminPassword = process.env.ADMIN_PASSWORD;

if (
  !adminEmail
  || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(adminEmail)
  || !adminPassword
  || adminPassword.length < 16
) {
  throw new Error("Set ADMIN_EMAIL and an ADMIN_PASSWORD with at least 16 characters in .env.");
}

await mkdir(dirname(databasePath), { recursive: true });

const database = new DatabaseSync(databasePath);
database.exec(`
  PRAGMA foreign_keys = ON;
  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    email TEXT NOT NULL UNIQUE COLLATE NOCASE,
    name TEXT NOT NULL,
    password_salt TEXT NOT NULL,
    password_hash TEXT NOT NULL,
    role TEXT NOT NULL CHECK (role IN ('member', 'admin')),
    created_at TEXT NOT NULL
  );
  CREATE TABLE IF NOT EXISTS books (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    title TEXT NOT NULL,
    author TEXT NOT NULL,
    category TEXT NOT NULL,
    year INTEGER NOT NULL,
    rating REAL NOT NULL DEFAULT 4.5,
    color TEXT NOT NULL DEFAULT 'sage',
    cover_title TEXT NOT NULL,
    cover_subtitle TEXT NOT NULL,
    note TEXT NOT NULL DEFAULT '',
    total_copies INTEGER NOT NULL DEFAULT 1,
    tag TEXT NOT NULL DEFAULT '',
    is_active INTEGER NOT NULL DEFAULT 1
  );
  CREATE TABLE IF NOT EXISTS loans (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL REFERENCES users(id),
    book_id INTEGER NOT NULL REFERENCES books(id),
    borrowed_at TEXT NOT NULL,
    due_at TEXT NOT NULL,
    returned_at TEXT
  );
  CREATE UNIQUE INDEX IF NOT EXISTS one_active_copy_per_reader
    ON loans(user_id, book_id) WHERE returned_at IS NULL;
  CREATE INDEX IF NOT EXISTS loans_by_book_status ON loans(book_id, returned_at);
  CREATE TABLE IF NOT EXISTS sessions (
    token_hash TEXT PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    expires_at INTEGER NOT NULL
  );
`);

const countBooks = database.prepare("SELECT COUNT(*) AS count FROM books").get().count;
if (countBooks === 0) {
  const insertBook = database.prepare(`
    INSERT INTO books (id, title, author, category, year, rating, color, cover_title, cover_subtitle, note, total_copies, tag)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);
  for (const book of seedBooks) {
    insertBook.run(
      book.id,
      book.title,
      book.author,
      book.category,
      book.year,
      book.rating,
      book.color,
      book.coverTitle,
      book.coverSubtitle,
      book.note,
      book.totalCopies,
      book.tag,
    );
  }
}

const adminSalt = randomBytes(16).toString("hex");
const adminHash = (await scrypt(adminPassword, adminSalt, 64)).toString("hex");
database.prepare(`
  INSERT INTO users (email, name, password_salt, password_hash, role, created_at)
  VALUES (?, 'Administrator', ?, ?, 'admin', ?)
  ON CONFLICT(email) DO UPDATE SET
    name = 'Administrator',
    password_salt = excluded.password_salt,
    password_hash = excluded.password_hash,
    role = 'admin'
`).run(adminEmail, adminSalt, adminHash, new Date().toISOString());

const app = express();
const failedLogins = new Map();
const port = Number(process.env.PORT || 3001);

app.disable("x-powered-by");
app.use((request, response, next) => {
  response.setHeader("X-Content-Type-Options", "nosniff");
  response.setHeader("X-Frame-Options", "DENY");
  response.setHeader("Referrer-Policy", "same-origin");
  next();
});
app.use(express.json({ limit: "32kb" }));

function hashToken(token) {
  return createHash("sha256").update(token).digest("hex");
}

function publicUser(user) {
  return { id: user.id, email: user.email, name: user.name, role: user.role };
}

function cookieValue(request) {
  const cookies = request.headers.cookie?.split(";") || [];
  const entry = cookies.find((cookie) => cookie.trim().startsWith(`${sessionCookie}=`));
  return entry ? decodeURIComponent(entry.trim().slice(sessionCookie.length + 1)) : "";
}

function setSessionCookie(response, token) {
  const secure = process.env.NODE_ENV === "production" ? "; Secure" : "";
  response.setHeader(
    "Set-Cookie",
    `${sessionCookie}=${encodeURIComponent(token)}; HttpOnly; SameSite=Strict; Path=/; Max-Age=${sessionDuration / 1000}${secure}`,
  );
}

function clearSessionCookie(response) {
  const secure = process.env.NODE_ENV === "production" ? "; Secure" : "";
  response.setHeader("Set-Cookie", `${sessionCookie}=; HttpOnly; SameSite=Strict; Path=/; Max-Age=0${secure}`);
}

function findSession(request) {
  const token = cookieValue(request);
  if (!token) return null;
  return database.prepare(`
    SELECT users.id, users.email, users.name, users.role, sessions.token_hash
    FROM sessions
    JOIN users ON users.id = sessions.user_id
    WHERE sessions.token_hash = ? AND sessions.expires_at > ?
  `).get(hashToken(token), Date.now());
}

function requireAuth(request, response, next) {
  const user = findSession(request);
  if (!user) return response.status(401).json({ error: "Silakan masuk terlebih dahulu." });
  request.user = user;
  next();
}

function requireAdmin(request, response, next) {
  if (request.user?.role !== "admin") {
    return response.status(403).json({ error: "Akses hanya untuk admin." });
  }
  next();
}

function authLimiter(request, response, next) {
  const key = request.ip || "unknown";
  const attempt = failedLogins.get(key);
  if (attempt && attempt.blockedUntil > Date.now()) {
    return response.status(429).json({ error: "Terlalu banyak percobaan. Coba lagi dalam 15 menit." });
  }
  request.authAttemptKey = key;
  next();
}

function recordFailedLogin(key) {
  const current = failedLogins.get(key);
  const recent = current && current.windowStartedAt > Date.now() - 15 * 60 * 1000
    ? current
    : { count: 0, windowStartedAt: Date.now(), blockedUntil: 0 };
  recent.count += 1;
  if (recent.count >= 10) recent.blockedUntil = Date.now() + 15 * 60 * 1000;
  failedLogins.set(key, recent);
}

async function passwordMatches(password, salt, expectedHash) {
  const actualHash = await scrypt(password, salt, 64);
  const expected = Buffer.from(expectedHash, "hex");
  return actualHash.length === expected.length && timingSafeEqual(actualHash, expected);
}

function issueSession(response, user) {
  const token = randomBytes(32).toString("hex");
  database.prepare("DELETE FROM sessions WHERE expires_at <= ?").run(Date.now());
  database.prepare("INSERT INTO sessions (token_hash, user_id, expires_at) VALUES (?, ?, ?)").run(
    hashToken(token),
    user.id,
    Date.now() + sessionDuration,
  );
  setSessionCookie(response, token);
  return publicUser(user);
}

function readBook(row) {
  return {
    id: Number(row.id),
    title: row.title,
    author: row.author,
    category: row.category,
    year: Number(row.year),
    rating: Number(row.rating).toFixed(1),
    color: row.color,
    coverTitle: row.cover_title,
    coverSubtitle: row.cover_subtitle,
    note: row.note,
    available: Boolean(row.available),
    activeLoans: Number(row.active_loans || 0),
    totalCopies: Number(row.total_copies),
    tag: row.tag,
    isActive: Boolean(row.is_active),
  };
}

const bookColumns = `
  books.*,
  (SELECT COUNT(*) FROM loans WHERE loans.book_id = books.id AND loans.returned_at IS NULL) AS active_loans,
  (books.total_copies > COALESCE((
    SELECT COUNT(*) FROM loans WHERE loans.book_id = books.id AND loans.returned_at IS NULL
  ), 0)) AS available
`;

function validateBook(body) {
  const title = String(body.title || "").trim();
  const author = String(body.author || "").trim();
  const category = String(body.category || "").trim();
  const year = Number(body.year);
  const rating = Number(body.rating ?? 4.5);
  const totalCopies = Number(body.totalCopies);
  const color = String(body.color || "sage");
  const tag = String(body.tag || "").trim();
  const note = String(body.note || "").trim();
  if (!title || title.length > 160) throw new Error("Judul wajib diisi (maksimal 160 karakter).");
  if (!author || author.length > 120) throw new Error("Penulis wajib diisi (maksimal 120 karakter).");
  if (!category || category.length > 80) throw new Error("Kategori wajib diisi.");
  if (!Number.isInteger(year) || year < 0 || year > new Date().getFullYear() + 1) throw new Error("Tahun terbit tidak valid.");
  if (!Number.isFinite(rating) || rating < 0 || rating > 5) throw new Error("Rating harus antara 0 sampai 5.");
  if (!Number.isInteger(totalCopies) || totalCopies < 0 || totalCopies > 10000) throw new Error("Jumlah buku harus berupa bilangan bulat 0 sampai 10.000.");
  if (!allowedColors.has(color)) throw new Error("Warna sampul tidak valid.");
  return {
    title,
    author,
    category,
    year,
    rating,
    totalCopies,
    color,
    coverTitle: String(body.coverTitle || title.toUpperCase()).trim().slice(0, 100),
    coverSubtitle: String(body.coverSubtitle || author.toUpperCase()).trim().slice(0, 100),
    note: note.slice(0, 1000),
    tag: tag.slice(0, 80),
  };
}

app.get("/api/health", (request, response) => response.json({ status: "ok" }));

app.get("/api/books", (request, response) => {
  const rows = database.prepare(`SELECT ${bookColumns} FROM books WHERE books.is_active = 1 ORDER BY books.id DESC`).all();
  response.json({ books: rows.map(readBook) });
});

app.post("/api/auth/register", authLimiter, async (request, response) => {
  const email = String(request.body.email || "").trim().toLowerCase();
  const name = String(request.body.name || "").trim();
  const password = String(request.body.password || "");
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254) {
    return response.status(400).json({ error: "Alamat email tidak valid." });
  }
  if (password.length < 8 || password.length > 256) {
    return response.status(400).json({ error: "Kata sandi harus memiliki 8 sampai 256 karakter." });
  }
  if (email === adminEmail) {
    return response.status(409).json({ error: "Email ini sudah digunakan." });
  }
  const userName = name || email.split("@")[0];
  if (userName.length > 80) return response.status(400).json({ error: "Nama terlalu panjang." });
  const salt = randomBytes(16).toString("hex");
  const passwordHash = (await scrypt(password, salt, 64)).toString("hex");
  try {
    const result = database.prepare(`
      INSERT INTO users (email, name, password_salt, password_hash, role, created_at)
      VALUES (?, ?, ?, ?, 'member', ?)
    `).run(email, userName, salt, passwordHash, new Date().toISOString());
    const user = database.prepare("SELECT id, email, name, role FROM users WHERE id = ?").get(result.lastInsertRowid);
    response.status(201).json({ user: issueSession(response, user) });
  } catch (error) {
    if (error.code === "ERR_SQLITE_CONSTRAINT_UNIQUE") {
      return response.status(409).json({ error: "Email sudah terdaftar." });
    }
    throw error;
  }
});

app.post("/api/auth/login", authLimiter, async (request, response) => {
  const email = String(request.body.email || "").trim().toLowerCase();
  const password = String(request.body.password || "");
  const user = database.prepare("SELECT * FROM users WHERE email = ?").get(email);
  const valid = user && password.length <= 256
    ? await passwordMatches(password, user.password_salt, user.password_hash)
    : false;
  if (!valid) {
    recordFailedLogin(request.authAttemptKey);
    return response.status(401).json({ error: "Email atau kata sandi salah." });
  }
  failedLogins.delete(request.authAttemptKey);
  response.json({ user: issueSession(response, user) });
});

app.get("/api/auth/me", (request, response) => {
  const user = findSession(request);
  response.json({ user: user ? publicUser(user) : null });
});

app.post("/api/auth/logout", (request, response) => {
  const token = cookieValue(request);
  if (token) database.prepare("DELETE FROM sessions WHERE token_hash = ?").run(hashToken(token));
  clearSessionCookie(response);
  response.json({ ok: true });
});

app.get("/api/loans", requireAuth, (request, response) => {
  const rows = database.prepare(`
    SELECT loans.id AS loan_id, loans.book_id, loans.borrowed_at, loans.due_at, ${bookColumns}
    FROM loans JOIN books ON books.id = loans.book_id
    WHERE loans.user_id = ? AND loans.returned_at IS NULL
    ORDER BY loans.due_at
  `).all(request.user.id);
  response.json({
    loans: rows.map((row) => ({
      ...readBook(row),
      bookId: Number(row.book_id),
      loanId: Number(row.loan_id),
      borrowedAt: row.borrowed_at,
      dueAt: row.due_at,
    })),
  });
});

app.post("/api/loans", requireAuth, (request, response) => {
  const bookId = Number(request.body.bookId);
  if (!Number.isInteger(bookId)) return response.status(400).json({ error: "Buku tidak valid." });
  const book = database.prepare("SELECT id, total_copies, is_active FROM books WHERE id = ?").get(bookId);
  if (!book || !book.is_active) return response.status(404).json({ error: "Buku tidak ditemukan." });
  const alreadyBorrowed = database.prepare(`
    SELECT id FROM loans WHERE user_id = ? AND book_id = ? AND returned_at IS NULL
  `).get(request.user.id, bookId);
  if (alreadyBorrowed) return response.status(409).json({ error: "Buku ini sudah ada di daftar pinjamanmu." });
  const activeLoans = database.prepare("SELECT COUNT(*) AS count FROM loans WHERE user_id = ? AND returned_at IS NULL").get(request.user.id).count;
  if (activeLoans >= 5) return response.status(409).json({ error: "Batas maksimal pinjaman adalah 5 buku." });
  const activeCopies = database.prepare("SELECT COUNT(*) AS count FROM loans WHERE book_id = ? AND returned_at IS NULL").get(bookId).count;
  if (activeCopies >= book.total_copies) return response.status(409).json({ error: "Buku sedang tidak tersedia." });
  const borrowedAt = new Date();
  const dueAt = new Date(borrowedAt.getTime() + 14 * 24 * 60 * 60 * 1000);
  database.prepare(`
    INSERT INTO loans (user_id, book_id, borrowed_at, due_at) VALUES (?, ?, ?, ?)
  `).run(request.user.id, bookId, borrowedAt.toISOString(), dueAt.toISOString());
  response.status(201).json({ ok: true, dueAt: dueAt.toISOString() });
});

app.delete("/api/loans/:id", requireAuth, (request, response) => {
  const loanId = Number(request.params.id);
  const loan = database.prepare("SELECT id FROM loans WHERE id = ? AND user_id = ? AND returned_at IS NULL").get(loanId, request.user.id);
  if (!loan) return response.status(404).json({ error: "Pinjaman aktif tidak ditemukan." });
  database.prepare("UPDATE loans SET returned_at = ? WHERE id = ?").run(new Date().toISOString(), loanId);
  response.json({ ok: true });
});

app.get("/api/admin/summary", requireAuth, requireAdmin, (request, response) => {
  const booksCount = database.prepare("SELECT COUNT(*) AS count FROM books WHERE is_active = 1").get().count;
  const memberCount = database.prepare("SELECT COUNT(*) AS count FROM users WHERE role = 'member'").get().count;
  const loanCount = database.prepare("SELECT COUNT(*) AS count FROM loans WHERE returned_at IS NULL").get().count;
  response.json({ books: booksCount, members: memberCount, loans: loanCount });
});

app.get("/api/admin/books", requireAuth, requireAdmin, (request, response) => {
  const rows = database.prepare(`SELECT ${bookColumns} FROM books ORDER BY books.id DESC`).all();
  response.json({ books: rows.map(readBook) });
});

app.post("/api/admin/books", requireAuth, requireAdmin, (request, response) => {
  let book;
  try {
    book = validateBook(request.body);
  } catch (error) {
    return response.status(400).json({ error: error.message });
  }
  const result = database.prepare(`
    INSERT INTO books (title, author, category, year, rating, color, cover_title, cover_subtitle, note, total_copies, tag)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(book.title, book.author, book.category, book.year, book.rating, book.color, book.coverTitle, book.coverSubtitle, book.note, book.totalCopies, book.tag);
  const row = database.prepare(`SELECT ${bookColumns} FROM books WHERE books.id = ?`).get(result.lastInsertRowid);
  response.status(201).json({ book: readBook(row) });
});

app.put("/api/admin/books/:id", requireAuth, requireAdmin, (request, response) => {
  const id = Number(request.params.id);
  let book;
  try {
    book = validateBook(request.body);
  } catch (error) {
    return response.status(400).json({ error: error.message });
  }
  const activeLoans = database.prepare("SELECT COUNT(*) AS count FROM loans WHERE book_id = ? AND returned_at IS NULL").get(id).count;
  if (book.totalCopies < activeLoans) {
    return response.status(409).json({ error: "Jumlah eksemplar tidak boleh lebih sedikit dari pinjaman aktif." });
  }
  const result = database.prepare(`
    UPDATE books SET title = ?, author = ?, category = ?, year = ?, rating = ?, color = ?,
      cover_title = ?, cover_subtitle = ?, note = ?, total_copies = ?, tag = ?, is_active = ?
    WHERE id = ?
  `).run(book.title, book.author, book.category, book.year, book.rating, book.color, book.coverTitle, book.coverSubtitle, book.note, book.totalCopies, book.tag, request.body.isActive === false ? 0 : 1, id);
  if (result.changes === 0) return response.status(404).json({ error: "Buku tidak ditemukan." });
  const row = database.prepare(`SELECT ${bookColumns} FROM books WHERE books.id = ?`).get(id);
  response.json({ book: readBook(row) });
});

app.delete("/api/admin/books/:id", requireAuth, requireAdmin, (request, response) => {
  const id = Number(request.params.id);
  const result = database.prepare("UPDATE books SET is_active = 0 WHERE id = ? AND is_active = 1").run(id);
  if (result.changes === 0) return response.status(404).json({ error: "Buku aktif tidak ditemukan." });
  response.json({ ok: true });
});

app.get("/api/admin/loans", requireAuth, requireAdmin, (request, response) => {
  const rows = database.prepare(`
    SELECT loans.id AS loan_id, loans.book_id, loans.borrowed_at, loans.due_at, loans.returned_at,
      books.title, books.author, users.name AS member_name, users.email AS member_email
    FROM loans
    JOIN books ON books.id = loans.book_id
    JOIN users ON users.id = loans.user_id
    ORDER BY loans.returned_at IS NULL DESC, loans.due_at ASC
  `).all();
  response.json({
    loans: rows.map((row) => ({
      id: Number(row.loan_id),
      bookId: Number(row.book_id),
      title: row.title,
      author: row.author,
      memberName: row.member_name,
      memberEmail: row.member_email,
      borrowedAt: row.borrowed_at,
      dueAt: row.due_at,
      returnedAt: row.returned_at,
    })),
  });
});

app.patch("/api/admin/loans/:id/return", requireAuth, requireAdmin, (request, response) => {
  const result = database.prepare("UPDATE loans SET returned_at = ? WHERE id = ? AND returned_at IS NULL").run(new Date().toISOString(), Number(request.params.id));
  if (result.changes === 0) return response.status(404).json({ error: "Pinjaman aktif tidak ditemukan." });
  response.json({ ok: true });
});

app.use("/api", (request, response) => response.status(404).json({ error: "Endpoint tidak ditemukan." }));

const builtIndex = join(projectDirectory, "dist", "index.html");
app.use(express.static(join(projectDirectory, "dist")));
app.get(/.*/, (request, response, next) => {
  if (request.method !== "GET") return next();
  response.sendFile(builtIndex, (error) => {
    if (error) next(error);
  });
});

app.use((error, request, response, next) => {
  console.error(error);
  if (response.headersSent) return next(error);
  response.status(500).json({ error: "Terjadi kesalahan pada server." });
});

app.listen(port, "127.0.0.1", () => {
  console.log(`Ruang Baca API listening on http://127.0.0.1:${port}`);
});
