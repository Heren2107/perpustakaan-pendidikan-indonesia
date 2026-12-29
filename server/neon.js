import "dotenv/config";
import express from "express";
import { neon } from "@neondatabase/serverless";
import {
  createHash,
  randomBytes,
  scrypt as scryptCallback,
  timingSafeEqual,
} from "node:crypto";
import { promisify } from "node:util";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const scrypt = promisify(scryptCallback);
const sql = neon(process.env.DATABASE_URL);
const app = express();
const port = Number(process.env.PORT || 3001);
const sessionCookie = "ppi_session";
const sessionDuration = 7 * 24 * 60 * 60 * 1000;
const failedLogins = new Map();
const projectDirectory = join(dirname(fileURLToPath(import.meta.url)), "..");

app.disable("x-powered-by");
app.use(express.json({ limit: "32kb" }));
app.use((request, response, next) => {
  response.setHeader("X-Content-Type-Options", "nosniff");
  response.setHeader("X-Frame-Options", "DENY");
  response.setHeader("Referrer-Policy", "same-origin");
  next();
});

async function query(text, params = []) {
  const result = await sql.query(text, params);
  return Array.isArray(result) ? result : result.rows || [];
}

function hashToken(token) {
  return createHash("sha256").update(token).digest("hex");
}

function cookieValue(request) {
  const entry = request.headers.cookie?.split(";").find((item) => item.trim().startsWith(`${sessionCookie}=`));
  return entry ? decodeURIComponent(entry.trim().slice(sessionCookie.length + 1)) : "";
}

function setSessionCookie(response, token) {
  const secure = process.env.NODE_ENV === "production" ? "; Secure" : "";
  response.setHeader("Set-Cookie", `${sessionCookie}=${encodeURIComponent(token)}; HttpOnly; SameSite=Strict; Path=/; Max-Age=${sessionDuration / 1000}${secure}`);
}

function clearSessionCookie(response) {
  const secure = process.env.NODE_ENV === "production" ? "; Secure" : "";
  response.setHeader("Set-Cookie", `${sessionCookie}=; HttpOnly; SameSite=Strict; Path=/; Max-Age=0${secure}`);
}

async function passwordHash(password, salt) {
  return (await scrypt(password, salt, 64)).toString("hex");
}

async function passwordMatches(password, salt, expectedHash) {
  const actual = await scrypt(password, salt, 64);
  const expected = Buffer.from(expectedHash, "hex");
  return actual.length === expected.length && timingSafeEqual(actual, expected);
}

async function findSession(request) {
  const token = cookieValue(request);
  if (!token) return null;
  const rows = await query(`
    SELECT u.id, u.email, u.name, u.nim, u.role
    FROM sessions s JOIN users u ON u.id = s.user_id
    WHERE s.token_hash = $1 AND s.expires_at > $2
  `, [hashToken(token), Date.now()]);
  return rows[0] || null;
}

async function requireAuth(request, response, next) {
  const user = await findSession(request);
  if (!user) return response.status(401).json({ error: "Silakan masuk terlebih dahulu." });
  request.user = user;
  next();
}

function requireAdmin(request, response, next) {
  if (request.user?.role !== "admin") return response.status(403).json({ error: "Akses hanya untuk admin." });
  next();
}

async function issueSession(response, user) {
  const token = randomBytes(32).toString("hex");
  await query("DELETE FROM sessions WHERE expires_at <= $1", [Date.now()]);
  await query("INSERT INTO sessions (token_hash,user_id,expires_at) VALUES ($1,$2,$3)", [hashToken(token), user.id, Date.now() + sessionDuration]);
  setSessionCookie(response, token);
  return { id: user.id, email: user.email, name: user.name, nim: user.nim, role: user.role };
}

function authLimiter(request, response, next) {
  const attempt = failedLogins.get(request.ip || "unknown");
  if (attempt?.blockedUntil > Date.now()) return response.status(429).json({ error: "Terlalu banyak percobaan. Coba lagi dalam 15 menit." });
  request.authAttemptKey = request.ip || "unknown";
  next();
}

function recordFailedLogin(key) {
  const current = failedLogins.get(key);
  const recent = current && current.windowStartedAt > Date.now() - 15 * 60 * 1000 ? current : { count: 0, windowStartedAt: Date.now(), blockedUntil: 0 };
  recent.count += 1;
  if (recent.count >= 10) recent.blockedUntil = Date.now() + 15 * 60 * 1000;
  failedLogins.set(key, recent);
}

