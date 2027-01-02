import { Fragment, useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Link, NavLink, Route, Routes, useLocation, useNavigate, useSearchParams } from "react-router-dom";
import {
  ArrowRight,
  BookOpen,
  CalendarDays,
  ChevronRight,
  Clock3,
  Camera,
  Eye,
  EyeOff,
  Heart,
  Globe,
  Home,
  Library,
  Mail,
  Menu,
  Moon,
  Search,
  Sun,
  Users,
  X,
} from "lucide-react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Lenis from "lenis";
import { motion } from "motion/react";
import BookCover from "./BookCover.jsx";
import FanBookShowcase from "./FanBookShowcase.jsx";
import TunnelBookSlider from "./TunnelBookSlider.jsx";
import "./library.css";

gsap.registerPlugin(ScrollTrigger);

const categories = ["Semua", "Fiksi", "Pendidikan", "Sains", "Sejarah", "Teknologi"];
const QRIS_IMAGE = "data:image/svg+xml;utf8," + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="280" height="280" viewBox="0 0 280 280"><rect width="280" height="280" fill="#fff"/><rect x="18" y="18" width="70" height="70" fill="#123654"/><rect x="192" y="18" width="70" height="70" fill="#123654"/><rect x="18" y="192" width="70" height="70" fill="#123654"/><rect x="36" y="36" width="34" height="34" fill="#fff"/><rect x="210" y="36" width="34" height="34" fill="#fff"/><rect x="36" y="210" width="34" height="34" fill="#fff"/><g fill="#123654"><rect x="105" y="25" width="18" height="18"/><rect x="140" y="25" width="18" height="18"/><rect x="105" y="60" width="18" height="18"/><rect x="158" y="70" width="18" height="18"/><rect x="105" y="105" width="18" height="18"/><rect x="140" y="105" width="18" height="18"/><rect x="175" y="105" width="18" height="18"/><rect x="105" y="140" width="18" height="18"/><rect x="140" y="140" width="18" height="18"/><rect x="175" y="140" width="18" height="18"/><rect x="105" y="175" width="18" height="18"/><rect x="140" y="175" width="18" height="18"/><rect x="210" y="105" width="18" height="18"/><rect x="245" y="140" width="18" height="18"/><rect x="210" y="175" width="18" height="18"/><rect x="245" y="210" width="18" height="18"/><rect x="175" y="245" width="18" height="18"/><rect x="105" y="245" width="18" height="18"/></g><text x="140" y="270" text-anchor="middle" font-family="Arial" font-size="18" font-weight="bold" fill="#e88632">QRIS</text></svg>`);

const sampleBooks = [
  { id: "1", title: "Laskar Pelangi", author: "Andrea Hirata", isbn: "9789793062792", category: "Fiksi", year: 2005, publisher: "Bentang Pustaka", location: "RAK F-01", stock: 5, status: "Tersedia", rating: 4.9, cover: "coral", synopsis: "Kisah sepuluh anak dari keluarga miskin di Belitung yang berjuang menuntut ilmu dan mempertahankan mimpi.", tag: "Terpopuler", coverImage: "https://static.mizanstore.com/d/img/book/cover/BT-567-cov1.jpg" },
  { id: "2", title: "Filosofi Teras", author: "Henry Manampiring", isbn: "9786024125189", category: "Pendidikan", year: 2018, publisher: "Kompas", location: "RAK P-12", stock: 3, status: "Tersedia", rating: 4.8, cover: "navy", synopsis: "Panduan praktis menerapkan filsafat Stoik untuk menghadapi kecemasan dan membangun ketenangan.", tag: "Pilihan", coverImage: "https://cdn.gramedia.com/uploads/picture_meta/2023/11/27/kjf6cgigkomf6sy9o5qauu.jpg" },
  { id: "3", title: "Bumi Manusia", author: "Pramoedya Ananta Toer", isbn: "9789799731232", category: "Sejarah", year: 1980, publisher: "Hasta Mitra", location: "RAK S-04", stock: 0, status: "Habis", rating: 4.9, cover: "gold", synopsis: "Novel sejarah tentang cinta, penjajahan, pendidikan, dan pergulatan manusia dalam masa kolonial.", tag: "Klasik", coverImage: "https://static.mizanstore.com/d/img/book/cover/bumi-manusia.jpg" },
  { id: "4", title: "Atomic Habits", author: "James Clear", isbn: "9780735211292", category: "Pendidikan", year: 2018, publisher: "Penguin Random House", location: "RAK P-18", stock: 4, status: "Tersedia", rating: 4.8, cover: "cream", synopsis: "Cara kecil yang konsisten dapat menghasilkan perubahan luar biasa melalui kebiasaan yang baik.", tag: "Baru" },
  { id: "5", title: "Sapiens", author: "Yuval Noah Harari", isbn: "9780062316097", category: "Sejarah", year: 2011, publisher: "Harper", location: "RAK S-09", stock: 2, status: "Tersedia", rating: 4.7, cover: "sage", synopsis: "Penjelajahan singkat sejarah manusia dari masa berburu hingga peradaban modern.", tag: "Populer" },
  { id: "6", title: "A Brief History of Time", author: "Stephen Hawking", isbn: "9780553380163", category: "Sains", year: 1988, publisher: "Bantam", location: "RAK I-03", stock: 1, status: "Tersedia", rating: 4.8, cover: "blue", synopsis: "Penjelasan mudah tentang waktu, ruang, lubang hitam, dan asal-usul alam semesta.", tag: "Sains" },
  { id: "7", title: "Clean Code", author: "Robert C. Martin", isbn: "9780132350884", category: "Teknologi", year: 2008, publisher: "Prentice Hall", location: "RAK T-07", stock: 0, status: "Habis", rating: 4.7, cover: "navy", synopsis: "Prinsip, pola, dan praktik untuk menulis kode yang mudah dibaca, dipelihara, dan diuji.", tag: "Teknologi" },
  { id: "8", title: "Algoritma & Pemrograman", author: "Rinaldi Munir", isbn: "9789797631435", category: "Teknologi", year: 2016, publisher: "Informatika", location: "RAK T-11", stock: 6, status: "Tersedia", rating: 4.6, cover: "coral", synopsis: "Dasar algoritma, struktur data, dan pemrograman untuk pembelajaran teknik informatika.", tag: "Kuliah", coverImage: "https://opac.perpusnas.go.id/uploaded_files/sampul_koleksi/original/Monograf/1160358.jpg" },
  { id: "9", title: "Pulang", author: "Leila S. Chudori", isbn: "9786020308823", category: "Fiksi", year: 2012, publisher: "Gramedia", location: "RAK F-15", stock: 3, status: "Tersedia", rating: 4.7, cover: "gold", synopsis: "Cerita keluarga, pengasingan, politik, dan perjalanan pulang seorang manusia yang kehilangan rumah.", tag: "Fiksi", coverImage: "https://upload.wikimedia.org/wikipedia/commons/c/ca/Book_Cover_Pulang_by_Leila_S_Chudori.jpg" },
  { id: "10", title: "Psikologi Pendidikan", author: "Santrock", isbn: "9780073376408", category: "Pendidikan", year: 2011, publisher: "McGraw-Hill", location: "RAK P-21", stock: 2, status: "Tersedia", rating: 4.5, cover: "sage", synopsis: "Kajian psikologi yang membantu pendidik memahami perkembangan, motivasi, dan pembelajaran.", tag: "Pendidikan", coverImage: "https://covers.openlibrary.org/b/id/8150845-L.jpg" },
  { id: "11", title: "Cosmos", author: "Carl Sagan", isbn: "9780345539434", category: "Sains", year: 1980, publisher: "Random House", location: "RAK I-08", stock: 4, status: "Tersedia", rating: 4.9, cover: "blue", synopsis: "Perjalanan menakjubkan menjelajahi alam semesta dan tempat manusia di dalamnya.", tag: "Sains" },
  { id: "12", title: "Indonesia dalam Arus Sejarah", author: "Taufik Abdullah", isbn: "9789794618491", category: "Sejarah", year: 2012, publisher: "Ichtiar Baru", location: "RAK S-18", stock: 1, status: "Tersedia", rating: 4.6, cover: "cream", synopsis: "Rangkaian sejarah Indonesia melalui perkembangan politik, ekonomi, sosial, dan budaya.", tag: "Sejarah", coverImage: "https://lms.dpk.kepriprov.go.id/resources/cover/2016-01-21_INDONESIA-DALAM-ARUS-SEJARAH-JILID-1-PRASEJARAH-DAUD-ARIS-TANUDIRJOETAL_022031.jpg" },
];

function readTheme() {
  return localStorage.getItem("ppi-theme") || "light";
}

function ScrollWordTitle({ text, breakAfter = -1, accentFrom = 999, tag = "h1", className = "" }) {
    const ref = useRef(null);
    const Tag = tag;
    const words = text.split(" ");

    useEffect(() => {
      const elements = ref.current?.querySelectorAll(".scroll-word");
      if (!elements?.length) return;
      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
        gsap.set(elements, { opacity: 1, yPercent: 0, rotationX: 0 });
        return;
      }
      const context = gsap.context(() => {
        gsap.fromTo(elements,
          { opacity: 0, yPercent: 115, rotationX: -35 },
          {
            opacity: 1,
            yPercent: 0,
            rotationX: 0,
            duration: .65,
            stagger: .065,
            ease: "power3.out",
            scrollTrigger: {
              trigger: ref.current,
              start: "top 82%",
              toggleActions: "play none none reverse",
            },
          },
        );
      }, ref);
      return () => context.revert();
    }, [text]);

    return (
      <Tag ref={ref} className={`scroll-word-title ${className}`}>
        {words.map((word, index) => (
          <Fragment key={`${word}-${index}`}>
            <span className={`scroll-word ${index >= accentFrom ? "scroll-word-accent" : ""}`}>{word}</span>
            {index === breakAfter ? <br /> : index < words.length - 1 ? " " : ""}
          </Fragment>
        ))}
      </Tag>
    );
}

function readSession() {
  try {
    return JSON.parse(localStorage.getItem("ppi-session") || "null");
  } catch {
    return null;
  }
}

function AppLogo() {
  return (
    <Link className="app-logo" to="/" aria-label="Perpustakaan Pendidikan Indonesia beranda">
      <span className="logo-mark"><Library size={22} /></span>
      <span className="logo-copy"><strong>Perpustakaan</strong><small>Pendidikan Indonesia</small></span>
    </Link>
  );
}

function PublicShell({ children }) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [theme, setTheme] = useState(readTheme);
  const navigate = useNavigate();
  const location = useLocation();
  const session = readSession();
  const standalone = location.pathname === "/login" || location.pathname.startsWith("/anggota") || location.pathname.startsWith("/admin");

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    localStorage.setItem("ppi-theme", theme);
  }, [theme]);

  useEffect(() => {
    const lenis = new Lenis({
      autoRaf: true,
      smoothWheel: true,
      duration: 1.15,
      wheelMultiplier: .95,
    });
    const update = () => ScrollTrigger.update();
    lenis.on("scroll", update);
    return () => {
      lenis.off("scroll", update);
      lenis.destroy();
    };
  }, []);

  useEffect(() => {
    const elements = document.querySelectorAll(".reveal");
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
    }, { threshold: 0.12, rootMargin: "0px 0px -6% 0px" });
    elements.forEach((element) => observer.observe(element));
    return () => observer.disconnect();
  }, [location.pathname]);

  if (standalone) return <div className="ppi-app role-app page-enter">{children}</div>;

  function navigateHome() {
    setMenuOpen(false);
    navigate("/");
  }

  function openCatalog() {
    setMenuOpen(false);
    navigate("/katalog");
  }

  return (
    <div className="ppi-app">
      <header className="ppi-header">
        <div className="ppi-container header-inner">
          <AppLogo />
          <button className="menu-toggle" onClick={() => setMenuOpen(!menuOpen)} aria-label="Buka menu">
            {menuOpen ? <X /> : <Menu />}
          </button>
          <nav className={`main-menu ${menuOpen ? "menu-open" : ""}`} aria-label="Navigasi utama">
            <NavLink to="/" end onClick={() => setMenuOpen(false)}>Beranda</NavLink>
            <button className="menu-button" onClick={openCatalog}>Katalog</button>
            <NavLink to="/tentang" onClick={() => setMenuOpen(false)}>Tentang</NavLink>
            <NavLink to="/kontak" onClick={() => setMenuOpen(false)}>Kontak</NavLink>
          </nav>
          <div className="header-actions">
            <button className="theme-toggle" onClick={() => setTheme(theme === "light" ? "dark" : "light")} aria-label="Ganti tema">
              {theme === "light" ? <Moon size={18} /> : <Sun size={18} />}
            </button>
            <Link className="login-button" to={session?.role === "admin" ? "/admin/dashboard" : session ? "/anggota/dashboard" : "/login"} onClick={() => setMenuOpen(false)}>{session ? "Dashboard" : "Masuk"} <ArrowRight size={15} /></Link>
          </div>
        </div>
      </header>
      <main key={`${location.pathname}${location.search}`} className="page-enter">{children}</main>
      <footer className="ppi-footer">
        <div className="ppi-container footer-grid">
          <div><AppLogo /><p>Tempat belajar, membaca, dan bertumbuh untuk seluruh masyarakat Indonesia.</p></div>
          <div><strong>Navigasi</strong><Link to="/">Beranda</Link><button className="footer-link" onClick={openCatalog}>Katalog</button><Link to="/tentang">Tentang</Link><Link to="/kontak">Kontak</Link></div>
          <div><strong>Jam buka</strong><span>Senin–Jumat: 08.00–20.00</span><span>Sabtu: 08.00–15.00</span><span>Minggu: Tutup</span></div>
          <div><strong>Ikuti kami</strong><div className="social-row"><a href="https://facebook.com" aria-label="Facebook"><Globe /></a><a href="https://instagram.com" aria-label="Instagram"><Camera /></a><a href="mailto:info@ppi.local" aria-label="Email"><Mail /></a></div></div>
        </div>
        <div className="ppi-container footer-bottom"><span>© 2026 Perpustakaan Pendidikan Indonesia</span><button onClick={navigateHome}>Kembali ke beranda</button></div>
      </footer>
    </div>
  );
}

function HomePage() {
  const navigate = useNavigate();
  const homeRef = useRef(null);

  useEffect(() => {
    const root = homeRef.current;
    if (!root) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const ctx = gsap.context(() => {
      root.querySelectorAll(".home-scroll-section").forEach((section) => {
        gsap.fromTo(
          section,
          { opacity: 0.12, y: 56, scale: 0.965 },
          {
            opacity: 1,
            y: 0,
            scale: 1,
            ease: "none",
            scrollTrigger: {
              trigger: section,
              start: "top 92%",
              end: "top 38%",
              scrub: 0.65,
            },
          },
        );
      });

      const staggerGroups = [
        ".category-grid .category-card",
        ".home-book-grid .book-card",
        ".stats-grid > div",
      ];
      staggerGroups.forEach((selector) => {
        const items = root.querySelectorAll(selector);
        if (!items.length) return;
        gsap.fromTo(
          items,
          { opacity: 0, y: 34 },
          {
            opacity: 1,
            y: 0,
            duration: 0.55,
            stagger: 0.07,
            ease: "power3.out",
            scrollTrigger: {
              trigger: items[0].parentElement,
              start: "top 84%",
              end: "bottom 15%",
              toggleActions: "play reverse play reverse",
            },
          },
        );
      });
    }, homeRef);

    ScrollTrigger.refresh();
    return () => ctx.revert();
  }, []);
  const [search, setSearch] = useState("");
  const loansForStats = (() => {
    try {
      return JSON.parse(localStorage.getItem("ppi-loans") || "[]");
    } catch {
      return [];
    }
  })();

  function submitSearch(event) {
    event.preventDefault();
    const query = search.trim();
    navigate(query ? `/katalog?q=${encodeURIComponent(query)}` : "/katalog");
  }

  function scrollToCatalog(category) {
    navigate(category ? `/katalog?kategori=${encodeURIComponent(category)}` : "/katalog");
  }

  return (
    <div ref={homeRef} className="home-scroll-root">
      <section className="hero is-visible">
        <div className="ppi-container hero-grid">
          <div className="hero-copy">
            <span className="eyebrow"><span /> PERPUSTAKAAN UNTUK SEMUA</span>
            <ScrollWordTitle text="Temukan ilmu. Mulai perjalananmu." breakAfter={1} accentFrom={2} className="hero-title" />
            <p>Jelajahi ribuan koleksi buku, pinjam dengan mudah, dan tumbuhkan kebiasaan membaca setiap hari.</p>
            <form className="hero-search" onSubmit={submitSearch}>
              <Search size={20} />
              <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Cari judul, penulis, atau ISBN..." aria-label="Cari buku" />
              <button type="submit">Cari buku <ArrowRight size={16} /></button>
            </form>
            <div className="hero-trust"><span><Users /> 3 anggota aktif</span><span><BookOpen /> {sampleBooks.length} buku koleksi</span></div>
          </div>
          <div className="hero-visual">
            <div className="hero-glow" />
            <div className="hero-circle" />
            <Link to="/katalog/1" className="hero-book hero-book-one" aria-label="Lihat buku Laskar Pelangi">
              <BookCover book={sampleBooks[0]} eager className="hero-book-cover" />
            </Link>
            <Link to="/katalog/4" className="hero-book hero-book-two" aria-label="Lihat buku Atomic Habits">
              <BookCover book={sampleBooks[3]} eager className="hero-book-cover" />
            </Link>
            <div className="hero-card"><Clock3 /><span><strong>Buka hari ini</strong><small>08.00–20.00</small></span></div>
          </div>
        </div>
      </section>
      <div className="home-scroll-section"><TunnelBookSlider books={sampleBooks} /></div>
      <section className="ppi-section home-scroll-section">
        <div className="ppi-container">
          <div className="section-heading"><div><span className="kicker">JELAJAHI KOLEKSI</span><ScrollWordTitle text="Kategori populer" tag="h2" /></div><button className="section-link" onClick={() => scrollToCatalog()}>Lihat katalog <ArrowRight size={16} /></button></div>
          <div className="category-grid">{categories.slice(1).map((category, index) => <button onClick={() => scrollToCatalog(category)} className={`category-card category-${index}`} key={category}><span><BookOpen /></span><strong>{category}</strong><small>{sampleBooks.filter((book) => book.category === category).length} buku</small><ChevronRight /></button>)}</div>
        </div>
      </section>
      <section className="ppi-section book-section home-scroll-section">
        <div className="ppi-container">
          <div className="section-heading"><div><span className="kicker">BARU DI KOLEKSI</span><ScrollWordTitle text="Buku terbaru" tag="h2" /></div><button className="section-link" onClick={() => scrollToCatalog()}>Lihat semua <ArrowRight size={16} /></button></div>
          <div className="book-grid home-book-grid">{sampleBooks.slice(3, 7).map((book) => <BookCard key={book.id} book={book} />)}</div>
        </div>
      </section>
      <section className="ppi-section soft-section home-scroll-section">
        <div className="ppi-container">
          <div className="section-heading"><div><span className="kicker">PALING DIBACA</span><ScrollWordTitle text="Buku favorit" tag="h2" /></div><button className="section-link" onClick={() => scrollToCatalog()}>Lihat semua <ArrowRight size={16} /></button></div>
          <FanBookShowcase books={sampleBooks} />
        </div>
      </section>
      <section className="ppi-section soft-section home-scroll-section">
        <div className="ppi-container stats-grid">
          <div><strong><CountUp target={sampleBooks.length}></CountUp></strong><span>Koleksi buku</span></div><div><strong><CountUp target={3}></CountUp></strong><span>Anggota aktif</span></div><div><strong><CountUp target={loansForStats.length}></CountUp></strong><span>Transaksi aktif</span></div><div><strong>08.00–20.00</strong><span>Jam layanan</span></div>
        </div>
      </section>
      <section className="ppi-section home-scroll-section">
        <div className="ppi-container split-banner">
          <div><span className="kicker">BELAJAR TANPA BATAS</span><ScrollWordTitle text="Perpustakaan yang selalu siap menemani." tag="h2" /><p>Temukan buku terbaru, ajukan peminjaman, pantau jatuh tempo, dan kelola aktivitas membaca dalam satu tempat.</p><button className="primary-button" onClick={() => scrollToCatalog()}>Mulai jelajahi <ArrowRight size={16} /></button></div>
          <div className="banner-illustration"><CalendarDays /><span>Jadwal<br />membaca<br />hari ini</span></div>
        </div>
      </section>
    </div>
  );
}

function CatalogPage() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const [search, setSearch] = useState(params.get("q") || "");
  const [loading, setLoading] = useState(true);
  const category = params.get("kategori") || "Semua";
  const year = params.get("tahun") || "Semua";
  const availability = params.get("stok") || "Semua";
  const sort = params.get("urut") || "terbaru";

  useEffect(() => {
    setLoading(true);
    const timer = window.setTimeout(() => setLoading(false), 260);
    return () => window.clearTimeout(timer);
  }, [params.toString()]);

  const filtered = useMemo(() => {
    const query = (params.get("q") || "").trim().toLowerCase();
    let result = sampleBooks.filter((book) => {
      const matchQuery = !query || `${book.title} ${book.author} ${book.isbn}`.toLowerCase().includes(query);
      const matchCategory = category === "Semua" || book.category === category;
      const matchYear = year === "Semua" || String(book.year) === year;
      const matchAvailability = availability === "Semua" || (availability === "Tersedia" ? book.stock > 0 : book.stock === 0);
      return matchQuery && matchCategory && matchYear && matchAvailability;
    });
    if (sort === "judul") result = [...result].sort((a, b) => a.title.localeCompare(b.title));
    if (sort === "populer") result = [...result].sort((a, b) => b.rating - a.rating);
    if (sort === "terbaru") result = [...result].sort((a, b) => b.year - a.year);
    return result;
  }, [availability, category, params, sort, year]);

  const visible = filtered;

  function borrowFromCatalog(book) {
    const session = readSession();
    localStorage.setItem("ppi-pending-book", book.id);
    if (!session) navigate("/login");
    else if (session.role === "member") navigate(`/anggota/dashboard?pinjam=${book.id}`);
    else navigate("/admin/dashboard");
  }

  function updateParams(next, resetPage = true) {
    const nextParams = new URLSearchParams(params);
    Object.entries(next).forEach(([key, value]) => {
      if (!value || value === "Semua" || value === "terbaru") nextParams.delete(key);
      else nextParams.set(key, value);
    });
    if (resetPage) nextParams.delete("halaman");
    navigate(`/katalog?${nextParams.toString()}`, { replace: true });
  }

  function submitSearch(event) {
    event.preventDefault();
    updateParams({ q: search.trim() });
  }

  return (
    <section className="ppi-section catalog-page">
      <div className="ppi-container">
        <span className="kicker">KATALOG PERPUSTAKAAN</span>
        <ScrollWordTitle text="Temukan bacaan berikutnya" />
        <p className="page-lead">Cari berdasarkan judul, penulis, atau ISBN, lalu gunakan filter untuk menemukan buku yang tepat.</p>
        <form className="catalog-search" onSubmit={submitSearch}><Search /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Cari judul, penulis, atau ISBN..." /><button>Cari</button></form>
        <div className="catalog-layout">
          <aside className="filter-panel">
            <div className="filter-title"><strong>Filter buku</strong><button onClick={() => { setSearch(""); navigate("/katalog"); }}>Reset</button></div>
            <label>Kategori<select value={category} onChange={(event) => updateParams({ kategori: event.target.value })}>{categories.map((item) => <option key={item}>{item}</option>)}</select></label>
            <label>Tahun<select value={year} onChange={(event) => updateParams({ tahun: event.target.value })}><option>Semua</option>{[2005, 2011, 2012, 2016, 2018, 2020, 2021, 2022, 2023, 2024].map((item) => <option key={item}>{item}</option>)}</select></label>
            <label>Ketersediaan<select value={availability} onChange={(event) => updateParams({ stok: event.target.value })}><option>Semua</option><option>Tersedia</option><option>Habis</option></select></label>
          </aside>
          <div className="catalog-results">
            <div className="result-toolbar"><span>{filtered.length} buku ditemukan</span><label>Urutkan<select value={sort} onChange={(event) => updateParams({ urut: event.target.value })}><option value="terbaru">Terbaru</option><option value="populer">Terpopuler</option><option value="judul">Judul A–Z</option></select></label></div>
            {loading ? <div className="book-grid catalog-book-grid">{Array.from({ length: 8 }, (_, index) => <div className="skeleton-card" key={index}><i /><span /><span /></div>)}</div> : visible.length ? <div className="book-grid catalog-book-grid">{visible.map((book) => <BookCard key={book.id} book={book} showBorrow onBorrow={() => borrowFromCatalog(book)} />)}</div> : <div className="empty-state"><Search /><h2>Hasil pencarian kosong</h2><p>Coba kata kunci, kategori, tahun, atau ketersediaan lain.</p><button className="primary-button" onClick={() => { setSearch(""); navigate("/katalog"); }}>Tampilkan semua buku</button></div>}
          </div>
        </div>
      </div>
    </section>
  );
}

function BookCard({ book, showBorrow = false, onBorrow, borrowDisabled = false, borrowLabel }) {
  return (
    <motion.article
      className="book-card"
      initial={{ opacity: 0, y: 28 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: .14 }}
      transition={{ duration: .52, ease: [.22,.75,.25,1] }}
      whileHover={{ y: -7, boxShadow: "0 18px 42px rgba(20,55,84,.18)" }}
    >
      <Link className="book-cover-link" to={`/katalog/${book.id}`}>
        <BookCover book={book} className="book-cover">
          <span className="cover-tag">{book.tag}</span>
        </BookCover>
      </Link>
      <div className="book-card-copy"><span>{book.category} · {book.year}</span><Link to={`/katalog/${book.id}`}>{book.title}</Link><small>{book.author}</small><div><b className={book.stock ? "in-stock" : "out-stock"}>{book.stock ? "Tersedia" : "Stok habis"}</b><span>★ {book.rating}</span></div>{showBorrow && <button className="catalog-borrow-button" disabled={!book.stock || borrowDisabled} onClick={onBorrow}>{borrowLabel || (book.stock ? "Pinjam" : "Stok habis")} <ArrowRight size={13} /></button>}</div>
    </motion.article>
  );
}

function BookDetail({ id }) {
  const navigate = useNavigate();
  const book = sampleBooks.find((item) => item.id === id);
  if (!book) return <NotFound />;
  const related = sampleBooks.filter((item) => item.id !== book.id && item.category === book.category).slice(0, 4);
  return (
    <section className="ppi-section detail-page">
      <div className="ppi-container">
        <Link className="back-link" to="/katalog">← Kembali ke katalog</Link>
        <div className="detail-grid">
          <BookCover book={book} eager className="detail-cover" />
          <div className="detail-copy"><span className="kicker">{book.category} · {book.year}</span><h1>{book.title}</h1><p className="detail-author">oleh {book.author}</p><div className="detail-rating">★ {book.rating} <span>· {book.stock ? `${book.stock} kopi tersedia` : "Stok habis"}</span></div><p className="detail-synopsis">{book.synopsis}</p><div className="detail-meta"><div><span>Penulis</span><strong>{book.author}</strong></div><div><span>Penerbit</span><strong>{book.publisher}</strong></div><div><span>Tahun</span><strong>{book.year}</strong></div><div><span>ISBN</span><strong>{book.isbn}</strong></div><div><span>Lokasi rak</span><strong>{book.location}</strong></div><div><span>Stok</span><strong>{book.stock} buku</strong></div></div><button className="primary-button detail-borrow" disabled={!book.stock} onClick={() => {
            const session = readSession();
            localStorage.setItem("ppi-pending-book", book.id);
            if (!session) navigate("/login");
            else if (session.role === "member") navigate(`/anggota/dashboard?pinjam=${book.id}`);
            else navigate("/admin/dashboard");
          }}>{book.stock ? "Pinjam buku" : "Stok habis"} <ArrowRight size={16} /></button>{!book.stock && <p className="stock-note">Stok sedang habis. Silakan pilih buku lain atau coba lagi nanti.</p>}</div>
        </div>
        <div className="related-section"><div className="section-heading"><div><span className="kicker">MUNGKIN KAMU SUKA</span><h2>Buku terkait</h2></div></div><div className="book-grid related-grid">{(related.length ? related : sampleBooks.filter((item) => item.id !== book.id).slice(0, 4)).map((item) => <BookCard key={item.id} book={item} />)}</div></div>
      </div>
    </section>
  );
}

function CountUp({ target, suffix = "" }) {
  const [value, setValue] = useState(0);
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setValue(target);
      return;
    }
    const start = performance.now();
    const duration = 900;
    let frame;
    function tick(now) {
      const progress = Math.min(1, (now - start) / duration);
      setValue(Math.round(target * (1 - Math.pow(1 - progress, 3))));
      if (progress < 1) frame = requestAnimationFrame(tick);
    }
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [target]);
  return <>{value.toLocaleString("id-ID")}{suffix}</>;
}

function SimplePage({ kicker, title, text }) {
  return <section className="ppi-section inner-page"><div className="ppi-container"><span className="kicker">{kicker}</span><h1>{title}</h1><p className="page-lead">{text}</p><div className="foundation-note"><BookOpen /><div><strong>Fondasi tahap 1 siap</strong><span>Konten lengkap akan ditambahkan pada tahap berikutnya.</span></div></div></div></section>;
}

function LoginPage() {
  const navigate = useNavigate();
  const [mode, setMode] = useState("login");
  const [name, setName] = useState("");
  const [nim, setNim] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  function resetMessages() {
    setError("");
    setSuccess("");
  }

  function changeMode(next) {
    setMode(next);
    resetMessages();
  }

  async function submit(event) {
    event.preventDefault();
    resetMessages();
    const normalizedEmail = email.trim().toLowerCase();
    const demoAccounts = [
      { email: "anggota@ppi.local", password: "anggota123", role: "member", name: "Anggota Uji", nim: "20260001" },
      { email: "admin@ppi.local", password: "admin123", role: "admin", name: "Admin Uji", nim: "ADMIN" },
    ];
    let savedAccounts = [];
    try {
      savedAccounts = JSON.parse(localStorage.getItem("ppi-accounts") || "[]");
    } catch {
      savedAccounts = [];
    }

    if (mode === "forgot") {
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
        setError("Masukkan alamat email yang valid.");
        return;
      }
      try {
        const response = await fetch("/api/auth/forgot", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email: normalizedEmail }),
        });
        const data = await response.json();
        setSuccess(data.message || "Jika email terdaftar, tautan pemulihan telah dikirim.");
      } catch {
        setSuccess("Jika email terdaftar, tautan pemulihan kata sandi telah dikirim.");
      }
      return;
    }

    if (mode === "register") {
      if (name.trim().length < 3) {
        setError("Nama lengkap minimal 3 karakter.");
        return;
      }
      if (!/^[A-Za-z0-9]{5,20}$/.test(nim.trim())) {
        setError("NIM/NIS harus 5–20 karakter huruf atau angka.");
        return;
      }
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
        setError("Masukkan alamat email yang valid.");
        return;
      }
      if (password.length < 8) {
        setError("Kata sandi minimal 8 karakter.");
        return;
      }
      if (password !== confirm) {
        setError("Konfirmasi kata sandi tidak sama.");
        return;
      }
      if ([...demoAccounts, ...savedAccounts].some((account) => account.email === normalizedEmail)) {
        setError("Email ini sudah terdaftar. Silakan masuk.");
        return;
      }
      try {
        const response = await fetch("/api/auth/register", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email: normalizedEmail, name: name.trim(), nim: nim.trim(), password }),
        });
        const data = await response.json();
        if (!response.ok) {
          setError(data.error || "Pendaftaran gagal.");
          return;
        }
        localStorage.setItem("ppi-session", JSON.stringify({ email: data.user.email, role: data.user.role, name: data.user.name }));
        navigate("/anggota/dashboard");
      } catch {
        const account = { email: normalizedEmail, password, role: "member", name: name.trim(), nim: nim.trim() };
        localStorage.setItem("ppi-accounts", JSON.stringify([...savedAccounts, account]));
        localStorage.setItem("ppi-session", JSON.stringify({ email: normalizedEmail, role: "member", name: account.name }));
        navigate("/anggota/dashboard");
      }
      return;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
      setError("Masukkan alamat email yang valid.");
      return;
    }
    if (!password) {
      setError("Kata sandi wajib diisi.");
      return;
    }
    try {
      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: normalizedEmail, password }),
      });
      const data = await response.json();
      if (!response.ok) {
        const fallback = [...demoAccounts, ...savedAccounts].find((item) => item.email === normalizedEmail && item.password === password);
        if (!fallback) {
          setError(data.error || "Email atau kata sandi salah.");
          return;
        }
        localStorage.setItem("ppi-session", JSON.stringify({ email: fallback.email, role: fallback.role, name: fallback.name }));
        navigate(fallback.role === "admin" ? "/admin/dashboard" : "/anggota/dashboard");
        return;
      }
      localStorage.setItem("ppi-session", JSON.stringify({ email: data.user.email, role: data.user.role, name: data.user.name }));
      const pending = localStorage.getItem("ppi-pending-book");
      localStorage.removeItem("ppi-pending-book");
      navigate(data.user.role === "admin" ? "/admin/dashboard" : pending ? `/anggota/dashboard?pinjam=${pending}` : "/anggota/dashboard");
    } catch {
      const account = [...demoAccounts, ...savedAccounts].find((item) => item.email === normalizedEmail && item.password === password);
      if (!account) {
        setError("Server login belum aktif. Gunakan akun demo atau jalankan backend.");
        return;
      }
      localStorage.setItem("ppi-session", JSON.stringify({ email: account.email, role: account.role, name: account.name }));
      navigate(account.role === "admin" ? "/admin/dashboard" : "/anggota/dashboard");
    }
  }

  return (
    <section className="auth-page">
      <div className="auth-art">
        <Link className="app-logo auth-logo" to="/"><span className="logo-mark"><Library /></span><span className="logo-copy"><strong>Perpustakaan</strong><small>Pendidikan Indonesia</small></span></Link>
        <div className="auth-art-copy">
          <span className="kicker">BELAJAR TANPA BATAS</span>
          <h1>Setiap buku membuka <span>jalan baru.</span></h1>
          <p>Temukan koleksi, kelola peminjaman, dan pantau aktivitas membaca dari satu tempat.</p>
          <div className="auth-benefits">
            <span><BookOpen size={16} /> Koleksi buku lengkap</span>
            <span><Clock3 size={16} /> Peminjaman mudah</span>
            <span><Users size={16} /> Untuk anggota & admin</span>
          </div>
        </div>
        <div className="auth-floating-card" aria-hidden="true">
          <span className="auth-floating-icon"><Library size={22} /></span>
          <div><strong>Ruang membaca digital</strong><small>Akses informasi lebih mudah</small></div>
        </div>
        <span className="auth-quote">“Bacalah. Karena satu halaman dapat mengubah arah perjalanan.”</span>
      </div>
      <div className="auth-panel">
        <div className="auth-card">
          <span className="kicker">{mode === "register" ? "DAFTAR ANGGOTA" : mode === "forgot" ? "PEMULIHAN AKUN" : "LOGIN ANGGOTA / ADMIN"}</span>
          <h2>{mode === "register" ? "Buat akun anggota" : mode === "forgot" ? "Lupa kata sandi?" : "Selamat datang kembali"}</h2>
          <p>{mode === "register" ? "Isi data berikut untuk membuat akun anggota baru." : mode === "forgot" ? "Masukkan email terdaftar untuk menerima tautan pemulihan." : "Masuk untuk melanjutkan aktivitas membaca dan pengelolaan perpustakaan."}</p>
          <form className="auth-form" onSubmit={submit}>
            {mode === "register" && <><label>Nama lengkap<input value={name} onChange={(event) => setName(event.target.value)} placeholder="Nama lengkap" autoComplete="name" required /></label><label>NIM / NIS<input value={nim} onChange={(event) => setNim(event.target.value)} placeholder="Contoh: 20260001" autoComplete="username" required /></label></>}
            <label>Email<input type="email" value={email} onChange={(event) => setEmail(event.target.value)} placeholder="nama@email.com" autoComplete="email" required /></label>
            {mode !== "forgot" && <label>Kata sandi<div className="password-field"><input type={showPassword ? "text" : "password"} value={password} onChange={(event) => setPassword(event.target.value)} placeholder="Minimal 8 karakter" autoComplete={mode === "register" ? "new-password" : "current-password"} minLength={mode === "register" ? 8 : undefined} required /><button type="button" className="password-toggle" onClick={() => setShowPassword(!showPassword)} aria-label="Tampilkan atau sembunyikan kata sandi">{showPassword ? <EyeOff size={16} /> : <Eye size={16} />}</button></div></label>}
            {mode === "register" && <label>Konfirmasi kata sandi<input type="password" value={confirm} onChange={(event) => setConfirm(event.target.value)} placeholder="Ulangi kata sandi" autoComplete="new-password" minLength={8} required /></label>}
            {error && <div className="form-error" role="alert">{error}</div>}
            {success && <div className="form-success" role="status">{success}</div>}
            <button className="primary-button auth-submit" type="submit">{mode === "register" ? "Daftar sekarang" : mode === "forgot" ? "Kirim tautan pemulihan" : "Masuk"} <ArrowRight size={16} /></button>
          </form>
          {mode === "login" && <><button className="forgot-link" onClick={() => changeMode("forgot")}>Lupa kata sandi?</button><div className="auth-switch">Belum punya akun? <button onClick={() => changeMode("register")}>Daftar anggota</button></div></>}
          {mode === "register" && <div className="auth-switch">Sudah punya akun? <button onClick={() => changeMode("login")}>Masuk</button></div>}
          {mode === "forgot" && <div className="auth-switch"><button onClick={() => changeMode("login")}>← Kembali ke masuk</button></div>}
          <Link className="auth-back-home" to="/"><Home size={15} /> Kembali ke beranda</Link>
          {mode === "login" && <div className="demo-accounts"><div className="demo-accounts-head"><strong>Akun uji / admin</strong><button type="button" className="demo-fill-btn" onClick={() => { setEmail("anggota@ppi.local"); setPassword("anggota123"); resetMessages(); }}>Isi akun anggota</button></div><span>Anggota: <b>anggota@ppi.local</b> / <b>anggota123</b></span><span>Admin: gunakan email & kata sandi dari file .env</span></div>}
        </div>
      </div>
    </section>
  );
}

function RolePage({ role }) {
  const navigate = useNavigate();
  const isAdmin = role === "admin";
  return <section className="ppi-section inner-page"><div className="ppi-container"><span className="kicker">{isAdmin ? "STRUKTUR ADMIN" : "STRUKTUR ANGGOTA"}</span><h1>{isAdmin ? "Dashboard admin" : "Dashboard anggota"}</h1><p className="page-lead">Fondasi role siap. Fitur lengkap akan dibuat pada tahap 4 dan 5.</p><button className="primary-button" onClick={() => navigate(isAdmin ? "/admin/buku" : "/anggota/riwayat")}>Buka halaman contoh <ArrowRight size={16} /></button></div></section>;
}

function AdminPage() {
  const location = useLocation();
  const navigate = useNavigate();
  const session = readSession();
  const page = location.pathname.split("/").pop();
  const currentPage = ["dashboard", "buku", "kategori", "anggota", "peminjaman", "pengembalian", "denda", "laporan"].includes(page) ? page : "dashboard";
  const [loans, setLoans] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem("ppi-loans") || "null") || [
        { id: "l1", bookId: "1", status: "Dipinjam", borrowedAt: "2026-12-20", dueAt: "2026-12-27", extended: false },
        { id: "l2", bookId: "4", status: "Menunggu persetujuan", borrowedAt: "", dueAt: "", extended: false },
        { id: "l3", bookId: "9", status: "Dikembalikan", borrowedAt: "2026-11-01", dueAt: "2026-11-08", returnedAt: "2026-11-07", extended: false },
      ];
    } catch (error) {
      console.error("Gagal membaca transaksi lokal.", error);
      return [];
    }
  });
  const [books, setBooks] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem("ppi-admin-books") || "null") || sampleBooks;
    } catch (error) {
      console.error("Gagal membaca buku lokal.", error);
      return sampleBooks;
    }
  });
  const [categories, setCategories] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem("ppi-categories") || "null") || ["Fiksi", "Pendidikan", "Sains", "Sejarah", "Teknologi"];
    } catch (error) {
      console.error("Gagal membaca kategori lokal.", error);
      return ["Fiksi", "Pendidikan", "Sains", "Sejarah", "Teknologi"];
    }
  });
  const [members, setMembers] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem("ppi-members") || "null") || [
        { id: "m1", name: "Anggota Uji", nim: "20260001", email: "anggota@ppi.local", contact: "0812-3456-7890", status: "Aktif", lastActivity: "2026-12-28" },
        { id: "m2", name: "Nadia Putri", nim: "20260002", email: "nadia@example.local", contact: "0813-5555-0102", status: "Tidak Aktif", lastActivity: "2026-06-01" },
        { id: "m3", name: "Raka Wijaya", nim: "20260003", email: "raka@example.local", contact: "0812-9999-0203", status: "Dinonaktifkan", lastActivity: "2026-05-10" },
      ];
    } catch (error) {
      console.error("Gagal membaca anggota lokal.", error);
      return [];
    }
  });
  const [bookForm, setBookForm] = useState(null);
  const [memberForm, setMemberForm] = useState(null);
  const [categoryInput, setCategoryInput] = useState("");
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [detailLoan, setDetailLoan] = useState(null);
  const [rejectTarget, setRejectTarget] = useState(null);
  const [rejectReason, setRejectReason] = useState("");
  const [memberFilter, setMemberFilter] = useState("Semua");
  const [memberAction, setMemberAction] = useState(null);
  const [fineProof, setFineProof] = useState(null);
  const [fineRejectReason, setFineRejectReason] = useState("");
  const [adminLogoutConfirm, setAdminLogoutConfirm] = useState(false);
  const [finePayment, setFinePayment] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem("ppi-fine-payment") || "null") || { status: "Belum Bayar", proof: "", reason: "", attempts: 0 };
    } catch {
      return { status: "Belum Bayar", proof: "", reason: "", attempts: 0 };
    }
  });
  const [toast, setToast] = useState("");
  const [startDate, setStartDate] = useState("2026-12-01");
  const [endDate, setEndDate] = useState("2026-12-31");
  const today = "2026-12-29";

  useEffect(() => {
    if (!session || session.role !== "admin") navigate("/login", { replace: true });
  }, [navigate, session]);
  useEffect(() => localStorage.setItem("ppi-loans", JSON.stringify(loans)), [loans]);
  useEffect(() => localStorage.setItem("ppi-admin-books", JSON.stringify(books)), [books]);
  useEffect(() => localStorage.setItem("ppi-categories", JSON.stringify(categories)), [categories]);
  useEffect(() => localStorage.setItem("ppi-members", JSON.stringify(members)), [members]);
  useEffect(() => localStorage.setItem("ppi-fine-payment", JSON.stringify(finePayment)), [finePayment]);

  function notify(message) {
    setToast(message);
    window.clearTimeout(notify.timeout);
    notify.timeout = window.setTimeout(() => setToast(""), 2600);
  }

  function approveLoan(loan) {
    const due = new Date(`${today}T00:00:00`);
    due.setDate(due.getDate() + 7);
    setLoans(loans.map((item) => item.id === loan.id ? { ...item, status: "Dipinjam", borrowedAt: today, dueAt: due.toISOString().slice(0, 10) } : item));
    notify("Pengajuan disetujui. Masa pinjam 7 hari.");
  }

  function rejectLoan(loan) {
    if (!rejectReason.trim()) {
      notify("Alasan penolakan wajib diisi.");
      return;
    }
    setLoans(loans.map((item) => item.id === loan.id ? { ...item, status: "Ditolak", rejectReason: rejectReason.trim() } : item));
    setRejectTarget(null);
    setRejectReason("");
    setDetailLoan(null);
    notify("Pengajuan ditolak.");
  }

  function returnLoan(loan) {
    setLoans(loans.map((item) => item.id === loan.id ? { ...item, status: "Dikembalikan", returnedAt: today } : item));
    setBooks(books.map((book) => book.id === loan.bookId ? { ...book, stock: book.stock + 1 } : book));
    notify("Pengembalian dicatat. Stok buku bertambah.");
  }

  function saveBook(event) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const data = {
      id: bookForm?.id || `b${Date.now()}`,
      title: form.get("title").trim(),
      author: form.get("author").trim(),
      category: form.get("category"),
      year: Number(form.get("year")),
      isbn: form.get("isbn").trim(),
      publisher: form.get("publisher").trim(),
      location: form.get("location").trim(),
      stock: Number(form.get("stock")),
      cover: bookForm?.cover || "navy",
      synopsis: bookForm?.synopsis || "Deskripsi buku contoh.",
      rating: bookForm?.rating || 4.5,
      status: Number(form.get("stock")) > 0 ? "Tersedia" : "Habis",
      tag: "Admin",
    };
    setBooks(bookForm ? books.map((book) => book.id === bookForm.id ? data : book) : [...books, data]);
    setBookForm(null);
    notify(bookForm ? "Buku berhasil diubah." : "Buku berhasil ditambahkan.");
  }

  function saveMember(event) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const data = { id: memberForm?.id || `m${Date.now()}`, name: form.get("name").trim(), nim: form.get("nim").trim(), email: form.get("email").trim(), contact: form.get("contact")?.trim() || memberForm?.contact || "Belum diisi", status: memberForm?.status || "Aktif", lastActivity: memberForm?.lastActivity || today };
    setMembers(memberForm ? members.map((item) => item.id === memberForm.id ? data : item) : [...members, data]);
    setMemberForm(null);
    notify(memberForm ? "Anggota berhasil diubah." : "Anggota berhasil ditambahkan.");
  }

  function confirmDelete() {
    if (deleteTarget.type === "book") setBooks(books.filter((book) => book.id !== deleteTarget.id));
    if (deleteTarget.type === "category") setCategories(categories.filter((item) => item !== deleteTarget.id));
    if (deleteTarget.type === "member") setMembers(members.filter((item) => item.id !== deleteTarget.id));
    setDeleteTarget(null);
    notify("Data berhasil dihapus.");
  }

  function confirmMemberAction() {
    if (!memberAction) return;
    const nextStatus = memberAction.action === "activate" ? "Aktif" : "Dinonaktifkan";
    setMembers(members.map((member) => member.id === memberAction.member.id ? { ...member, status: nextStatus, lastActivity: memberAction.action === "activate" ? today : member.lastActivity } : member));
    setMemberAction(null);
    notify(nextStatus === "Aktif" ? "Anggota berhasil diaktifkan kembali." : "Anggota berhasil dinonaktifkan.");
  }

  function exportCsv() {
    const filtered = loans.filter((loan) => (!startDate || !loan.borrowedAt || loan.borrowedAt >= startDate) && (!endDate || !loan.borrowedAt || loan.borrowedAt <= endDate));
    const rows = [["ID", "Buku", "Status", "Dipinjam", "Jatuh tempo", "Dikembalikan"], ...filtered.map((loan) => [loan.id, sampleBooks.find((book) => book.id === loan.bookId)?.title || loan.bookId, loan.status, loan.borrowedAt || "", loan.dueAt || "", loan.returnedAt || ""])];
    const csv = rows.map((row) => row.map((value) => `"${String(value).replaceAll('"', '""')}"`).join(",")).join("\n");
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = `laporan-perpustakaan-${startDate}-${endDate}.csv`;
    link.click();
    URL.revokeObjectURL(url);
    notify("Laporan CSV berhasil diekspor.");
  }

  function exportPdf() {
    const filtered = loans.filter((loan) => (!startDate || !loan.borrowedAt || loan.borrowedAt >= startDate) && (!endDate || !loan.borrowedAt || loan.borrowedAt <= endDate));
    const rows = filtered.map((loan) => `<tr><td>${sampleBooks.find((book) => book.id === loan.bookId)?.title || loan.bookId}</td><td>${loan.status}</td><td>${loan.borrowedAt || "-"}</td><td>${loan.dueAt || "-"}</td><td>${loan.returnedAt || "-"}</td></tr>`).join("");
    const printWindow = window.open("", "_blank");
    if (!printWindow) {
      notify("Popup diblokir. Izinkan popup untuk mengekspor PDF.");
      return;
    }
    printWindow.document.write(`<html><head><title>Laporan Perpustakaan</title><style>body{font-family:Arial,sans-serif;color:#18304a;padding:32px}h1{margin-bottom:6px}table{width:100%;border-collapse:collapse;margin-top:24px}th,td{border:1px solid #ccc;padding:8px;font-size:11px;text-align:left}th{background:#e9f0f4}tfoot td{font-weight:bold}.meta{color:#5f6f79;font-size:12px}</style></head><body><h1>Perpustakaan Pendidikan Indonesia</h1><div class="meta">Laporan transaksi · Periode ${startDate} sampai ${endDate}<br>Tanggal cetak: ${new Date().toLocaleDateString("id-ID")}</div><table><thead><tr><th>Buku</th><th>Status</th><th>Dipinjam</th><th>Jatuh tempo</th><th>Dikembalikan</th></tr></thead><tbody>${rows}</tbody><tfoot><tr><td colspan="5">Total transaksi: ${filtered.length}</td></tr></tfoot></table><script>window.onload=()=>{window.print();}</script></body></html>`);
    printWindow.document.close();
    notify("Jendela PDF dibuka. Pilih Save as PDF.");
  }

  const menu = [["dashboard", "Dashboard"], ["buku", "Buku"], ["kategori", "Kategori"], ["anggota", "Anggota"], ["peminjaman", "Peminjaman"], ["pengembalian", "Pengembalian"], ["denda", "Denda"], ["laporan", "Laporan"]];
  const pageDescriptions = {
    dashboard: "Pantau kondisi koleksi, anggota, dan transaksi terbaru.",
    buku: "Tambah dan perbarui informasi koleksi serta stok buku.",
    kategori: "Atur kategori agar koleksi mudah ditemukan.",
    anggota: "Kelola data anggota dan status keanggotaannya.",
    peminjaman: "Tinjau dan proses pengajuan peminjaman anggota.",
    pengembalian: "Catat buku yang dikembalikan dan pantau tenggat.",
    denda: "Periksa keterlambatan dan rincian denda yang berjalan.",
    laporan: "Tinjau transaksi berdasarkan periode dan ekspor laporan.",
  };
  const pending = loans.filter((loan) => loan.status === "Menunggu persetujuan");
  const borrowed = loans.filter((loan) => loan.status === "Dipinjam");
  const overdue = borrowed.filter((loan) => loan.dueAt && loan.dueAt < today);
  const fineTotal = overdue.reduce((sum, loan) => sum + Math.max(0, Math.ceil((new Date(`${today}T00:00:00`) - new Date(`${loan.dueAt}T00:00:00`)) / 86400000)) * 1000, 0);
  const memberEffectiveStatus = (member) => {
    if (member.status === "Dinonaktifkan") return "Dinonaktifkan";
    const last = new Date(`${member.lastActivity || today}T00:00:00`);
    const months = (new Date(`${today}T00:00:00`) - last) / (30 * 86400000);
    return months >= 6 ? "Tidak Aktif" : "Aktif";
  };
  const filteredMembers = members.filter((member) => memberFilter === "Semua" || memberEffectiveStatus(member) === memberFilter);
  const detailMember = detailLoan ? members.find((member) => member.id === detailLoan.memberId) || members[0] : null;
  const detailBook = detailLoan ? sampleBooks.find((book) => book.id === detailLoan.bookId) : null;
  const chart = Array.from({ length: 12 }, (_, month) => loans.filter((loan) => {
    const date = loan.borrowedAt ? new Date(`${loan.borrowedAt}T00:00:00`) : null;
    return date && date.getFullYear() === 2026 && date.getMonth() === month;
  }).length);
  const chartMax = Math.max(1, ...chart);

  return (
    <section className="admin-page">
      <aside className="admin-sidebar"><Link className="app-logo" to="/"><span className="logo-mark"><Library /></span><span className="logo-copy"><strong>Perpustakaan</strong><small>Admin</small></span></Link><nav>{menu.map(([key, label]) => <button className={currentPage === key ? "active" : ""} key={key} onClick={() => navigate(`/admin/${key}`)}>{label}</button>)}</nav><button className="admin-logout" onClick={() => setAdminLogoutConfirm(true)}>Keluar</button></aside>
      <div className="admin-content">
        <div className="admin-top"><div><span className="kicker">PANEL ADMIN</span><h1>{menu.find(([key]) => key === currentPage)?.[1]}</h1><p className="admin-page-description">{pageDescriptions[currentPage]}</p></div><span className="admin-avatar">{session?.name?.slice(0, 1) || "A"}</span></div>
        {currentPage === "dashboard" && <>
          <section className="admin-welcome-card">
            <div><span>Ringkasan hari ini</span><strong>Kelola perpustakaan dengan lebih mudah</strong><p>Pantau koleksi, pengajuan, dan aktivitas peminjaman secara real-time.</p></div>
            <div className="admin-welcome-icon"><Library size={30} /></div>
          </section>
          <div className="admin-stat-grid">
            <div><span className="admin-stat-icon"><BookOpen size={17} /></span><strong>{books.length}</strong><span>Total buku</span></div>
            <div><span className="admin-stat-icon"><Users size={17} /></span><strong>{members.length}</strong><span>Anggota</span></div>
            <div><span className="admin-stat-icon"><CalendarDays size={17} /></span><strong>{borrowed.length}</strong><span>Dipinjam</span></div>
            <div><span className="admin-stat-icon"><Clock3 size={17} /></span><strong>{pending.length}</strong><span>Menunggu persetujuan</span></div>
          </div>
          <div className="admin-chart-panel"><div className="panel-heading"><strong>Peminjaman per bulan</strong><span>2026</span></div><div className="bar-chart">{chart.map((value, index) => <div key={index}><i style={{ height: `${value ? Math.max(16, (value / chartMax) * 150) : 4}px` }} /><span>{["Jan","Feb","Mar","Apr","Mei","Jun","Jul","Ags","Sep","Okt","Nov","Des"][index]}</span></div>)}</div></div>
          <div className="admin-table-panel"><div className="panel-heading"><strong>Pengajuan terbaru</strong><button onClick={() => navigate("/admin/peminjaman")}>Lihat semua</button></div>{pending.slice(0, 5).map((loan) => <div className="admin-row" key={loan.id}><strong>{sampleBooks.find((book) => book.id === loan.bookId)?.title || loan.bookId}</strong><span>Menunggu persetujuan</span><button onClick={() => approveLoan(loan)}>Setujui</button></div>)}</div>
        </>}
        {currentPage === "buku" && <><div className="admin-toolbar"><strong>{books.length} buku</strong><button className="primary-button" onClick={() => setBookForm({})}>Tambah buku</button></div>{bookForm && <form className="admin-form" onSubmit={saveBook}><strong>{bookForm.id ? "Ubah buku" : "Tambah buku"}</strong><div className="form-grid"><label>Judul<input name="title" defaultValue={bookForm.title || ""} required /></label><label>Penulis<input name="author" defaultValue={bookForm.author || ""} required /></label><label>Kategori<select name="category" defaultValue={bookForm.category || categories[0]}>{categories.map((item) => <option key={item}>{item}</option>)}</select></label><label>Tahun<input name="year" type="number" defaultValue={bookForm.year || 2026} required /></label><label>ISBN<input name="isbn" defaultValue={bookForm.isbn || ""} required /></label><label>Penerbit<input name="publisher" defaultValue={bookForm.publisher || ""} required /></label><label>Lokasi rak<input name="location" defaultValue={bookForm.location || ""} required /></label><label>Stok<input name="stock" type="number" min="0" defaultValue={bookForm.stock || 0} required /></label></div><div className="form-actions"><button type="button" className="secondary-button" onClick={() => setBookForm(null)}>Batal</button><button className="primary-button" type="submit">Simpan</button></div></form>}<div className="admin-table-panel">{books.map((book) => <div className="admin-row" key={book.id}><div><strong>{book.title}</strong><span>{book.author} · {book.category} · Stok {book.stock}</span></div><button onClick={() => setBookForm(book)}>Ubah</button><button className="danger-button" onClick={() => setDeleteTarget({ type: "book", id: book.id, label: book.title })}>Hapus</button></div>)}</div></>}
        {currentPage === "kategori" && <><form className="inline-form" onSubmit={(event) => { event.preventDefault(); if (categoryInput.trim() && !categories.includes(categoryInput.trim())) setCategories([...categories, categoryInput.trim()]); setCategoryInput(""); }}><input value={categoryInput} onChange={(event) => setCategoryInput(event.target.value)} placeholder="Nama kategori baru" /><button className="primary-button">Tambah kategori</button></form><div className="admin-table-panel">{categories.map((item) => <div className="admin-row" key={item}><strong>{item}</strong><button className="danger-button" onClick={() => setDeleteTarget({ type: "category", id: item, label: item })}>Hapus</button></div>)}</div></>}
        {currentPage === "anggota" && <><div className="admin-toolbar"><strong>{filteredMembers.length} anggota</strong><div className="toolbar-actions"><label>Status<select value={memberFilter} onChange={(event) => setMemberFilter(event.target.value)}><option>Semua</option><option>Aktif</option><option>Tidak Aktif</option><option>Dinonaktifkan</option></select></label><button className="primary-button" onClick={() => setMemberForm({})}>Tambah anggota</button></div></div>{memberForm && <form className="admin-form" onSubmit={saveMember}><strong>{memberForm.id ? "Ubah anggota" : "Tambah anggota"}</strong><div className="form-grid"><label>Nama<input name="name" defaultValue={memberForm.name || ""} required /></label><label>NIM / NIS<input name="nim" defaultValue={memberForm.nim || ""} required /></label><label>Email<input name="email" type="email" defaultValue={memberForm.email || ""} required /></label><label>Kontak<input name="contact" defaultValue={memberForm.contact || ""} /></label></div><div className="form-actions"><button type="button" className="secondary-button" onClick={() => setMemberForm(null)}>Batal</button><button className="primary-button" type="submit">Simpan</button></div></form>}<div className="admin-table-panel">{filteredMembers.map((member) => { const effectiveStatus = memberEffectiveStatus(member); return <div className="admin-row" key={member.id}><div><strong>{member.name}</strong><span>{member.nim} · {member.email} · {effectiveStatus} · Aktivitas terakhir: {member.lastActivity || "-"}</span></div><button onClick={() => setMemberForm(member)}>Ubah</button>{effectiveStatus === "Dinonaktifkan" ? <button onClick={() => setMemberAction({ action: "activate", member })}>Aktifkan Kembali</button> : <button className="danger-button" onClick={() => setMemberAction({ action: "deactivate", member })}>Nonaktifkan</button>}</div>; })}</div></>}
        {currentPage === "peminjaman" && <div className="admin-table-panel"><div className="panel-heading"><strong>{pending.length} pengajuan menunggu</strong></div>{pending.map((loan) => <div className="admin-row" key={loan.id}><div><strong>{sampleBooks.find((book) => book.id === loan.bookId)?.title || loan.bookId}</strong><span>Pengajuan peminjaman · 7 hari</span></div><button onClick={() => setDetailLoan(loan)}>Lihat Detail</button><button onClick={() => approveLoan(loan)}>Setujui</button><button className="danger-button" onClick={() => { setRejectTarget(loan); setDetailLoan(null); }}>Tolak</button></div>)}</div>}
        {currentPage === "pengembalian" && <div className="admin-table-panel"><div className="panel-heading"><strong>{borrowed.length} buku dipinjam</strong></div>{borrowed.map((loan) => <div className="admin-row" key={loan.id}><div><strong>{sampleBooks.find((book) => book.id === loan.bookId)?.title || loan.bookId}</strong><span>Jatuh tempo: {loan.dueAt}</span></div><button onClick={() => returnLoan(loan)}>Catat pengembalian</button></div>)}</div>}
        {currentPage === "denda" && <><div className="admin-stat-grid"><div><strong>Rp{fineTotal.toLocaleString("id-ID")}</strong><span>Total denda saat ini</span></div><div><strong>Rp1.000</strong><span>Per buku per hari</span></div></div><div className="fine-table"><div className="fine-table-head"><span>Nama</span><span>Buku</span><span>Pinjam</span><span>Jatuh tempo</span><span>Kembali</span><span>Hari</span><span>Denda</span><span>Status bayar</span></div>{overdue.map((loan) => { const days = Math.max(0, Math.ceil((new Date(`${today}T00:00:00`) - new Date(`${loan.dueAt}T00:00:00`)) / 86400000)); const payment = finePayment.status || "Belum Bayar"; return <div className="fine-table-row" key={loan.id}><span>{members[0]?.name || "Anggota"}</span><span>{sampleBooks.find((book) => book.id === loan.bookId)?.title || loan.bookId}</span><span>{loan.borrowedAt}</span><span>{loan.dueAt}</span><span>{loan.returnedAt || "-"}</span><span>{days}</span><span>Rp{(days * 1000).toLocaleString("id-ID")}</span><span>{payment}{finePayment.proof && <button onClick={() => setFineProof({ loan, proof: finePayment.proof })}>Lihat Bukti</button>}</span></div>; })}<div className="fine-table-total">Total denda: Rp{fineTotal.toLocaleString("id-ID")}</div></div></>}
        {currentPage === "laporan" && <div className="report-panel"><div className="panel-heading"><strong>Laporan transaksi</strong></div><div className="report-filter"><label>Dari<input type="date" value={startDate} onChange={(event) => setStartDate(event.target.value)} /></label><label>Hingga<input type="date" value={endDate} onChange={(event) => setEndDate(event.target.value)} /></label><button className="primary-button" onClick={exportCsv}>Ekspor CSV</button><button className="secondary-button" onClick={exportPdf}>Ekspor PDF</button></div><div className="admin-table-panel">{loans.filter((loan) => (!startDate || !loan.borrowedAt || loan.borrowedAt >= startDate) && (!endDate || !loan.borrowedAt || loan.borrowedAt <= endDate)).map((loan) => <div className="admin-row" key={loan.id}><div><strong>{sampleBooks.find((book) => book.id === loan.bookId)?.title || loan.bookId}</strong><span>{loan.status} · {loan.borrowedAt || "Belum dipinjam"}</span></div></div>)}</div></div>}
      </div>
      {deleteTarget && <div className="modal-backdrop"><div className="confirm-modal"><span className="kicker">KONFIRMASI HAPUS</span><h2>Hapus “{deleteTarget.label}”?</h2><p>Tindakan ini tidak dapat dibatalkan.</p><div className="confirm-actions"><button className="secondary-button" onClick={() => setDeleteTarget(null)}>Batal</button><button className="primary-button" onClick={confirmDelete}>Ya, hapus</button></div></div></div>}
      {detailLoan && detailMember && detailBook && <div className="modal-backdrop"><div className="detail-modal"><button className="modal-close" onClick={() => setDetailLoan(null)}>×</button><span className="kicker">DETAIL PENGAJUAN</span><h2>{detailBook.title}</h2><div className="detail-grid-info"><div><span>Nama</span><strong>{detailMember.name}</strong></div><div><span>NIM/NIS</span><strong>{detailMember.nim}</strong></div><div><span>Kontak</span><strong>{detailMember.contact || detailMember.email}</strong></div><div><span>Tanggal pengajuan</span><strong>{detailLoan.requestedAt || today}</strong></div><div><span>Rencana kembali</span><strong>{detailLoan.planReturn || "7 hari setelah disetujui"}</strong></div><div><span>Buku sedang dipinjam</span><strong>{loans.filter((loan) => loan.status === "Dipinjam").length} buku</strong></div><div><span>Denda belum lunas</span><strong>Rp{fineTotal.toLocaleString("id-ID")}</strong></div><div><span>Status keanggotaan</span><strong>{detailMember.status}</strong></div></div><div className="requirements"><strong>Persyaratan</strong><span>✓ Akun aktif</span><span>{fineTotal ? "✕" : "✓"} Tidak ada denda</span><span>{loans.filter((loan) => loan.status === "Dipinjam").length >= 3 ? "✕" : "✓"} Belum melewati batas pinjam</span><span>{detailBook.stock > 0 ? "✓" : "✕"} Stok tersedia</span></div><div className="confirm-actions"><button className="danger-button" onClick={() => { setRejectTarget(detailLoan); setDetailLoan(null); }}>Tolak</button><button className="primary-button" onClick={() => { approveLoan(detailLoan); setDetailLoan(null); }}>Setujui</button></div></div></div>}
      {rejectTarget && <div className="modal-backdrop"><div className="confirm-modal"><span className="kicker">ALASAN PENOLAKAN</span><h2>Tolak pengajuan?</h2><label>Alasan wajib diisi<textarea value={rejectReason} onChange={(event) => setRejectReason(event.target.value)} placeholder="Tuliskan alasan penolakan..." /></label><div className="confirm-actions"><button className="secondary-button" onClick={() => { setRejectTarget(null); setRejectReason(""); }}>Batal</button><button className="primary-button" onClick={() => rejectLoan(rejectTarget)}>Tolak Pengajuan</button></div></div></div>}
      {memberAction && <div className="modal-backdrop"><div className="confirm-modal"><span className="kicker">KONFIRMASI ANGGOTA</span><h2>{memberAction.action === "activate" ? "Aktifkan kembali" : "Nonaktifkan"} {memberAction.member.name}?</h2><p>{memberAction.action === "activate" ? "Anggota akan dapat kembali menggunakan layanan." : "Anggota tidak dapat menggunakan layanan sampai diaktifkan kembali."}</p><div className="confirm-actions"><button className="secondary-button" onClick={() => setMemberAction(null)}>Batal</button><button className="primary-button" onClick={confirmMemberAction}>Ya, lanjutkan</button></div></div></div>}
      {fineProof && <div className="modal-backdrop"><div className="detail-modal"><button className="modal-close" onClick={() => setFineProof(null)}>×</button><span className="kicker">BUKTI QRIS</span><h2>{sampleBooks.find((book) => book.id === fineProof.loan.bookId)?.title || fineProof.loan.bookId}</h2><img className="proof-preview" src={fineProof.proof} alt="Bukti pembayaran" /><label>Alasan penolakan<textarea value={fineRejectReason} onChange={(event) => setFineRejectReason(event.target.value)} placeholder="Wajib diisi jika menolak..." /></label><div className="confirm-actions"><button className="danger-button" onClick={() => { if (!fineRejectReason.trim()) { notify("Alasan penolakan wajib diisi."); return; } setFinePayment({ ...finePayment, status: "Ditolak", reason: fineRejectReason.trim() }); setFineRejectReason(""); setFineProof(null); notify("Bukti ditolak."); }}>Tolak Bukti</button><button className="primary-button" onClick={() => { setFinePayment({ ...finePayment, status: "Lunas", reason: "" }); setFineProof(null); notify("Bukti disetujui. Denda lunas."); }}>Setujui Bukti</button></div></div></div>}
      {adminLogoutConfirm && <div className="modal-backdrop"><div className="confirm-modal"><span className="kicker">KONFIRMASI KELUAR</span><h2>Anda yakin mau keluar?</h2><div className="confirm-actions"><button className="secondary-button" onClick={() => setAdminLogoutConfirm(false)}>Batal</button><button className="primary-button" onClick={() => { localStorage.removeItem("ppi-session"); setAdminLogoutConfirm(false); navigate("/"); }}>Ya, Keluar</button></div></div></div>}
      {toast && <div className="toast-message">{toast}</div>}
    </section>
  );
}

