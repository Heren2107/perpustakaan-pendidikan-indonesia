import { useCallback, useEffect, useState } from "react";
import {
  Archive,
  BookOpen,
  Check,
  ClipboardList,
  Edit3,
  Plus,
  RotateCcw,
  Save,
  Users,
  X,
} from "lucide-react";
import { apiRequest } from "./api.js";

const blankBook = {
  title: "",
  author: "",
  category: "",
  year: new Date().getFullYear(),
  rating: "4.5",
  totalCopies: "1",
  color: "sage",
  tag: "",
  note: "",
};

const coverColors = ["coral", "blue", "sage", "yellow", "lilac", "orange", "mint", "cream"];

function displayDate(value) {
  return new Date(value).toLocaleDateString("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function bookPayload(book) {
  return {
    title: book.title,
    author: book.author,
    category: book.category,
    year: Number(book.year),
    rating: Number(book.rating),
    totalCopies: Number(book.totalCopies),
    color: book.color,
    tag: book.tag,
    note: book.note,
    coverTitle: book.coverTitle,
    coverSubtitle: book.coverSubtitle,
    isActive: book.isActive,
  };
}

export default function AdminDashboard({ onBooksChanged, notify, user }) {
  const [activeTab, setActiveTab] = useState("books");
  const [books, setBooks] = useState([]);
  const [loans, setLoans] = useState([]);
  const [summary, setSummary] = useState({ books: 0, members: 0, loans: 0 });
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [formOpen, setFormOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(blankBook);

  const refreshDashboard = useCallback(async () => {
    const [summaryResult, bookResult, loanResult] = await Promise.all([
      apiRequest("/api/admin/summary"),
      apiRequest("/api/admin/books"),
      apiRequest("/api/admin/loans"),
    ]);
    setSummary(summaryResult);
    setBooks(bookResult.books);
    setLoans(loanResult.loans);
  }, []);

  useEffect(() => {
    let active = true;
    refreshDashboard()
      .catch((requestError) => { if (active) setError(requestError.message); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [refreshDashboard]);

  function startNewBook() {
    setEditingId(null);
    setForm({ ...blankBook, year: new Date().getFullYear() });
    setError("");
    setFormOpen(true);
  }

  function editBook(book) {
    setEditingId(book.id);
    setForm({
      title: book.title,
      author: book.author,
      category: book.category,
      year: book.year,
      rating: String(book.rating),
      totalCopies: String(book.totalCopies),
      color: book.color,
      tag: book.tag || "",
      note: book.note || "",
      isActive: book.isActive,
    });
    setError("");
    setFormOpen(true);
  }

  async function saveBook(event) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      const method = editingId ? "PUT" : "POST";
      const path = editingId ? `/api/admin/books/${editingId}` : "/api/admin/books";
      await apiRequest(path, { method, body: JSON.stringify(bookPayload(form)) });
      await Promise.all([refreshDashboard(), onBooksChanged()]);
      setFormOpen(false);
      setEditingId(null);
      notify(editingId ? "Perubahan buku berhasil disimpan." : "Buku baru berhasil ditambahkan.");
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setBusy(false);
    }
  }

  async function archiveBook(book) {
    setBusy(true);
    setError("");
    try {
      if (book.isActive) {
        await apiRequest(`/api/admin/books/${book.id}`, { method: "DELETE" });
      } else {
        await apiRequest(`/api/admin/books/${book.id}`, {
          method: "PUT",
          body: JSON.stringify({ ...bookPayload(book), isActive: true }),
        });
      }
      await Promise.all([refreshDashboard(), onBooksChanged()]);
      notify(book.isActive ? "Buku diarsipkan dari katalog." : "Buku dipublikasikan kembali.");
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setBusy(false);
    }
  }

  async function markReturned(loan) {
    setBusy(true);
    setError("");
    try {
      await apiRequest(`/api/admin/loans/${loan.id}/return`, { method: "PATCH" });
      await Promise.all([refreshDashboard(), onBooksChanged()]);
      notify(`${loan.title} ditandai sudah dikembalikan.`);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setBusy(false);
    }
  }

  const activeLoans = loans.filter((loan) => !loan.returnedAt);

  return (
    <div className="admin-dashboard content-width">
      <section className="admin-welcome">
        <div>
          <span className="section-kicker">RUANG BACA · PANEL PENGELOLA</span>
          <h1>Selamat datang, {user.name}.</h1>
          <p>Kelola koleksi perpustakaan dan pantau peminjaman dari satu tempat.</p>
        </div>
        <div className="admin-welcome-mark"><BookOpen size={27} /></div>
      </section>

      <section className="admin-stat-grid" aria-label="Ringkasan perpustakaan">
        <article className="admin-stat-card"><span className="admin-stat-icon"><BookOpen size={17} /></span><span>Buku aktif</span><strong>{summary.books}</strong></article>
        <article className="admin-stat-card"><span className="admin-stat-icon admin-icon-blue"><ClipboardList size={17} /></span><span>Pinjaman aktif</span><strong>{summary.loans}</strong></article>
        <article className="admin-stat-card"><span className="admin-stat-icon admin-icon-gold"><Users size={17} /></span><span>Anggota</span><strong>{summary.members}</strong></article>
      </section>

      <div className="admin-tabs" role="tablist" aria-label="Bagian admin">
        <button className={activeTab === "books" ? "admin-tab active" : "admin-tab"} onClick={() => setActiveTab("books")} role="tab" aria-selected={activeTab === "books"}>
          <BookOpen size={15} /> Kelola buku
        </button>
        <button className={activeTab === "loans" ? "admin-tab active" : "admin-tab"} onClick={() => setActiveTab("loans")} role="tab" aria-selected={activeTab === "loans"}>
          <ClipboardList size={15} /> Peminjaman <span className="admin-tab-count">{activeLoans.length}</span>
        </button>
      </div>

      {error && <p className="admin-error" role="alert">{error}</p>}

      {activeTab === "books" && (
        <section className="admin-section">
          <div className="admin-section-heading">
            <div><span className="section-kicker">KATALOG PERPUSTAKAAN</span><h2>Daftar buku</h2></div>
            <button className="primary-button admin-add-button" onClick={startNewBook}><Plus size={15} /> Tambah buku</button>
          </div>

          {formOpen && (
            <form className="admin-book-form" onSubmit={saveBook}>
              <div className="admin-form-heading">
                <div><span className="section-kicker">{editingId ? "PERBARUI KOLEKSI" : "KOLEKSI BARU"}</span><h3>{editingId ? "Edit buku" : "Tambah buku baru"}</h3></div>
                <button type="button" className="admin-icon-button" onClick={() => setFormOpen(false)} aria-label="Tutup form"><X size={17} /></button>
              </div>
              <div className="admin-form-grid">
                <label>Judul buku<input value={form.title} onChange={(event) => setForm({ ...form, title: event.target.value })} maxLength={160} required /></label>
                <label>Penulis<input value={form.author} onChange={(event) => setForm({ ...form, author: event.target.value })} maxLength={120} required /></label>
                <label>Kategori<input value={form.category} onChange={(event) => setForm({ ...form, category: event.target.value })} maxLength={80} placeholder="Contoh: Fiksi" required /></label>
                <label>Tahun terbit<input type="number" value={form.year} onChange={(event) => setForm({ ...form, year: event.target.value })} min="0" max={new Date().getFullYear() + 1} required /></label>
                <label>Jumlah eksemplar<input type="number" value={form.totalCopies} onChange={(event) => setForm({ ...form, totalCopies: event.target.value })} min="0" max="10000" required /></label>
                <label>Rating<input type="number" value={form.rating} onChange={(event) => setForm({ ...form, rating: event.target.value })} min="0" max="5" step="0.1" required /></label>
                <label>Warna sampul<select value={form.color} onChange={(event) => setForm({ ...form, color: event.target.value })}>{coverColors.map((color) => <option key={color} value={color}>{color}</option>)}</select></label>
                <label>Label pilihan<input value={form.tag} onChange={(event) => setForm({ ...form, tag: event.target.value })} maxLength={80} placeholder="Opsional" /></label>
                <label className="admin-form-wide">Deskripsi<textarea value={form.note} onChange={(event) => setForm({ ...form, note: event.target.value })} rows="3" maxLength={1000} placeholder="Ringkasan singkat buku" /></label>
              </div>
              {error && <p className="admin-error" role="alert">{error}</p>}
              <div className="admin-form-actions">
                <button type="button" className="admin-cancel-button" onClick={() => setFormOpen(false)}>Batal</button>
                <button type="submit" className="primary-button" disabled={busy}><Save size={14} /> {busy ? "Menyimpan..." : "Simpan buku"}</button>
              </div>
            </form>
          )}

          {loading ? <div className="admin-loading">Memuat daftar buku...</div> : books.length === 0 ? (
            <div className="admin-empty">Belum ada data buku.</div>
          ) : (
            <div className="admin-book-list">
              {books.map((book) => (
                <article className={`admin-book-row ${book.isActive ? "" : "is-archived"}`} key={book.id}>
                  <div className={`admin-book-cover cover-${book.color}`}><span>{book.coverTitle.split("\n")[0]}</span></div>
                  <div className="admin-book-details">
                    <strong>{book.title}</strong>
                    <span>{book.author} · {book.category} · {book.year}</span>
                    <small>{book.totalCopies} eksemplar · {book.isActive ? book.available ? "Tersedia" : book.activeLoans > 0 ? "Sedang dipinjam" : "Tidak tersedia" : "Diarsipkan"}</small>
                  </div>
                  <div className="admin-row-actions">
                    <button className="admin-icon-button" onClick={() => editBook(book)} aria-label={`Edit ${book.title}`} title="Edit"><Edit3 size={15} /></button>
                    <button className="admin-icon-button" onClick={() => archiveBook(book)} disabled={busy} aria-label={book.isActive ? `Arsipkan ${book.title}` : `Publikasikan ${book.title}`} title={book.isActive ? "Arsipkan" : "Publikasikan"}>
                      {book.isActive ? <Archive size={15} /> : <RotateCcw size={15} />}
                    </button>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      )}

      {activeTab === "loans" && (
        <section className="admin-section">
          <div className="admin-section-heading">
            <div><span className="section-kicker">AKTIVITAS ANGGOTA</span><h2>Riwayat peminjaman</h2></div>
          </div>
          {loading ? <div className="admin-loading">Memuat riwayat...</div> : loans.length === 0 ? (
            <div className="admin-empty">Belum ada aktivitas peminjaman.</div>
          ) : (
            <div className="admin-loan-list">
              {loans.map((loan) => (
                <article className="admin-loan-row" key={loan.id}>
                  <div className={`loan-book-dot cover-${books.find((book) => book.id === loan.bookId)?.color || "sage"}`}><BookOpen size={15} /></div>
                  <div className="admin-loan-book"><strong>{loan.title}</strong><span>{loan.author} · Dipinjam {displayDate(loan.borrowedAt)}</span></div>
                  <div className="admin-loan-member"><strong>{loan.memberName}</strong><span>{loan.memberEmail}</span></div>
                  <div className={`admin-loan-status ${loan.returnedAt ? "returned" : "borrowed"}`}>{loan.returnedAt ? "Dikembalikan" : `Jatuh tempo ${displayDate(loan.dueAt)}`}</div>
                  {!loan.returnedAt && <button className="return-button" disabled={busy} onClick={() => markReturned(loan)}><Check size={13} /> Tandai kembali</button>}
                </article>
              ))}
            </div>
          )}
        </section>
      )}
    </div>
  );
}