const seedBooks = [
  ["Laskar Pelangi", "Andrea Hirata", "Fiksi", 2005, 4.9, "9789793062792", "Bentang Pustaka", "RAK F-01", 5, "Kisah sepuluh anak dari keluarga miskin di Belitung yang berjuang menuntut ilmu.", "coral", "Terpopuler"],
  ["Filosofi Teras", "Henry Manampiring", "Pendidikan", 2018, 4.8, "9786024125189", "Kompas", "RAK P-12", 3, "Panduan praktis menerapkan filsafat Stoik untuk menghadapi kecemasan.", "navy", "Pilihan"],
  ["Bumi Manusia", "Pramoedya Ananta Toer", "Sejarah", 1980, 4.9, "9789799731232", "Hasta Mitra", "RAK S-04", 0, "Novel sejarah tentang cinta, penjajahan, pendidikan, dan pergulatan manusia.", "gold", "Klasik"],
  ["Atomic Habits", "James Clear", "Pendidikan", 2018, 4.8, "9780735211292", "Penguin Random House", "RAK P-18", 4, "Cara kecil yang konsisten dapat menghasilkan perubahan luar biasa.", "cream", "Baru"],
  ["Sapiens", "Yuval Noah Harari", "Sejarah", 2011, 4.7, "9780062316097", "Harper", "RAK S-09", 2, "Penjelajahan singkat sejarah manusia dari masa berburu hingga modern.", "sage", "Populer"],
  ["A Brief History of Time", "Stephen Hawking", "Sains", 1988, 4.8, "9780553380163", "Bantam", "RAK I-03", 1, "Penjelasan mudah tentang waktu, ruang, lubang hitam, dan alam semesta.", "blue", "Sains"],
  ["Clean Code", "Robert C. Martin", "Teknologi", 2008, 4.7, "9780132350884", "Prentice Hall", "RAK T-07", 0, "Prinsip, pola, dan praktik untuk menulis kode yang mudah dipelihara.", "navy", "Teknologi"],
  ["Algoritma & Pemrograman", "Rinaldi Munir", "Teknologi", 2016, 4.6, "9789797631435", "Informatika", "RAK T-11", 6, "Dasar algoritma, struktur data, dan pemrograman.", "coral", "Kuliah"],
  ["Pulang", "Leila S. Chudori", "Fiksi", 2012, 4.7, "9786020308823", "Gramedia", "RAK F-15", 3, "Cerita keluarga, pengasingan, politik, dan perjalanan pulang.", "gold", "Fiksi"],
  ["Psikologi Pendidikan", "Santrock", "Pendidikan", 2011, 4.5, "9780073376408", "McGraw-Hill", "RAK P-21", 2, "Kajian psikologi untuk memahami perkembangan, motivasi, dan pembelajaran.", "sage", "Pendidikan"],
  ["Cosmos", "Carl Sagan", "Sains", 1980, 4.9, "9780345539434", "Random House", "RAK I-08", 4, "Perjalanan menakjubkan menjelajahi alam semesta.", "blue", "Sains"],
  ["Indonesia dalam Arus Sejarah", "Taufik Abdullah", "Sejarah", 2012, 4.6, "9789794618491", "Ichtiar Baru", "RAK S-18", 1, "Rangkaian sejarah Indonesia melalui politik, ekonomi, sosial, dan budaya.", "cream", "Sejarah"],
];

