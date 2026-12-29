# Ruang Baca

Perpustakaan berbasis React dengan API Express dan database SQLite. Memerlukan Node.js 24 atau lebih baru.

## Menjalankan secara lokal

1. Salin `.env.example` menjadi `.env`.
2. Atur `ADMIN_EMAIL` dan `ADMIN_PASSWORD` di `.env`. Kata sandi admin minimal 16 karakter. Jangan bagikan atau commit file `.env`.
3. Jalankan `npm install`, lalu `npm run dev`.
4. Buka alamat Vite yang ditampilkan di terminal. Login admin menggunakan email dan kata sandi dari `.env`; setelah login, panel admin tersedia di `/admin`.

Database SQLite dibuat otomatis di `server/data/library.sqlite`. Akun anggota dapat dibuat dari tombol **Daftar**. Anggota tidak mendapatkan akses ke panel admin; pemeriksaan peran juga dilakukan oleh API server.

## Fitur admin

- Tambah, edit, arsipkan, dan publikasikan kembali buku.
- Atur jumlah eksemplar dan kelola ketersediaan.
- Pantau riwayat peminjaman dan tandai buku yang sudah dikembalikan.

Untuk menjalankan versi produksi, jalankan `npm run build`, lalu `npm start` dengan variabel environment yang sama. Gunakan HTTPS saat aplikasi dipasang ke server publik.