function MemberPage() {
  const location = useLocation();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const session = readSession();
  const [loans, setLoans] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem("ppi-loans") || "null");
      if (saved) return saved;
    } catch (error) {
      console.error("Gagal membaca data peminjaman lokal.", error);
    }
    return [
      { id: "l1", bookId: "1", status: "Dipinjam", borrowedAt: "2026-12-20", dueAt: "2026-12-27", extended: false },
      { id: "l2", bookId: "4", status: "Dipinjam", borrowedAt: "2026-12-25", dueAt: "2027-01-01", extended: false },
      { id: "l3", bookId: "9", status: "Dikembalikan", borrowedAt: "2026-11-01", dueAt: "2026-11-08", returnedAt: "2026-11-07", extended: false },
    ];
  });
  const [favorites, setFavorites] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem("ppi-favorites") || '["2","6"]');
    } catch (error) {
      console.error("Gagal membaca daftar favorit lokal.", error);
      return ["2", "6"];
    }
  });
  const [profile, setProfile] = useState(() => ({ name: session?.name || "Anggota Uji", email: session?.email || "anggota@ppi.local", nim: "20260001" }));
  const [toast, setToast] = useState("");
  const [confirmBook, setConfirmBook] = useState(null);
  const [detailLoan, setDetailLoan] = useState(null);
  const [payFine, setPayFine] = useState(false);
  const [paymentProof, setPaymentProof] = useState("");
  const [paymentAttempts, setPaymentAttempts] = useState(0);
  const [profilePhoto, setProfilePhoto] = useState(() => localStorage.getItem("ppi-profile-photo") || "");
  const [profileMenu, setProfileMenu] = useState(false);
  const [catalogQuery, setCatalogQuery] = useState("");
  const [catalogCategory, setCatalogCategory] = useState("Semua");
  const [catalogYear, setCatalogYear] = useState("Semua");
  const [catalogAvailability, setCatalogAvailability] = useState("Semua");
  const [catalogSort, setCatalogSort] = useState("terbaru");
  const [logoutConfirm, setLogoutConfirm] = useState(false);
  const [finePayment, setFinePayment] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem("ppi-fine-payment") || "null") || { status: "Belum Bayar", proof: "", reason: "", attempts: 0 };
    } catch {
      return { status: "Belum Bayar", proof: "", reason: "", attempts: 0 };
    }
  });
  const page = location.pathname.split("/").pop();
  const pendingId = params.get("pinjam");
  const pendingBook = sampleBooks.find((book) => book.id === pendingId);
  const activeLoans = loans.filter((loan) => loan.status === "Dipinjam" || loan.status === "Menunggu persetujuan");
  const today = new Date("2026-12-29T00:00:00");
  const fine = loans.reduce((sum, loan) => {
    if (loan.status !== "Dipinjam") return sum;
    const due = new Date(`${loan.dueAt}T00:00:00`);
    return sum + Math.max(0, Math.ceil((today - due) / 86400000)) * 1000;
  }, 0);

  useEffect(() => {
    if (!session || session.role !== "member") navigate("/login", { replace: true });
  }, [navigate, session]);

  useEffect(() => {
    if (!confirmBook && !logoutConfirm) return undefined;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { document.body.style.overflow = previousOverflow; };
  }, [confirmBook, logoutConfirm]);

  useEffect(() => {
    localStorage.setItem("ppi-loans", JSON.stringify(loans));
  }, [loans]);

  useEffect(() => {
    localStorage.setItem("ppi-favorites", JSON.stringify(favorites));
  }, [favorites]);

  useEffect(() => {
    localStorage.setItem("ppi-fine-payment", JSON.stringify(finePayment));
    setPaymentProof(finePayment.proof || "");
    setPaymentAttempts(finePayment.attempts || 0);
  }, [finePayment]);

  useEffect(() => {
    if (pendingBook) setConfirmBook(pendingBook);
  }, [pendingBook]);

  function notify(message) {
    setToast(message);
    window.clearTimeout(notify.timeout);
    notify.timeout = window.setTimeout(() => setToast(""), 2600);
  }

  function applyLoan(book) {
    if (activeLoans.length >= 3) {
      notify("Maksimal 3 buku aktif. Kembalikan atau tunggu persetujuan terlebih dahulu.");
      return;
    }
    if (loans.some((loan) => loan.bookId === book.id && loan.status !== "Dikembalikan")) {
      notify("Buku ini sudah dalam pengajuan atau peminjaman.");
      return;
    }
    const next = [...loans, { id: `l${Date.now()}`, bookId: book.id, status: "Menunggu persetujuan", borrowedAt: "", dueAt: "", extended: false }];
    setLoans(next);
    setConfirmBook(null);
    navigate("/anggota/dashboard", { replace: true });
    notify("Pengajuan peminjaman dikirim. Menunggu persetujuan admin.");
  }

  function extendLoan(loan) {
    const due = new Date(`${loan.dueAt}T00:00:00`);
    if (due < today) {
      notify("Buku terlambat tidak dapat diperpanjang.");
      return;
    }
    if (loan.extended) {
      notify("Perpanjangan hanya dapat digunakan 1 kali.");
      return;
    }
    const nextDue = new Date(due);
    nextDue.setDate(nextDue.getDate() + 7);
    setLoans(loans.map((item) => item.id === loan.id ? { ...item, dueAt: nextDue.toISOString().slice(0, 10), extended: true } : item));
    notify("Masa pinjam diperpanjang 7 hari.");
  }

  function saveProfile(event) {
    event.preventDefault();
    localStorage.setItem("ppi-session", JSON.stringify({ ...session, name: profile.name }));
    notify("Profil berhasil diperbarui.");
  }

  function handlePhoto(event) {
    const file = event.target.files?.[0];
    if (!file) return;
    if (!["image/jpeg", "image/png"].includes(file.type) || file.size > 2 * 1024 * 1024) {
      notify("Foto harus JPG/PNG dan maksimal 2 MB.");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      setProfilePhoto(reader.result);
      localStorage.setItem("ppi-profile-photo", reader.result);
      notify("Foto profil berhasil diperbarui.");
    };
    reader.readAsDataURL(file);
  }

  function removePhoto() {
    setProfilePhoto("");
    localStorage.removeItem("ppi-profile-photo");
    notify("Foto profil dihapus.");
  }

  function uploadProof(event) {
    const file = event.target.files?.[0];
    if (!file) return;
    if (!["image/jpeg", "image/png"].includes(file.type) || file.size > 2 * 1024 * 1024) {
      notify("Bukti harus JPG/PNG dan maksimal 2 MB.");
      return;
    }
    if (finePayment.status === "Ditolak" && paymentAttempts >= 3) {
      notify("Kesempatan ganti bukti habis. Hubungi admin.");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const nextAttempts = finePayment.status === "Ditolak" ? paymentAttempts + 1 : paymentAttempts;
      setPaymentAttempts(nextAttempts);
      const next = { status: "Menunggu Verifikasi", proof: reader.result, reason: "", attempts: nextAttempts };
      setFinePayment(next);
      setPaymentProof(reader.result);
      localStorage.setItem("ppi-fine-payment", JSON.stringify(next));
      notify("Bukti dikirim. Menunggu verifikasi admin.");
    };
    reader.readAsDataURL(file);
  }

  function confirmLogout() {
    localStorage.removeItem("ppi-session");
    setLogoutConfirm(false);
    navigate("/");
  }

  const memberNav = [
    ["dashboard", "Dashboard"], ["katalog", "Katalog"], ["peminjaman", "Peminjaman"], ["riwayat", "Riwayat"], ["favorit", "Favorit"], ["profil", "Profil"],
  ];
  const currentPage = memberNav.some(([key]) => key === page) ? page : "dashboard";
  let memberCatalog = sampleBooks.filter((book) => {
    const matchesQuery = `${book.title} ${book.author} ${book.isbn}`.toLowerCase().includes(catalogQuery.trim().toLowerCase());
    const matchesCategory = catalogCategory === "Semua" || book.category === catalogCategory;
    const matchesYear = catalogYear === "Semua" || String(book.year) === catalogYear;
    const matchesAvailability = catalogAvailability === "Semua" || (catalogAvailability === "Tersedia" ? book.stock > 0 : book.stock === 0);
    return matchesQuery && matchesCategory && matchesYear && matchesAvailability;
  });
  if (catalogSort === "judul") memberCatalog = [...memberCatalog].sort((a, b) => a.title.localeCompare(b.title));
  if (catalogSort === "populer") memberCatalog = [...memberCatalog].sort((a, b) => b.rating - a.rating);
  if (catalogSort === "terbaru") memberCatalog = [...memberCatalog].sort((a, b) => b.year - a.year);

  function openHomeCatalog() {
    navigate("/anggota/katalog");
  }

  return (
    <section className="member-page">
      <aside className="member-sidebar"><Link className="app-logo" to="/"><span className="logo-mark"><Library /></span><span className="logo-copy"><strong>Perpustakaan</strong><small>Pendidikan Indonesia</small></span></Link><nav>{memberNav.map(([key, label]) => <button className={currentPage === key ? "active" : ""} key={key} onClick={() => navigate(`/anggota/${key}`)}>{label}</button>)}</nav></aside>
      <div className="member-content">
        <div className="member-top"><div><span className="kicker">AREA ANGGOTA</span><h1>{currentPage === "dashboard" ? `Halo, ${session?.name || "Anggota"}!` : memberNav.find(([key]) => key === currentPage)?.[1]}</h1>{currentPage === "dashboard" && <p className="member-intro">Cari buku, ajukan peminjaman, dan pantau jatuh tempo dari dashboard ini.</p>}</div><div className="profile-menu-wrap"><button className="member-avatar profile-avatar" onClick={() => setProfileMenu(!profileMenu)}>{profilePhoto ? <img src={profilePhoto} alt="Foto profil" /> : (session?.name || "A").slice(0, 1)}</button>{profileMenu && <div className="profile-menu"><button onClick={() => { setProfileMenu(false); navigate("/anggota/profil"); }}>Edit Profil</button><button onClick={() => { setProfileMenu(false); setLogoutConfirm(true); }}>Keluar</button></div>}</div></div>
        {currentPage === "dashboard" && <div className="member-quick-actions"><button className="primary-button" onClick={openHomeCatalog}>Pinjam buku <ArrowRight size={16} /></button><button className="secondary-button" onClick={() => navigate("/anggota/peminjaman")}>Lihat peminjaman</button></div>}
        {currentPage === "dashboard" && <>
          <div className="member-stats">
            <div><span className="member-stat-icon"><BookOpen size={18} /></span><div><strong>{activeLoans.filter((loan) => loan.status === "Dipinjam").length}</strong><span>Buku dipinjam</span></div></div>
            <div><span className="member-stat-icon"><Clock3 size={18} /></span><div><strong>{activeLoans.filter((loan) => loan.status === "Menunggu persetujuan").length}</strong><span>Menunggu persetujuan</span></div></div>
            <div><span className="member-stat-icon"><CalendarDays size={18} /></span><div><strong>Rp{fine.toLocaleString("id-ID")}</strong><span>Denda saat ini</span></div></div>
          </div>
          <div className="member-panel"><div className="panel-heading"><strong>Peminjaman aktif</strong><button onClick={openHomeCatalog}>Cari buku</button></div>{activeLoans.filter((loan) => loan.status === "Dipinjam").map((loan) => { const book = sampleBooks.find((item) => item.id === loan.bookId); const due = new Date(`${loan.dueAt}T00:00:00`); const daysRemaining = Math.ceil((due - today) / 86400000); const overdue = daysRemaining < 0; const labelClass = overdue ? "due-red" : daysRemaining <= 2 ? "due-yellow" : "due-green"; const labelText = overdue ? `Terlambat ${Math.abs(daysRemaining)} hari` : daysRemaining === 0 ? "Jatuh tempo hari ini" : `Sisa ${daysRemaining} hari`; return <div className="member-loan" key={loan.id}><div className={`mini-cover cover-${book.cover}`}>{book.title}</div><div><strong>{book.title}</strong><span>Jatuh tempo: {due.toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric" })}</span><b className={`due-label ${labelClass}`}>{labelText}</b></div><button disabled={loan.extended || overdue} onClick={() => extendLoan(loan)}>{loan.extended ? "Sudah diperpanjang" : overdue ? "Tidak bisa diperpanjang" : "Perpanjang 7 hari"}</button></div>; })}</div>
          <div className="member-notice"><strong>Notifikasi</strong><span>{fine ? `Denda Rp${fine.toLocaleString("id-ID")} karena keterlambatan.` : "Tidak ada denda saat ini."}</span><span>Pengajuan peminjaman diproses maksimal 1×24 jam.</span>{fine > 0 && <button className="primary-button" onClick={() => setPayFine(true)}>Bayar Denda via QRIS</button>}</div>
        </>}
        {currentPage === "katalog" && <section className="member-catalog">
          <div className="member-catalog-heading"><span className="section-kicker">TEMUKAN BACAAN BERIKUTNYA</span><h2>Katalog buku</h2><p>Pilih buku dan ajukan peminjaman langsung dari area anggota.</p></div>
          <div className="member-catalog-layout">
            <aside className="filter-panel member-catalog-filter">
              <div className="filter-title"><strong>Filter buku</strong><button type="button" onClick={() => { setCatalogQuery(""); setCatalogCategory("Semua"); setCatalogYear("Semua"); setCatalogAvailability("Semua"); setCatalogSort("terbaru"); }}>Reset</button></div>
              <label>Cari buku<input className="member-filter-search" value={catalogQuery} onChange={(event) => setCatalogQuery(event.target.value)} placeholder="Judul, penulis, ISBN" aria-label="Cari katalog buku" /></label>
              <label>Kategori<select value={catalogCategory} onChange={(event) => setCatalogCategory(event.target.value)}><option>Semua</option>{[...new Set(sampleBooks.map((book) => book.category))].map((category) => <option key={category}>{category}</option>)}</select></label>
              <label>Tahun<select value={catalogYear} onChange={(event) => setCatalogYear(event.target.value)}><option>Semua</option>{[...new Set(sampleBooks.map((book) => book.year))].sort((a, b) => b - a).map((year) => <option key={year}>{year}</option>)}</select></label>
              <label>Ketersediaan<select value={catalogAvailability} onChange={(event) => setCatalogAvailability(event.target.value)}><option>Semua</option><option>Tersedia</option><option>Habis</option></select></label>
            </aside>
            <div className="member-catalog-results">
              <div className="result-toolbar"><span>{memberCatalog.length} buku ditemukan</span><label>Urutkan<select value={catalogSort} onChange={(event) => setCatalogSort(event.target.value)}><option value="terbaru">Terbaru</option><option value="populer">Terpopuler</option><option value="judul">Judul A–Z</option></select></label></div>
              {memberCatalog.length ? <div className="book-grid catalog-book-grid">{memberCatalog.map((book) => {
                const alreadyRequested = loans.some((loan) => loan.bookId === book.id && loan.status !== "Dikembalikan");
                return <BookCard key={book.id} book={book} showBorrow borrowDisabled={alreadyRequested} borrowLabel={alreadyRequested ? "Sudah diajukan" : undefined} onBorrow={() => setConfirmBook(book)} />;
              })}</div> : <div className="empty-state"><Search /><h2>Buku tidak ditemukan</h2><p>Coba ubah kata kunci atau filter pencarian.</p></div>}
            </div>
          </div>
        </section>}
        {currentPage === "peminjaman" && <div className="member-panel"><div className="panel-heading"><strong>Pengajuan & peminjaman</strong><button onClick={openHomeCatalog}>Ajukan buku baru</button></div>{activeLoans.map((loan) => { const book = sampleBooks.find((item) => item.id === loan.bookId); return <div className="member-loan" key={loan.id}><div className={`mini-cover cover-${book.cover}`}>{book.title}</div><div><strong>{book.title}</strong><span>{loan.status}</span></div><button onClick={() => setDetailLoan(loan)}>Lihat Detail</button><b>{loan.status === "Menunggu persetujuan" ? "Menunggu admin" : "Dipinjam"}</b></div>; })}</div>}
        {currentPage === "riwayat" && <div className="member-panel"><div className="panel-heading"><strong>Riwayat peminjaman</strong></div>{loans.filter((loan) => loan.status === "Dikembalikan").map((loan) => { const book = sampleBooks.find((item) => item.id === loan.bookId); return <div className="member-loan" key={loan.id}><div className={`mini-cover cover-${book.cover}`}>{book.title}</div><div><strong>{book.title}</strong><span>Dikembalikan: {new Date(`${loan.returnedAt}T00:00:00`).toLocaleDateString("id-ID")}</span></div><b>Selesai</b></div>; })}</div>}
        {currentPage === "favorit" && <div className="favorite-grid">{favorites.map((id) => sampleBooks.find((book) => book.id === id)).filter(Boolean).map((book) => <div className="favorite-card" key={book.id}><div className={`mini-cover cover-${book.cover}`}>{book.title}</div><div><strong>{book.title}</strong><span>{book.author}</span><button onClick={() => setFavorites(favorites.filter((item) => item !== book.id))}>Hapus favorit</button></div></div>)}</div>}
        {currentPage === "profil" && <form className="profile-form" onSubmit={saveProfile}>
          <div className="profile-form-heading"><span className="section-kicker">AKUN ANGGOTA</span><h2>Informasi profil</h2><p>Perbarui informasi dan foto yang ditampilkan pada akun Anda.</p></div>
          <div className="photo-editor">
            <div className="photo-preview-wrap"><div className="photo-preview">{profilePhoto ? <img src={profilePhoto} alt="Foto profil" /> : (session?.name || "A").slice(0, 1)}</div><span className="photo-preview-badge"><Camera size={14} /></span></div>
            <div className="photo-editor-copy"><strong>Foto profil</strong><span>JPG atau PNG, maksimal 2 MB. Foto akan dipotong menjadi lingkaran.</span><div className="photo-editor-actions"><label className="photo-upload-button"><Camera size={15} /> Pilih foto<input type="file" accept=".jpg,.jpeg,.png" onChange={handlePhoto} /></label>{profilePhoto && <button type="button" className="photo-remove-button" onClick={removePhoto}>Hapus foto</button>}</div></div>
          </div>
          <div className="profile-fields">
            <label>Nama lengkap<input value={profile.name} onChange={(event) => setProfile({ ...profile, name: event.target.value })} /></label>
            <label>Email<input type="email" value={profile.email} onChange={(event) => setProfile({ ...profile, email: event.target.value })} /></label>
            <label>NIM / NIS<input value={profile.nim} onChange={(event) => setProfile({ ...profile, nim: event.target.value })} /></label>
          </div>
          <button className="primary-button profile-save-button" type="submit">Simpan profil</button>
        </form>}
      </div>
      {confirmBook && createPortal(<div className="modal-backdrop"><div className="confirm-modal" role="dialog" aria-modal="true" aria-labelledby="borrow-confirm-title"><button className="modal-close" onClick={() => setConfirmBook(null)} aria-label="Tutup konfirmasi">×</button><span className="kicker">AJUKAN PEMINJAMAN</span><h2 id="borrow-confirm-title">Pinjam “{confirmBook.title}”?</h2><p>Masa pinjam 7 hari. Maksimal 3 buku aktif. Pengajuan perlu disetujui admin.</p><div className="confirm-actions"><button className="secondary-button" onClick={() => setConfirmBook(null)}>Batal</button><button className="primary-button" onClick={() => applyLoan(confirmBook)}>Ajukan peminjaman</button></div></div></div>, document.body)}
      {detailLoan && <div className="modal-backdrop"><div className="detail-modal"><button className="modal-close" onClick={() => setDetailLoan(null)}>×</button><span className="kicker">DETAIL PEMINJAMAN</span><h2>{sampleBooks.find((book) => book.id === detailLoan.bookId)?.title}</h2><div className="detail-grid-info"><div><span>Tanggal pinjam</span><strong>{detailLoan.borrowedAt || "-"}</strong></div><div><span>Deadline pengembalian</span><strong>{detailLoan.dueAt || "-"}</strong></div><div><span>Sisa/keterlambatan</span><strong>{detailLoan.dueAt ? (Math.ceil((new Date(`${detailLoan.dueAt}T00:00:00`) - today) / 86400000) < 0 ? `Terlambat ${Math.abs(Math.ceil((new Date(`${detailLoan.dueAt}T00:00:00`) - today) / 86400000))} hari` : `Sisa ${Math.ceil((new Date(`${detailLoan.dueAt}T00:00:00`) - today) / 86400000)} hari`) : "-"}</strong></div><div><span>Status</span><strong>{detailLoan.status}</strong></div><div><span>Denda</span><strong>Rp{detailLoan.dueAt ? Math.max(0, Math.ceil((today - new Date(`${detailLoan.dueAt}T00:00:00`)) / 86400000)) * 1000 : 0}</strong></div></div></div></div>}
      {payFine && <div className="modal-backdrop"><div className="detail-modal payment-modal"><button className="modal-close" onClick={() => setPayFine(false)}>×</button><span className="kicker">BAYAR DENDA VIA QRIS</span><h2>Rincian denda</h2><p>Total denda: <strong>Rp{fine.toLocaleString("id-ID")}</strong></p><img className="qris-image" src={QRIS_IMAGE} alt="QRIS pembayaran denda" /><div className="payment-status">Status: <strong>{finePayment.status}</strong>{finePayment.reason && <span>Alasan: {finePayment.reason}</span>}</div><div className="proof-upload"><label>Unggah bukti JPG/PNG maks. 2 MB<input type="file" accept=".jpg,.jpeg,.png" onChange={uploadProof} disabled={finePayment.status === "Ditolak" && paymentAttempts >= 3} /></label>{paymentProof && <img src={paymentProof} alt="Pratinjau bukti" />}<small>Sisa kesempatan: {Math.max(0, 3 - paymentAttempts)}</small>{finePayment.status === "Ditolak" && paymentAttempts >= 3 && <b>Hubungi admin</b>}</div></div></div>}
      {logoutConfirm && createPortal(<div className="modal-backdrop"><div className="confirm-modal" role="dialog" aria-modal="true" aria-labelledby="logout-confirm-title"><span className="kicker">KONFIRMASI KELUAR</span><h2 id="logout-confirm-title">Anda yakin mau keluar?</h2><div className="confirm-actions"><button className="secondary-button" onClick={() => setLogoutConfirm(false)}>Batal</button><button className="primary-button" onClick={confirmLogout}>Ya, Keluar</button></div></div></div>, document.body)}
      {toast && <div className="toast-message">{toast}</div>}
    </section>
  );
}

function NotFound() {
  return <section className="not-found"><div><span>404</span><h1>Halaman tidak ditemukan</h1><p>Alamat yang kamu buka tidak tersedia. Kembali ke beranda untuk melanjutkan.</p><Link className="primary-button" to="/">Kembali ke beranda <ArrowRight size={16} /></Link></div></section>;
}

export default function LibraryApp() {
  return (
    <PublicShell>
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/katalog" element={<CatalogPage />} />
        <Route path="/katalog/:id" element={<BookDetailRoute />} />
        <Route path="/tentang" element={<SimplePage kicker="TENTANG KAMI" title="Perpustakaan untuk semua" text="Perpustakaan Pendidikan Indonesia hadir untuk mendukung belajar, membaca, dan berbagi ilmu." />} />
        <Route path="/kontak" element={<SimplePage kicker="KONTAK" title="Hubungi kami" text="Pertanyaan, saran, atau bantuan layanan dapat dikirim melalui kontak perpustakaan." />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/anggota/dashboard" element={<MemberPage />} />
        <Route path="/anggota/katalog" element={<MemberPage />} />
        <Route path="/anggota/peminjaman" element={<MemberPage />} />
        <Route path="/anggota/riwayat" element={<MemberPage />} />
        <Route path="/anggota/favorit" element={<MemberPage />} />
        <Route path="/anggota/profil" element={<MemberPage />} />
        <Route path="/admin/dashboard" element={<AdminPage />} />
        <Route path="/admin/buku" element={<AdminPage />} />
        <Route path="/admin/kategori" element={<AdminPage />} />
        <Route path="/admin/anggota" element={<AdminPage />} />
        <Route path="/admin/peminjaman" element={<AdminPage />} />
        <Route path="/admin/pengembalian" element={<AdminPage />} />
        <Route path="/admin/denda" element={<AdminPage />} />
        <Route path="/admin/laporan" element={<AdminPage />} />
        <Route path="*" element={<NotFound />} />
      </Routes>
    </PublicShell>
  );
}

function BookDetailRoute() {
  const location = useLocation();
  return <BookDetail id={location.pathname.split("/").pop()} />;
}