export async function initialize() {
  await query(`CREATE TABLE IF NOT EXISTS users (id SERIAL PRIMARY KEY,email TEXT UNIQUE NOT NULL,name TEXT NOT NULL,nim TEXT,password_salt TEXT,password_hash TEXT,role TEXT NOT NULL DEFAULT 'member',created_at TIMESTAMPTZ NOT NULL DEFAULT NOW())`);
  await query(`CREATE TABLE IF NOT EXISTS sessions (token_hash TEXT PRIMARY KEY,user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,expires_at BIGINT NOT NULL)`);
  await query(`CREATE TABLE IF NOT EXISTS categories (id SERIAL PRIMARY KEY,name TEXT UNIQUE NOT NULL)`);
  await query(`CREATE TABLE IF NOT EXISTS books (id SERIAL PRIMARY KEY,title TEXT,author TEXT,category TEXT,"year" INTEGER,rating NUMERIC,isbn TEXT UNIQUE,publisher TEXT,location TEXT,stock INTEGER,synopsis TEXT,cover TEXT,tag TEXT,is_active BOOLEAN DEFAULT TRUE)`);
  await query(`CREATE TABLE IF NOT EXISTS loans (id SERIAL PRIMARY KEY,user_id INTEGER NOT NULL REFERENCES users(id),book_id INTEGER NOT NULL REFERENCES books(id),status TEXT NOT NULL DEFAULT 'pending',borrowed_at TIMESTAMPTZ,due_at TIMESTAMPTZ,returned_at TIMESTAMPTZ,extended BOOLEAN NOT NULL DEFAULT FALSE,created_at TIMESTAMPTZ NOT NULL DEFAULT NOW())`);
  await query(`CREATE TABLE IF NOT EXISTS favorites (user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,book_id INTEGER NOT NULL REFERENCES books(id) ON DELETE CASCADE,PRIMARY KEY(user_id,book_id))`);
  for (const category of ["Fiksi", "Pendidikan", "Sains", "Sejarah", "Teknologi"]) await query("INSERT INTO categories (name) VALUES ($1) ON CONFLICT (name) DO NOTHING", [category]);
  for (const b of seedBooks) await query(`INSERT INTO books (title,author,category,"year",rating,isbn,publisher,location,stock,synopsis,cover,tag) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12) ON CONFLICT (isbn) DO NOTHING`, b);
  const adminEmail = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  const adminPassword = process.env.ADMIN_PASSWORD;
  if (adminEmail && adminPassword) {
    const salt = randomBytes(16).toString("hex");
    const hash = await passwordHash(adminPassword, salt);
    await query(`INSERT INTO users (email,name,nim,password_salt,password_hash,role) VALUES ($1,'Admin Perpustakaan','ADMIN',$2,$3,'admin') ON CONFLICT (email) DO UPDATE SET password_salt=$2,password_hash=$3,role='admin'`, [adminEmail, salt, hash]);
  }
}

app.get("/api/health", (request, response) => response.json({ status: "ok", database: "neon" }));

app.get("/api/books", async (request, response, next) => {
  try {
    const rows = await query("SELECT * FROM books WHERE is_active = TRUE ORDER BY id DESC");
    response.json({ books: rows.map((b) => ({ id: b.id, title: b.title, author: b.author, category: b.category, year: b.year, rating: Number(b.rating), isbn: b.isbn, publisher: b.publisher, location: b.location, stock: b.stock, status: b.stock > 0 ? "Tersedia" : "Habis", synopsis: b.synopsis, cover: b.cover, tag: b.tag, available: b.stock > 0, totalCopies: b.stock, activeLoans: 0, color: b.cover, coverTitle: b.title, coverSubtitle: b.author, note: b.synopsis })) });
  } catch (error) { next(error); }
});

app.get("/api/books/:id", async (request, response, next) => {
  try {
    const rows = await query("SELECT * FROM books WHERE id=$1 AND is_active=TRUE", [Number(request.params.id)]);
    if (!rows[0]) return response.status(404).json({ error: "Buku tidak ditemukan." });
    response.json({ book: rows[0] });
  } catch (error) { next(error); }
});

app.post("/api/auth/register", authLimiter, async (request, response, next) => {
  try {
    const email = String(request.body.email || "").trim().toLowerCase();
    const name = String(request.body.name || "").trim();
    const nim = String(request.body.nim || "").trim();
    const password = String(request.body.password || "");
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return response.status(400).json({ error: "Alamat email tidak valid." });
    if (name.length < 3 || !/^[A-Za-z0-9]{5,20}$/.test(nim)) return response.status(400).json({ error: "Nama atau NIM/NIS tidak valid." });
    if (password.length < 8) return response.status(400).json({ error: "Kata sandi minimal 8 karakter." });
    const salt = randomBytes(16).toString("hex");
    const hash = await passwordHash(password, salt);
    const rows = await query("INSERT INTO users (email,name,nim,password_salt,password_hash,role) VALUES ($1,$2,$3,$4,$5,'member') RETURNING id,email,name,nim,role", [email, name, nim, salt, hash]);
    response.status(201).json({ user: await issueSession(response, rows[0]) });
  } catch (error) {
    if (error?.message?.includes("duplicate")) return response.status(409).json({ error: "Email atau NIM/NIS sudah terdaftar." });
    next(error);
  }
});

