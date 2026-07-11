# Azura Library

Aplikasi manajemen katalog buku untuk Take Home Test Internship 2026 Azuralabs. Azura Library menyediakan katalog buku, kategori, pengguna, autentikasi berbasis MySQL, impor metadata Open Library, favorit, serta pembaca PDF di dalam aplikasi.

## Fitur

- Login dan register dengan email/password.
- Role `admin` dan `user`.
- CRUD Buku, Kategori, dan Pengguna untuk admin.
- Pencarian buku berdasarkan judul, penulis, dan penerbit.
- Filter buku berdasarkan kategori dan tanggal terbit.
- Impor metadata dari Open Library.
- Pembuatan kategori otomatis dari subject Open Library jika belum tersedia.
- Upload cover lokal dan isi buku PDF/EPUB hingga 10 MB.
- PDF reader berbasis PDF.js pada route detail buku.
- Favorit buku per pengguna.
- Halaman profil untuk mengganti nama, email, dan password.
- Light/Dark mode, responsive layout, toast, loading state, empty state, dan modal konfirmasi.

## Teknologi

- React 18 + Vite
- Tailwind CSS
- React Router
- Node.js HTTP server
- MySQL + mysql2
- PDF.js (`pdfjs-dist`)
- Open Library API
- Lucide React

## Prasyarat

- Node.js 18 atau lebih baru
- npm
- Laragon atau MySQL Server
- Database MySQL bernama `azura`

  ## Tampilan Aplikasi                                                              
                                                                                    
  ![Landing Page](docs/landing-page.png)                                       
  ![Admin buku](docs/admin-buku.png)                                                                                
  ![Admin add buku](docs/admin-add.png) 

   ![User View buku](docs/user-view.png) 

## Instalasi

1. Clone atau buka folder project.

```bash
git clone <repository-url>
cd azura-library
```

2. Install dependency.

```bash
npm install
```

3. Jalankan MySQL dari Laragon.

4. Buat database jika belum ada.

```sql
CREATE DATABASE azura;
```

5. Buat file `.env` di root project jika belum tersedia.

```env
VITE_API_BASE_URL=http://localhost:5000
DATABASE_URL=mysql://root@127.0.0.1:3306/azura
```

> Jika username, password, host, atau port MySQL Anda berbeda, sesuaikan nilai `DATABASE_URL`.

## Menjalankan Aplikasi

Jalankan frontend dan backend sekaligus:

```bash
npm run dev
```

Pada PowerShell Windows dengan execution policy yang membatasi `npm.ps1`, gunakan:

```powershell
npm.cmd run dev
```

url web:

- Frontend: `http://localhost:5173`
- Backend API: `http://localhost:5000`

Menjalankan service secara terpisah:

```bash
npm run dev:backend
npm run dev:frontend
```

## Migrasi Database

Migrasi SQL tersedia pada folder `server/migrations` dan dapat dijalankan secara eksplisit:

```bash
npm run db:migrate
```

Pada PowerShell:

```powershell
npm.cmd run db:migrate
```

Setiap migrasi hanya akan diterapkan sekali dan dicatat pada tabel `schema_migrations`. Backend juga tetap memastikan tabel tersedia saat pertama kali dijalankan, lalu membuat data awal jika tabel masih kosong.

Setelah mengubah backend atau struktur tabel, hentikan proses dev dengan `Ctrl + C`, lalu jalankan kembali:

```powershell
npm.cmd run dev
```

## Akun Demo

Saat database masih kosong, akun berikut dibuat otomatis. Semua akun demo menggunakan password yang sama.

| Role | Email | Password |
| --- | --- | --- |
| Admin | `admin@azuralibrary.com` | `azura123` |
| Admin | `staff@azuralibrary.com` | `azura123` |
| User | `user@azuralibrary.com` | `azura123` |

Admin dapat membuat akun admin/user baru dari menu **Pengguna**. Registrasi dari halaman register selalu membuat akun dengan role `user`.

## Cara Mengimpor Buku

1. Login sebagai admin.
2. Buka menu **Buku** lalu klik **Tambah Buku**.
3. Pada bagian **Cari dari Open Library**, masukkan judul buku dan klik **Cari**.
4. Pilih hasil lalu klik **Gunakan Data Ini**.
5. Form akan mengisi judul, penulis, penerbit, tanggal terbit, jumlah halaman, cover, deskripsi, ISBN, dan subject bila tersedia.
6. Subject akan mencocokkan kategori yang sudah ada. Jika tidak ada kecocokan, kategori baru dibuat otomatis.
7. Pilih atau periksa kategori, lalu simpan buku ke MySQL.

Open Library digunakan hanya untuk mengambil metadata awal. Data akhir buku tetap disimpan di database Azura.

## Upload Cover dan Isi Buku

### Cover

- Format: PNG, JPG, atau WebP.
- Maksimal: 2 MB.
- Cover disimpan bersama data buku agar dapat tetap tampil tanpa mengandalkan URL eksternal.

### Isi Buku

- Format: PDF atau EPUB.
- Maksimal: 10 MB.
- PDF dibaca dari halaman detail buku.
- EPUB disimpan sebagai file dan tersedia untuk diunduh.
- Isi buku harus diunggah oleh admin. Open Library tidak digunakan untuk mengunduh PDF otomatis.

## PDF Reader

Klik tombol **Lihat** pada buku yang memiliki isi PDF. Aplikasi akan membuka route:

```text
/books/:id/view
```

PDF dirender di halaman detail menggunakan PDF.js, sehingga toolbar bawaan browser tidak ditampilkan. Pada header detail tersedia tombol **Unduh** dan **Buka Tab Baru**.

## Build Produksi

```bash
npm run build
```

Atau pada PowerShell:

```powershell
npm.cmd run build
```

Hasil build berada pada folder `dist`.

## Endpoint API Utama

| Method | Endpoint | Keterangan |
| --- | --- | --- |
| POST | `/auth/login` | Login email/password |
| POST | `/auth/register` | Registrasi user baru |
| GET, POST | `/books` | Daftar dan tambah buku |
| PUT, DELETE | `/books/:id` | Ubah dan hapus buku |
| GET, POST | `/categories` | Daftar dan tambah kategori |
| PUT, DELETE | `/categories/:id` | Ubah dan hapus kategori |
| GET, POST | `/users` | Daftar dan tambah pengguna |
| PUT, DELETE | `/users/:id` | Ubah dan hapus pengguna |
| GET | `/favorites/:userId` | Daftar ID buku favorit |
| PUT | `/favorites/:userId/:bookId` | Tambah/hapus favorit |
| GET, PUT | `/settings/:userId` | Pengaturan akun |

