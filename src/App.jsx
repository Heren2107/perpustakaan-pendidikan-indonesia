import { useEffect, useMemo, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { apiRequest } from "./api.js";
import AdminDashboard from "./AdminDashboard.jsx";
import {
  ArrowDown,
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  Bookmark,
  Check,
  ChevronDown,
  Clock3,
  Heart,
  Library,
  LogIn,
  LogOut,
  Menu,
  Search,
  Sparkles,
  X,
} from "lucide-react";

const categories = [
  { name: "Semua buku", color: "category-all", icon: Library },
  { name: "Fiksi", color: "category-fiction", icon: Sparkles },
  { name: "Pengembangan Diri", color: "category-growth", icon: ArrowUpRight },
  { name: "Sastra", color: "category-literature", icon: BookOpen },
  { name: "Sejarah", color: "category-history", icon: Clock3 },
];

const navPaths = {
  Beranda: "/",
  Katalog: "/katalog",
  Favorit: "/favorit",
  Pinjaman: "/pinjaman",
  Tentang: "/tentang",
  Admin: "/admin",
};

const pageNames = Object.fromEntries(
  Object.entries(navPaths).map(([name, path]) => [path, name]),
);

function readStorage(key, fallback) {
  try {
    const saved = localStorage.getItem(key);
    return saved ? JSON.parse(saved) : fallback;
  } catch {
    return fallback;
  }
}

function App() {
  const location = useLocation();
  const navigate = useNavigate();
  const currentPage = pageNames[location.pathname] || "Beranda";
  const isLoginPage = location.pathname === "/login";
  const isHome = currentPage === "Beranda" && !isLoginPage;
  const isCatalog = currentPage === "Katalog";
  const showFavorites = currentPage === "Favorit";
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("Semua buku");
  const [favorites, setFavorites] = useState(() => readStorage("ruangbaca-favorites", []));
  const [books, setBooks] = useState([]);
  const [booksLoading, setBooksLoading] = useState(true);
  const [loans, setLoans] = useState([]);
  const [loansLoading, setLoansLoading] = useState(false);
  const [user, setUser] = useState(null);
  const protectedPage = !user && (currentPage === "Katalog" || currentPage === "Favorit" || currentPage === "Pinjaman");
  const [authLoading, setAuthLoading] = useState(true);
  const [selectedBook, setSelectedBook] = useState(null);
  const [showLogin, setShowLogin] = useState(false);
  const [pendingBook, setPendingBook] = useState(null);
  const [authMode, setAuthMode] = useState("login");
  const [loginEmail, setLoginEmail] = useState("");
  const [loginName, setLoginName] = useState("");
  const [loginPassword, setLoginPassword] = useState("");
  const [loginError, setLoginError] = useState("");
  const [apiError, setApiError] = useState("");
  const [showAll, setShowAll] = useState(false);
  const [toast, setToast] = useState("");
  const [mobileMenu, setMobileMenu] = useState(false);
  const [pendingProtectedPath, setPendingProtectedPath] = useState(null);

  useEffect(() => {
    const updateScrollFeedback = () => {
      const scrollable = document.documentElement.scrollHeight - window.innerHeight;
      const progress = scrollable > 0 ? window.scrollY / scrollable : 0;
      document.documentElement.style.setProperty("--scroll-progress", String(Math.min(1, Math.max(0, progress))));
      document.querySelector(".site-header")?.classList.toggle("is-scrolled", window.scrollY > 12);
    };
    updateScrollFeedback();
    window.addEventListener("scroll", updateScrollFeedback, { passive: true });
    window.addEventListener("resize", updateScrollFeedback);
    return () => {
      window.removeEventListener("scroll", updateScrollFeedback);
      window.removeEventListener("resize", updateScrollFeedback);
    };
  }, []);

  useEffect(() => {
    const elements = document.querySelectorAll("main .reveal");
    if (!("IntersectionObserver" in window)) {
      elements.forEach((element) => element.classList.add("is-visible"));
      return;
    }
    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-visible");
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12, rootMargin: "0px 0px -8% 0px" });
    elements.forEach((element) => observer.observe(element));
    return () => observer.disconnect();
  }, [location.pathname]);

  async function refreshBooks() {
    const result = await apiRequest("/api/books");
    setBooks(result.books);
  }

  async function refreshLoans() {
    const result = await apiRequest("/api/loans");
    setLoans(result.loans);
  }

  useEffect(() => {
    let active = true;
    refreshBooks()
      .catch((error) => { if (active) setApiError(error.message); })
      .finally(() => { if (active) setBooksLoading(false); });
    apiRequest("/api/auth/me")
      .then(({ user: account }) => { if (active) setUser(account); })
      .catch((error) => { if (active) setApiError(error.message); })
      .finally(() => { if (active) setAuthLoading(false); });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    let active = true;
    if (!user) {
      setLoans([]);
      setLoansLoading(false);
      return () => { active = false; };
    }
    setLoansLoading(true);
    refreshLoans()
      .catch((error) => { if (active) setApiError(error.message); })
      .finally(() => { if (active) setLoansLoading(false); });
    return () => { active = false; };
  }, [user]);

  useEffect(() => {
    if (authLoading || location.pathname !== navPaths.Admin) return;
    if (!user) {
      setAuthMode("login");
      setPendingProtectedPath(navPaths.Admin);
      navigate("/login", { replace: true });
      return;
    }
    if (user.role !== "admin") {
      navigate("/");
      notify("Halaman admin hanya bisa diakses oleh admin.");
    }
  }, [authLoading, apiError, location.pathname, navigate, user]);

  useEffect(() => {
    if (authLoading || user) return;
    if (
      location.pathname === navPaths.Katalog ||
      location.pathname === navPaths.Favorit ||
      location.pathname === navPaths.Pinjaman
    ) {
      setPendingProtectedPath(location.pathname);
      navigate("/login", { replace: true });
      setAuthMode("login");
    }
  }, [authLoading, location.pathname, navigate, user]);

  useEffect(() => {
    if (authLoading || !user || !isLoginPage) return;
    navigate(user.role === "admin" ? navPaths.Admin : "/", { replace: true });
  }, [authLoading, isLoginPage, navigate, user]);

  const filteredBooks = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();
    return books.filter((book) => {
      const matchesCategory = category === "Semua buku" || book.category === category;
      const matchesQuery =
        !normalizedQuery ||
        `${book.title} ${book.author} ${book.category}`.toLowerCase().includes(normalizedQuery);
      const matchesFavorites = !showFavorites || favorites.includes(book.id);
      return matchesCategory && matchesQuery && matchesFavorites;
    });
  }, [books, category, currentPage, favorites, query, showFavorites]);

  const visibleBooks = isHome && !showAll && !query ? filteredBooks.slice(0, 4) : filteredBooks;

  function notify(message) {
    setToast(message);
    window.clearTimeout(notify.timeout);
    notify.timeout = window.setTimeout(() => setToast(""), 2600);
  }

  function toggleFavorite(book) {
    if (!user) {
      setSelectedBook(null);
      openLogin(navPaths.Favorit);
      return;
    }
    const next = favorites.includes(book.id)
      ? favorites.filter((id) => id !== book.id)
      : [...favorites, book.id];
    setFavorites(next);
    localStorage.setItem("ruangbaca-favorites", JSON.stringify(next));
    notify(next.includes(book.id) ? "Ditambahkan ke daftar favorit" : "Dihapus dari daftar favorit");
  }

  async function borrowBook(book) {
    if (loans.some((loan) => loan.bookId === book.id)) {
      setSelectedBook(null);
      navigate(navPaths.Pinjaman);
      window.scrollTo({ top: 0, behavior: "smooth" });
      return;
    }
    if (!book.available) {
      notify("Buku sedang dipinjam. Coba lagi nanti, ya.");
      return;
    }
    if (!user) {
      setPendingBook(book);
      setSelectedBook(null);
      navigate("/login");
      return;
    }
    try {
      await apiRequest("/api/loans", {
        method: "POST",
        body: JSON.stringify({ bookId: book.id }),
      });
      await Promise.all([refreshLoans(), refreshBooks()]);
      setSelectedBook(null);
      notify("Berhasil dipinjam! Selamat membaca ✨");
    } catch (error) {
      if (error.message.includes("Silakan masuk")) {
        setUser(null);
        setPendingBook(book);
        setSelectedBook(null);
        navigate("/login");
      } else {
        notify(error.message);
      }
    }
  }

  async function returnBook(book) {
    try {
      await apiRequest(`/api/loans/${book.loanId}`, { method: "DELETE" });
      await Promise.all([refreshLoans(), refreshBooks()]);
      notify(`${book.title} berhasil dikembalikan.`);
    } catch (error) {
      notify(error.message);
    }
  }

  async function signIn(event) {
    event.preventDefault();
    setLoginError("");
    const endpoint = authMode === "register" ? "/api/auth/register" : "/api/auth/login";
    const body = {
      email: loginEmail.trim(),
      password: loginPassword,
      ...(authMode === "register" ? { name: loginName.trim() } : {}),
    };
    try {
      const { user: account } = await apiRequest(endpoint, {
        method: "POST",
        body: JSON.stringify(body),
      });
      setUser(account);
      setShowLogin(false);
      setLoginPassword("");
      if (pendingProtectedPath) {
        navigate(pendingProtectedPath);
        setPendingProtectedPath(null);
      } else if (pendingBook) {
        setSelectedBook(pendingBook);
        navigate("/");
      } else if (account.role === "admin") {
        navigate(navPaths.Admin);
      } else {
        navigate("/");
      }
      setPendingBook(null);
      notify(`Selamat datang, ${account.name}!`);
    } catch (error) {
      setLoginError(error.message);
    }
  }

  async function signOut() {
    try {
      await apiRequest("/api/auth/logout", { method: "POST" });
      setUser(null);
      if (location.pathname === navPaths.Admin) navigate("/");
      notify("Kamu berhasil keluar.");
    } catch (error) {
      notify(error.message);
    }
  }

  function closeLogin() {
    setShowLogin(false);
    setPendingBook(null);
    setLoginPassword("");
    setLoginError("");
    setPendingProtectedPath(null);
    if (location.pathname === navPaths.Admin && !user) navigate("/");
  }

  function openLogin(protectedPath) {
    setAuthMode("login");
    setLoginError("");
    setPendingProtectedPath(protectedPath || null);
    navigate("/login");
  }

  function changeNav(name) {
    setMobileMenu(false);
    if (name === "Beranda" || name === "Favorit" || name === "Katalog") {
      setCategory("Semua buku");
      setQuery("");
      setShowAll(name === "Katalog" || name === "Favorit");
    }
    navigate(navPaths[name]);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function selectCategory(name) {
    setCategory(name);
    setQuery("");
    setShowAll(true);
    if (isHome) {
      navigate(navPaths.Katalog);
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  }

  const currentLoans = loans;
  const pageIntro = {
    Katalog: ["TEMUKAN BACAANMU", "Jelajahi katalog", "Cari cerita, pengetahuan, dan ide baru dari koleksi Ruang Baca."],
    Favorit: ["DISIMPAN UNTUK NANTI", "Buku favoritmu", "Kumpulan buku yang ingin kamu baca berikutnya."],
    Pinjaman: ["PERJALANAN MEMBACA", "Buku pinjaman", "Lihat masa pinjam dan kelola buku yang sedang kamu baca."],
    Tentang: ["KISAH DI BALIK RUANG BACA", "Tempat cerita bertemu pembaca", "Perpustakaan kecil untuk ide-ide besar dan cerita yang ingin dibagikan."],
  }[currentPage];

  return (
    <div className={`app-shell ${currentPage === "Admin" ? "admin-app-shell" : ""} ${isLoginPage ? "login-app-shell" : ""}`}>
      <div className="scroll-progress" aria-hidden="true" />
      <header className="site-header">
        <Link className="brand" to="/" onClick={() => changeNav("Beranda")} aria-label="Ruang Baca beranda">
          <span className="brand-mark"><BookOpen size={19} strokeWidth={2} /></span>
          <span>ruang<span className="brand-light">baca</span></span>
        </Link>
        {currentPage !== "Admin" && (
          <button className="mobile-menu-button" onClick={() => setMobileMenu(!mobileMenu)} aria-label="Buka menu">
            {mobileMenu ? <X size={21} /> : <Menu size={21} />}
          </button>
        )}
        {currentPage !== "Admin" && (
          <nav className={`main-nav ${mobileMenu ? "nav-open" : ""}`} aria-label="Navigasi utama">
            {["Beranda", "Katalog", "Favorit", "Pinjaman", "Tentang"]
              .filter((item) => user || (item !== "Katalog" && item !== "Favorit" && item !== "Pinjaman"))
              .map((item) => (
              <Link
                key={item}
                to={navPaths[item]}
                className={`nav-link ${currentPage === item ? "nav-active" : ""}`}
                onClick={() => changeNav(item)}
              >
                {item}
                {item === "Pinjaman" && loans.length > 0 && <span className="nav-count">{loans.length}</span>}
              </Link>
            ))}
            {user?.role === "admin" && <Link to={navPaths.Admin} className="nav-link" onClick={() => changeNav("Admin")}>Admin</Link>}
          </nav>
        )}
        <div className="header-actions">
          {currentPage === "Admin" ? (
            <button className="back-to-site-button" onClick={() => changeNav("Beranda")}>Kembali ke website</button>
          ) : (
            <button className="my-books-button" onClick={() => user ? changeNav("Pinjaman") : openLogin(navPaths.Pinjaman)}>
              <Bookmark size={15} /> Buku saya
              {loans.length > 0 && <span className="book-count">{loans.length}</span>}
            </button>
          )}
          {user ? (
            <div className="signed-in-user">
              <span className="user-name">{user.name}</span>
              <button className="avatar-button" onClick={signOut} aria-label="Keluar" title="Keluar">
                <LogOut size={15} />
              </button>
            </div>
          ) : (
            <button className="login-header-button" onClick={() => openLogin()}>
              <LogIn size={14} /> Masuk
            </button>
          )}
        </div>
      </header>

      <main key={location.pathname} className="page-transition">
        {isLoginPage && (
          <section className="full-login-page">
            <div className="full-login-art">
              <Link className="brand full-login-brand" to="/" onClick={() => changeNav("Beranda")}>
                <span className="brand-mark"><BookOpen size={19} /></span>
                <span>ruang<span className="brand-light">baca</span></span>
              </Link>
              <div className="full-login-art-copy">
                <span className="section-kicker">SELAMAT DATANG</span>
                <h1>Setiap halaman<br />punya cerita untukmu.</h1>
                <p>Masuk untuk mengakses katalog, menyimpan favorit, dan melanjutkan perjalanan membacamu.</p>
              </div>
              <span className="full-login-quote">“Pelan-pelan saja. Kamu sedang bertumbuh.”</span>
            </div>
            <div className="full-login-panel">
              <div className="full-login-card">
                <div className="login-icon"><BookOpen size={21} /></div>
                <span className="section-kicker">{pendingProtectedPath === navPaths.Admin ? "AKSES ADMIN" : authMode === "register" ? "GABUNG RUANG BACA" : "SELAMAT DATANG KEMBALI"}</span>
                <h2>{authMode === "register" ? "Buat akun pembaca." : pendingProtectedPath === navPaths.Admin ? "Masuk sebagai admin." : "Masuk dulu, ya."}</h2>
                <p className="login-description">
                  {pendingBook
                    ? `Masuk untuk melanjutkan peminjaman “${pendingBook.title}”.`
                    : pendingProtectedPath === navPaths.Admin
                      ? "Gunakan akun admin yang dikonfigurasi untuk perpustakaan ini."
                      : authMode === "register"
                        ? "Daftar sebagai anggota untuk meminjam dan mengelola buku favorit."
                        : "Masuk ke Ruang Baca dan lanjutkan petualangan membacamu."}
                </p>
                <form className="login-form" onSubmit={signIn}>
                  {authMode === "register" && (
                    <label>Nama<input value={loginName} onChange={(event) => setLoginName(event.target.value)} autoComplete="name" maxLength={80} required /></label>
                  )}
                  <label>Email<input type="email" autoComplete="email" value={loginEmail} onChange={(event) => setLoginEmail(event.target.value)} placeholder="nama@email.com" required /></label>
                  <label>Kata sandi<input type="password" autoComplete="current-password" value={loginPassword} onChange={(event) => setLoginPassword(event.target.value)} placeholder="Minimal 8 karakter" minLength={8} required /></label>
                  {loginError && <p className="login-error" role="alert">{loginError}</p>}
                  <button className="primary-button login-submit" type="submit">
                    {authMode === "register" ? "Buat akun dan lanjutkan" : "Masuk dan lanjutkan"} <ArrowRight size={15} />
                  </button>
                </form>
                {pendingProtectedPath !== navPaths.Admin && (
                  <button className="auth-mode-toggle" onClick={() => { setAuthMode(authMode === "register" ? "login" : "register"); setLoginError(""); }}>
                    {authMode === "register" ? "Sudah punya akun? Masuk" : "Belum punya akun? Daftar"}
                  </button>
                )}
                <p className="login-demo-note">Akun dikelola oleh server perpustakaan. Kata sandi disimpan dalam bentuk hash, bukan teks asli.</p>
                <Link className="back-home-link" to="/" onClick={() => changeNav("Beranda")}>← Kembali ke beranda</Link>
              </div>
            </div>
          </section>
        )}
        {apiError && <p className="api-error-banner" role="alert">{apiError}</p>}
        {currentPage === "Admin" && !authLoading && user?.role === "admin" && (
          <AdminDashboard onBooksChanged={refreshBooks} notify={notify} user={user} />
        )}
        {!isHome && currentPage !== "Admin" && !protectedPage && (
          <section className="page-intro content-width reveal">
            <span className="section-kicker">{pageIntro[0]}</span>
            <h1>{pageIntro[1]}</h1>
            <p>{pageIntro[2]}</p>
          </section>
        )}

        {isHome && <section className="hero-section" id="beranda">
          <div className="hero-copy reveal">
            <div className="eyebrow"><span className="eyebrow-dot" /> RUANG KECIL UNTUK CERITA BESAR</div>
            <h1>Selalu ada<br />cerita baru untuk<br /><span>kamu temukan.</span></h1>
            <p>Temukan bacaan yang terasa seperti menemukan teman lama. Pilih buku favoritmu, kami siapkan ceritanya.</p>
            <div className="hero-actions">
              <button className="primary-button" onClick={() => user ? changeNav("Katalog") : openLogin(navPaths.Katalog)}>
                Jelajahi koleksi <ArrowRight size={16} />
              </button>
              <span className="reader-note"><span className="reader-dots"><i>R</i><i>D</i><i>M</i></span> <span>Tempat cerita<br />bertemu pembaca</span></span>
            </div>
            <div className="hero-stats">
              <div><strong>{books.length}<span>+</span></strong><small>koleksi buku</small></div>
              <div className="stat-divider" />
              <div><strong>1.2<span>k</span></strong><small>teman membaca</small></div>
              <div className="stat-divider" />
              <div><strong>4.9<span>/5</span></strong><small>rating pembaca</small></div>
            </div>
          </div>
          <div className="hero-art reveal reveal-delay" aria-label="Ilustrasi buku rekomendasi">
            <div className="hero-art-halo" />
            <div className="hero-note"><Sparkles size={14} /> pilihan untukmu</div>
            <div className="hero-book">
              <div className="hero-book-spine" />
              <div className="hero-book-art"><span className="hero-sun" /><span className="hero-hill hero-hill-back" /><span className="hero-hill hero-hill-front" /></div>
              <div className="hero-book-title">SENI<br />HIDUP<br />SANTAI</div>
              <div className="hero-book-author">RANI ANGGRAENI</div>
              <span className="hero-book-mark">rb.</span>
            </div>
            <div className="floating-quote"><span>“</span><p>Pelan-pelan<br />saja. Kamu<br />sedang bertumbuh.</p><i>— catatan hari ini</i></div>
            <div className="hero-pages">01 <span /> 04</div>
            <div className="hero-scribble">a little<br />more curious <ArrowDown size={16} /></div>
          </div>
        </section>}

        {user && (isHome || isCatalog) && <section className="search-strip reveal" aria-label="Cari buku">
          <div className="search-heading"><span className="search-icon"><Search size={17} /></span><span>Mau baca apa hari ini?</span></div>
          <label className="search-input-wrap">
            <Search size={17} />
            <input
              value={query}
              onChange={(event) => {
                setQuery(event.target.value);
              }}
              placeholder="Cari judul, penulis, atau kategori..."
              aria-label="Cari judul, penulis, atau kategori"
            />
            {query && <button className="clear-search" onClick={() => setQuery("")} aria-label="Hapus pencarian"><X size={15} /></button>}
            {!query && <kbd>⌘ K</kbd>}
          </label>
          <button className="search-filter-button" onClick={() => document.getElementById("kategori")?.scrollIntoView({ behavior: "smooth" })}>
            Kategori <ChevronDown size={15} />
          </button>
        </section>}

        {user && (isHome || isCatalog) && <section className="category-section content-width reveal" id="kategori">
          <div className="section-heading category-heading">
            <div><span className="section-kicker">PILIH SUASANANYA</span><h2>Jelajahi kategori</h2></div>
            <button className="text-link" onClick={() => { setCategory("Semua buku"); setShowAll(true); if (isHome) changeNav("Katalog"); }}>Lihat semua <ArrowUpRight size={16} /></button>
          </div>
          <div className="category-grid">
            {categories.map(({ name, color, icon: Icon }) => (
              <button
                className={`category-card ${color} ${category === name ? "category-selected" : ""}`}
                key={name}
                onClick={() => selectCategory(name)}
              >
                <span className="category-icon"><Icon size={18} strokeWidth={1.8} /></span>
                <span className="category-name">{name}</span>
                <span className="category-count">{name === "Semua buku" ? books.length : books.filter((book) => book.category === name).length} buku</span>
                <ArrowUpRight size={15} className="category-arrow" />
              </button>
            ))}
          </div>
        </section>}

        {(isHome || (user && (isCatalog || showFavorites))) && <section className={`catalog-section content-width reveal ${isHome ? "home-catalog-section" : "page-catalog-section"}`} id="katalog">
          <div className="section-heading catalog-heading">
            <div>
              <span className="section-kicker">{showFavorites ? "DISIMPAN UNTUK NANTI" : isCatalog ? "KOLEKSI RUANG BACA" : "KURASI MINGGU INI"}</span>
              <h2>{showFavorites ? "Daftar favoritmu" : query ? "Hasil pencarian" : category === "Semua buku" ? isHome ? "Cerita yang sedang ramai" : "Semua buku" : `Buku ${category}`}</h2>
            </div>
            <div className="catalog-tools">
              <span className="book-result-count">{filteredBooks.length} buku ditemukan</span>
              {isHome && <button className="view-all-button" onClick={() => changeNav("Katalog")}>Lihat semua buku <ArrowRight size={15} /></button>}
            </div>
          </div>

          {booksLoading ? (
            <div className="catalog-loading">Memuat koleksi buku...</div>
          ) : visibleBooks.length > 0 ? (
            <div className="book-grid">
              {visibleBooks.map((book, index) => {
                const isFavorite = favorites.includes(book.id);
                const isBorrowed = loans.some((loan) => loan.bookId === book.id);
                return (
                  <article className="book-card" key={book.id} style={{ "--card-index": index }}>
                    <div
                      className={`book-cover cover-${book.color}`}
                    >
                      <span className="cover-topline"><span>RUANG BACA</span><span>{book.year}</span></span>
                      <span className="cover-art-shape cover-shape-one" />
                      <span className="cover-art-shape cover-shape-two" />
                      <span className="cover-title">{book.coverTitle.split("\n").map((line) => <span key={line}>{line}</span>)}</span>
                      <span className="cover-subtitle">{book.coverSubtitle}</span>
                      <span className="cover-edition">KOLEKSI PILIHAN</span>
                      {book.tag && <span className="book-tag">{book.tag}</span>}
                      <button
                        className={`favorite-button ${isFavorite ? "is-favorite" : ""}`}
                        onClick={(event) => { event.stopPropagation(); toggleFavorite(book); }}
                        aria-label={isFavorite ? "Hapus dari favorit" : "Tambah ke favorit"}
                      >
                        <Heart size={16} fill={isFavorite ? "currentColor" : "none"} />
                      </button>
                    </div>
                    <div className="book-details">
                      <div className="book-meta"><span>{book.category}</span><span className="rating">★ {book.rating}</span></div>
                      <button className="book-title-button" onClick={() => setSelectedBook(book)}>{book.title}</button>
                      <p className="book-author">{book.author}</p>
                      <div className="book-card-footer">
                        <span className={`availability ${book.available ? "available" : "unavailable"}`}><i />{book.available ? "Tersedia" : book.activeLoans > 0 ? "Dipinjam" : "Tidak tersedia"}</span>
                        <button className="quick-borrow" onClick={() => {
                          if (isBorrowed) {
                            changeNav("Pinjaman");
                          } else if (book.available) {
                            setSelectedBook(book);
                          } else {
                            notify(book.activeLoans > 0 ? "Buku sedang dipinjam. Coba lagi nanti, ya." : "Buku belum tersedia.");
                          }
                        }}>
                          {isBorrowed ? "Dipinjam ✓" : "Pinjam"} <ArrowUpRight size={14} />
                        </button>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          ) : (
            <div className="empty-state">
              <div className="empty-icon"><Search size={23} /></div>
              <h3>{showFavorites ? "Belum ada buku favorit" : "Buku belum ditemukan"}</h3>
              <p>{showFavorites ? "Tekan ikon hati pada buku yang kamu suka untuk menyimpannya di sini." : "Coba kata kunci atau kategori lain, siapa tahu ada cerita menarik di sana."}</p>
              <button className="primary-button small-button" onClick={() => changeNav("Katalog")}>Jelajahi semua buku <ArrowRight size={14} /></button>
            </div>
          )}
        </section>}

        {currentPage === "Pinjaman" && <section className="loans-page content-width reveal">
          <div className="loans-page-heading">
            <div><span className="section-kicker">STATUS PEMINJAMAN</span><h2>{currentLoans.length ? `${currentLoans.length} buku sedang kamu baca` : "Belum ada buku yang dipinjam"}</h2></div>
            {currentLoans.length > 0 && <span className="loan-duration"><Clock3 size={15} /> Masa pinjam 14 hari</span>}
          </div>
          {loansLoading ? (
            <div className="catalog-loading">Memuat daftar pinjaman...</div>
          ) : currentLoans.length > 0 ? (
            <div className="loan-list loan-page-list">
              {currentLoans.map((book) => {
                const dueDate = new Date(book.dueAt);
                return (
                  <div className="loan-row" key={book.id}>
                    <div className={`loan-book-dot cover-${book.color}`}><BookOpen size={15} /></div>
                    <div className="loan-book-copy"><strong>{book.title}</strong><span>Oleh {book.author} · Kembali {dueDate.toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" })}</span></div>
                    <button className="return-button" onClick={() => returnBook(book)}>Kembalikan buku</button>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="empty-state">
              <div className="empty-icon"><Bookmark size={22} /></div>
              <h3>Petualangan membacamu menunggu</h3>
              <p>Pilih buku dari katalog untuk mulai membaca. Semua peminjaman gratis.</p>
              <button className="primary-button small-button" onClick={() => changeNav("Katalog")}>Cari buku <ArrowRight size={14} /></button>
            </div>
          )}
        </section>}

        {currentPage === "Tentang" && <section className="community-section content-width reveal" id="tentang">
          <div className="community-leaf">✳</div>
          <div className="community-copy">
            <span className="section-kicker">LEBIH DARI SEKADAR MEMBACA</span>
            <h2>Setiap halaman punya<br />tempat untuk pulang.</h2>
            <p>Ruang Baca adalah perpustakaan kecil untuk ide-ide besar. Temukan buku yang kamu butuhkan, pinjam gratis, lalu bagikan cerita.</p>
            <button className="community-button" onClick={() => notify("Terima kasih sudah menjadi bagian dari Ruang Baca!")}>Kenali Ruang Baca <ArrowRight size={15} /></button>
          </div>
          <div className="community-side">
            <div className="community-stat"><strong>01</strong><span>Temukan buku<br />yang memanggilmu</span></div>
            <div className="community-stat"><strong>02</strong><span>Pinjam, baca,<br />nikmati waktumu</span></div>
            <div className="community-stat"><strong>03</strong><span>Kembalikan cerita,<br />teruskan kebaikan</span></div>
            <span className="community-line" />
          </div>
        </section>}
      </main>

      <footer className="site-footer reveal">
        <Link className="brand footer-brand" to="/" onClick={() => changeNav("Beranda")}><span className="brand-mark"><BookOpen size={17} /></span><span>ruang<span className="brand-light">baca</span></span></Link>
        <span className="footer-note">Dibuat dengan rasa ingin tahu & secangkir teh.</span>
        <span className="footer-copy">© 2025 Ruang Baca. Temukan ceritamu.</span>
      </footer>

      {selectedBook && (
        <div className="modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) setSelectedBook(null); }}>
          <section className="book-modal" role="dialog" aria-modal="true" aria-labelledby="modal-title">
            <button className="modal-close" onClick={() => setSelectedBook(null)} aria-label="Tutup"><X size={19} /></button>
            <div className={`modal-cover cover-${selectedBook.color}`}>
              <span className="cover-topline"><span>RUANG BACA</span><span>{selectedBook.year}</span></span>
              <span className="cover-art-shape cover-shape-one" /><span className="cover-art-shape cover-shape-two" />
              <span className="cover-title">{selectedBook.coverTitle.split("\n").map((line) => <span key={line}>{line}</span>)}</span>
              <span className="cover-subtitle">{selectedBook.coverSubtitle}</span>
              <span className="cover-edition">KOLEKSI PILIHAN</span>
            </div>
            <div className="modal-book-info">
              <span className="section-kicker">{selectedBook.category} · {selectedBook.year}</span>
              <h2 id="modal-title">{selectedBook.title}</h2>
              <p className="modal-author">oleh {selectedBook.author}</p>
              <div className="modal-rating">★ {selectedBook.rating} <span>·</span> Favorit pembaca Ruang Baca</div>
              <p className="modal-description">{selectedBook.note}</p>
              <div className={`modal-availability ${selectedBook.available ? "available" : "unavailable"}`}><i /> {selectedBook.available ? "Tersedia untuk dipinjam" : selectedBook.activeLoans > 0 ? "Sedang dipinjam" : "Belum tersedia"}</div>
              <div className="loan-note"><Clock3 size={15} /> Masa peminjaman 14 hari · Gratis</div>
              <button className="primary-button modal-borrow" onClick={() => borrowBook(selectedBook)} disabled={!selectedBook.available}>
                {loans.some((loan) => loan.bookId === selectedBook.id) ? "Sudah dipinjam" : selectedBook.available ? "Pinjam buku ini" : "Sedang dipinjam"}
                {selectedBook.available && <ArrowRight size={16} />}
              </button>
              <button className="modal-favorite" onClick={() => toggleFavorite(selectedBook)}>
                <Heart size={15} fill={favorites.includes(selectedBook.id) ? "currentColor" : "none"} />
                {favorites.includes(selectedBook.id) ? "Tersimpan di favorit" : "Simpan ke favorit"}
              </button>
            </div>
          </section>
        </div>
      )}

      {showLogin && (
        <div className="modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) closeLogin(); }}>
          <section className="login-modal" role="dialog" aria-modal="true" aria-labelledby="login-title">
            <button className="modal-close" onClick={closeLogin} aria-label="Tutup login"><X size={19} /></button>
            <div className="login-icon"><BookOpen size={21} /></div>
            <span className="section-kicker">{location.pathname === navPaths.Admin ? "AKSES ADMIN" : authMode === "register" ? "GABUNG RUANG BACA" : "SELAMAT DATANG KEMBALI"}</span>
            <h2 id="login-title">{authMode === "register" ? "Buat akun pembaca." : location.pathname === navPaths.Admin ? "Masuk sebagai admin." : "Masuk dulu, ya."}</h2>
            <p className="login-description">
              {pendingBook
                ? `Masuk untuk melanjutkan peminjaman “${pendingBook.title}”.`
                : location.pathname === navPaths.Admin
                  ? "Gunakan akun admin yang dikonfigurasi untuk perpustakaan ini."
                  : authMode === "register"
                    ? "Daftar sebagai anggota untuk meminjam dan mengelola buku favorit."
                    : "Masuk ke Ruang Baca dan lanjutkan petualangan membacamu."}
            </p>
            <form className="login-form" onSubmit={signIn}>
              {authMode === "register" && (
                <label>
                  Nama
                  <input value={loginName} onChange={(event) => setLoginName(event.target.value)} autoComplete="name" maxLength={80} required />
                </label>
              )}
              <label>
                Email
                <input
                  type="email"
                  autoComplete="email"
                  value={loginEmail}
                  onChange={(event) => setLoginEmail(event.target.value)}
                  placeholder="nama@email.com"
                  required
                />
              </label>
              <label>
                Kata sandi
                <input
                  type="password"
                  autoComplete="current-password"
                  value={loginPassword}
                  onChange={(event) => setLoginPassword(event.target.value)}
                  placeholder="Minimal 8 karakter"
                  minLength={8}
                  required
                />
              </label>
              {loginError && <p className="login-error" role="alert">{loginError}</p>}
              <button className="primary-button login-submit" type="submit">
                {authMode === "register" ? "Buat akun dan lanjutkan" : "Masuk dan lanjutkan"} <ArrowRight size={15} />
              </button>
            </form>
            {location.pathname !== navPaths.Admin && (
              <button
                className="auth-mode-toggle"
                onClick={() => {
                  setAuthMode(authMode === "register" ? "login" : "register");
                  setLoginError("");
                }}
              >
                {authMode === "register" ? "Sudah punya akun? Masuk" : "Belum punya akun? Daftar"}
              </button>
            )}
            <p className="login-demo-note">Akun dikelola oleh server perpustakaan. Kata sandi disimpan dalam bentuk hash, bukan teks asli.</p>
          </section>
        </div>
      )}

      {toast && <div className="toast-message"><span><Check size={14} /></span>{toast}</div>}
    </div>
  );
}

export default App;