app.post("/api/auth/login", authLimiter, async (request, response, next) => {
  try {
    const email = String(request.body.email || "").trim().toLowerCase();
    const password = String(request.body.password || "");
    const rows = await query("SELECT * FROM users WHERE email=$1", [email]);
    const user = rows[0];
    const valid = user?.password_hash && await passwordMatches(password, user.password_salt, user.password_hash);
    if (!valid) {
      recordFailedLogin(request.authAttemptKey);
      return response.status(401).json({ error: "Email atau kata sandi salah." });
    }
    failedLogins.delete(request.authAttemptKey);
    response.json({ user: await issueSession(response, user) });
  } catch (error) { next(error); }
});

app.get("/api/auth/me", async (request, response, next) => {
  try { response.json({ user: await findSession(request) }); } catch (error) { next(error); }
});

app.post("/api/auth/logout", async (request, response, next) => {
  try {
    const token = cookieValue(request);
    if (token) await query("DELETE FROM sessions WHERE token_hash=$1", [hashToken(token)]);
    clearSessionCookie(response);
    response.json({ ok: true });
  } catch (error) { next(error); }
});

app.post("/api/auth/forgot", (request, response) => response.json({ ok: true, message: "Jika email terdaftar, tautan pemulihan telah dikirim." }));

app.get("/api/loans", requireAuth, async (request, response, next) => {
  try {
    const rows = await query(`SELECT l.*,b.title,b.author,b.category,b.year,b.rating,b.cover,b.stock,b.synopsis FROM loans l JOIN books b ON b.id=l.book_id WHERE l.user_id=$1 ORDER BY l.created_at DESC`, [request.user.id]);
    response.json({ loans: rows.map((r) => ({ id: r.id, bookId: r.book_id, title: r.title, author: r.author, status: r.status, borrowedAt: r.borrowed_at, dueAt: r.due_at, returnedAt: r.returned_at, extended: r.extended, loanId: r.id, available: r.stock > 0, activeLoans: 0, color: r.cover, coverTitle: r.title, coverSubtitle: r.author, note: r.synopsis })) });
  } catch (error) { next(error); }
});

app.post("/api/loans", requireAuth, async (request, response, next) => {
  try {
    const bookId = Number(request.body.bookId);
    const active = await query("SELECT COUNT(*)::int AS count FROM loans WHERE user_id=$1 AND status IN ('pending','borrowed')", [request.user.id]);
    if (active[0].count >= 3) return response.status(409).json({ error: "Maksimal 3 buku aktif." });
    const existing = await query("SELECT id FROM loans WHERE user_id=$1 AND book_id=$2 AND status IN ('pending','borrowed')", [request.user.id, bookId]);
    if (existing[0]) return response.status(409).json({ error: "Buku sudah dalam pengajuan atau peminjaman." });
    const book = await query("SELECT stock FROM books WHERE id=$1 AND is_active=TRUE", [bookId]);
    if (!book[0] || book[0].stock <= 0) return response.status(409).json({ error: "Stok buku habis." });
    await query("INSERT INTO loans (user_id,book_id,status) VALUES ($1,$2,'pending')", [request.user.id, bookId]);
    response.status(201).json({ ok: true, status: "pending" });
  } catch (error) { next(error); }
});

app.patch("/api/loans/:id/extend", requireAuth, async (request, response, next) => {
  try {
    const rows = await query("SELECT * FROM loans WHERE id=$1 AND user_id=$2 AND status='borrowed'", [Number(request.params.id), request.user.id]);
    const loan = rows[0];
    if (!loan) return response.status(404).json({ error: "Pinjaman tidak ditemukan." });
    if (loan.extended) return response.status(409).json({ error: "Perpanjangan hanya 1 kali." });
    if (new Date(loan.due_at) < new Date()) return response.status(409).json({ error: "Buku terlambat tidak dapat diperpanjang." });
    const due = new Date(loan.due_at);
    due.setDate(due.getDate() + 7);
    await query("UPDATE loans SET due_at=$1,extended=TRUE WHERE id=$2", [due.toISOString(), loan.id]);
    response.json({ ok: true, dueAt: due.toISOString() });
  } catch (error) { next(error); }
});

app.get("/api/favorites", requireAuth, async (request, response, next) => {
  try {
    const rows = await query("SELECT book_id FROM favorites WHERE user_id=$1", [request.user.id]);
    response.json({ favorites: rows.map((r) => r.book_id) });
  } catch (error) { next(error); }
});

app.post("/api/favorites/:bookId", requireAuth, async (request, response, next) => {
  try { await query("INSERT INTO favorites (user_id,book_id) VALUES ($1,$2) ON CONFLICT DO NOTHING", [request.user.id, Number(request.params.bookId)]); response.json({ ok: true }); } catch (error) { next(error); }
});

app.delete("/api/favorites/:bookId", requireAuth, async (request, response, next) => {
  try { await query("DELETE FROM favorites WHERE user_id=$1 AND book_id=$2", [request.user.id, Number(request.params.bookId)]); response.json({ ok: true }); } catch (error) { next(error); }
});

app.get("/api/admin/summary", requireAuth, requireAdmin, async (request, response, next) => {
  try {
    const [books, members, loans, pending] = await Promise.all([
      query("SELECT COUNT(*)::int count FROM books WHERE is_active=TRUE"),
      query("SELECT COUNT(*)::int count FROM users WHERE role='member'"),
      query("SELECT COUNT(*)::int count FROM loans WHERE status='borrowed'"),
      query("SELECT COUNT(*)::int count FROM loans WHERE status='pending'"),
    ]);
    response.json({ books: books[0].count, members: members[0].count, loans: loans[0].count, pending: pending[0].count });
  } catch (error) { next(error); }
});

app.get("/api/admin/books", requireAuth, requireAdmin, async (request, response, next) => {
  try { response.json({ books: await query("SELECT * FROM books ORDER BY id DESC") }); } catch (error) { next(error); }
});

app.post("/api/admin/books", requireAuth, requireAdmin, async (request, response, next) => {
  try {
    const b = request.body;
    const rows = await query('INSERT INTO books (title,author,category,"year",rating,isbn,publisher,location,stock,synopsis,cover,tag) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12) RETURNING *', [b.title,b.author,b.category,b.year,b.rating || 4.5,b.isbn,b.publisher || "",b.location || "",b.stock || 0,b.synopsis || "",b.cover || "navy",b.tag || ""]);
    response.status(201).json({ book: rows[0] });
  } catch (error) { next(error); }
});

app.put("/api/admin/books/:id", requireAuth, requireAdmin, async (request, response, next) => {
  try {
    const b = request.body;
    const rows = await query('UPDATE books SET title=$1,author=$2,category=$3,"year"=$4,rating=$5,isbn=$6,publisher=$7,location=$8,stock=$9,synopsis=$10,cover=$11,tag=$12,is_active=$13 WHERE id=$14 RETURNING *', [b.title,b.author,b.category,b.year,b.rating || 4.5,b.isbn,b.publisher || "",b.location || "",b.stock || 0,b.synopsis || "",b.cover || "navy",b.tag || "",b.isActive !== false,Number(request.params.id)]);
    if (!rows[0]) return response.status(404).json({ error: "Buku tidak ditemukan." });
    response.json({ book: rows[0] });
  } catch (error) { next(error); }
});

app.delete("/api/admin/books/:id", requireAuth, requireAdmin, async (request, response, next) => {
  try { await query("UPDATE books SET is_active=FALSE WHERE id=$1", [Number(request.params.id)]); response.json({ ok: true }); } catch (error) { next(error); }
});

app.get("/api/admin/categories", requireAuth, requireAdmin, async (request, response, next) => {
  try { response.json({ categories: await query("SELECT * FROM categories ORDER BY name") }); } catch (error) { next(error); }
});

app.post("/api/admin/categories", requireAuth, requireAdmin, async (request, response, next) => {
  try { const rows = await query("INSERT INTO categories (name) VALUES ($1) ON CONFLICT (name) DO UPDATE SET name=EXCLUDED.name RETURNING *", [String(request.body.name || "").trim()]); response.status(201).json({ category: rows[0] }); } catch (error) { next(error); }
});

app.delete("/api/admin/categories/:id", requireAuth, requireAdmin, async (request, response, next) => {
  try { await query("DELETE FROM categories WHERE id=$1", [Number(request.params.id)]); response.json({ ok: true }); } catch (error) { next(error); }
});

app.get("/api/admin/members", requireAuth, requireAdmin, async (request, response, next) => {
  try { response.json({ members: await query("SELECT id,email,name,nim,role,created_at FROM users WHERE role='member' ORDER BY id DESC") }); } catch (error) { next(error); }
});

app.get("/api/admin/loans", requireAuth, requireAdmin, async (request, response, next) => {
  try {
    const rows = await query(`SELECT l.*,u.name member_name,u.email member_email,b.title,b.author FROM loans l JOIN users u ON u.id=l.user_id JOIN books b ON b.id=l.book_id ORDER BY l.created_at DESC`);
    response.json({ loans: rows });
  } catch (error) { next(error); }
});

app.patch("/api/admin/loans/:id/approve", requireAuth, requireAdmin, async (request, response, next) => {
  try {
    const due = new Date(); due.setDate(due.getDate() + 7);
    const rows = await query("UPDATE loans SET status='borrowed',borrowed_at=NOW(),due_at=$1 WHERE id=$2 AND status='pending' RETURNING *", [due.toISOString(), Number(request.params.id)]);
    if (!rows[0]) return response.status(404).json({ error: "Pengajuan tidak ditemukan." });
    await query("UPDATE books SET stock=stock-1 WHERE id=$1 AND stock>0", [rows[0].book_id]);
    response.json({ loan: rows[0] });
  } catch (error) { next(error); }
});

app.patch("/api/admin/loans/:id/reject", requireAuth, requireAdmin, async (request, response, next) => {
  try { await query("UPDATE loans SET status='rejected' WHERE id=$1 AND status='pending'", [Number(request.params.id)]); response.json({ ok: true }); } catch (error) { next(error); }
});

app.patch("/api/admin/loans/:id/return", requireAuth, requireAdmin, async (request, response, next) => {
  try {
    const rows = await query("UPDATE loans SET status='returned',returned_at=NOW() WHERE id=$1 AND status='borrowed' RETURNING *", [Number(request.params.id)]);
    if (!rows[0]) return response.status(404).json({ error: "Pinjaman aktif tidak ditemukan." });
    await query("UPDATE books SET stock=stock+1 WHERE id=$1", [rows[0].book_id]);
    response.json({ loan: rows[0] });
  } catch (error) { next(error); }
});

app.get("/api/admin/report.csv", requireAuth, requireAdmin, async (request, response, next) => {
  try {
    const rows = await query(`SELECT l.id,l.status,l.borrowed_at,l.due_at,l.returned_at,b.title,u.name FROM loans l JOIN books b ON b.id=l.book_id JOIN users u ON u.id=l.user_id WHERE ($1='' OR l.created_at>=($1)::timestamptz) AND ($2='' OR l.created_at<=($2)::timestamptz) ORDER BY l.created_at DESC`, [String(request.query.start || ""), String(request.query.end || "")]);
    const csv = [["ID", "Buku", "Anggota", "Status", "Dipinjam", "Jatuh tempo", "Dikembalikan"], ...rows.map((r) => [r.id,r.title,r.name,r.status,r.borrowed_at || "",r.due_at || "",r.returned_at || ""])].map((row) => row.map((value) => `"${String(value).replaceAll('"', '""')}"`).join(",")).join("\n");
    response.setHeader("Content-Type", "text/csv; charset=utf-8");
    response.setHeader("Content-Disposition", "attachment; filename=\"laporan-perpustakaan.csv\"");
    response.send(csv);
  } catch (error) { next(error); }
});

app.use("/api", (request, response) => response.status(404).json({ error: "Endpoint tidak ditemukan." }));
app.use(express.static(join(projectDirectory, "dist")));
app.get(/.*/, (request, response, next) => {
  if (request.method !== "GET") return next();
  response.sendFile(join(projectDirectory, "dist", "index.html"), (error) => { if (error) next(error); });
});
app.use((error, request, response, next) => {
  console.error(error);
  if (response.headersSent) return next(error);
  response.status(500).json({ error: "Terjadi kesalahan pada server." });
});

export { app };

const directRun = process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (directRun) {
  initialize()
    .then(() => app.listen(port, "127.0.0.1", () => console.log(`PPI Neon API listening on http://127.0.0.1:${port}`)))
    .catch((error) => {
      console.error("Database initialization failed.", error);
      process.exit(1);
    });
}
