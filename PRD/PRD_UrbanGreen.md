<p align="center">
  <img src="logo-uti.png" alt="Logo Universitas Teknokrat Indonesia" width="170">
</p>

<h2 align="center">UNIVERSITAS TEKNOKRAT INDONESIA</h2>
<p align="center">Product Requirement Document (PRD)</p>

# Pengembangan Platform Digital UrbanGreen untuk Pemetaan, Informasi, dan Pelaporan Kondisi Ruang Terbuka Hijau di Kota Bandar Lampung

| | |
|---|---|
| **Disusun oleh** | Kelompok Daisy Mahasiswa |
| **Dosen Pengampu** | Dr. Erliyan Redy Susanto, M.Kom |
| **Versi** | 1.1 (revisi stack untuk Vercel) |
| **Tanggal** | 30 November 2026 |
| **Stack** | Next.js · PostgreSQL (Neon) · Vercel |

---

## Daftar Isi

1. [Ringkasan Eksekutif](#1-ringkasan-eksekutif)
2. [Latar Belakang dan Permasalahan](#2-latar-belakang-dan-permasalahan)
3. [Tujuan dan Indikator Keberhasilan](#3-tujuan-dan-indikator-keberhasilan)
4. [Ruang Lingkup](#4-ruang-lingkup)
5. [Pemangku Kepentingan dan Persona](#5-pemangku-kepentingan-dan-persona)
6. [Hasil Brainstorming](#6-hasil-brainstorming)
7. [Kebutuhan Fungsional](#7-kebutuhan-fungsional)
8. [Kebutuhan Non-Fungsional](#8-kebutuhan-non-fungsional)
9. [Alur Pengguna Utama](#9-alur-pengguna-utama)
10. [Arsitektur dan Teknologi](#10-arsitektur-dan-teknologi)
11. [Model Data](#11-model-data)
12. [Rancangan Endpoint API](#12-rancangan-endpoint-api)
13. [Validasi PRD terhadap Next.js, PostgreSQL, dan Vercel](#13-validasi-prd-terhadap-nextjs-postgresql-dan-vercel)
14. [Spesifikasi Branding dan Footer Aplikasi](#14-spesifikasi-branding-dan-footer-aplikasi)
15. [Rencana Rilis](#15-rencana-rilis)
16. [Kriteria Penerimaan](#16-kriteria-penerimaan)
17. [Risiko dan Mitigasi](#17-risiko-dan-mitigasi)
18. [Lampiran: Glosarium](#18-lampiran-glosarium)

---

## 1. Ringkasan Eksekutif

UrbanGreen adalah platform digital berbasis web yang menyatukan tiga fungsi utama untuk Ruang Terbuka Hijau (RTH) di Kota Bandar Lampung:

1. **Pemetaan** lokasi dan kondisi RTH secara geospasial.
2. **Informasi** RTH yang dapat diakses publik.
3. **Pelaporan** kondisi RTH oleh warga yang dapat ditindaklanjuti oleh pengelola.

Platform dibangun dengan Next.js (TypeScript) sebagai satu aplikasi full-stack yang di-deploy di Vercel, dengan PostgreSQL (Neon) sebagai basis data.

> **Catatan penyusunan:** dokumen ini disusun dari sintesis hasil brainstorming kelompok berdasarkan judul proyek. Data kuantitatif (jumlah taman, target pengguna) bersifat asumsi awal dan perlu diverifikasi dengan data resmi instansi terkait sebelum implementasi.

---

## 2. Latar Belakang dan Permasalahan

Ruang terbuka hijau berperan penting bagi kualitas udara, pengendalian suhu perkotaan, resapan air, dan kesehatan sosial masyarakat. Regulasi penataan ruang mensyaratkan proporsi RTH sebesar 30% dari luas wilayah kota (20% publik dan 10% privat). Pada praktiknya, pengelolaan RTH menghadapi beberapa kendala yang juga menjadi hasil brainstorming kelompok:

- Data lokasi, luas, dan kondisi RTH tersebar di banyak sumber dan tidak selalu mutakhir.
- Warga tidak memiliki kanal yang mudah untuk melaporkan fasilitas rusak, sampah, pohon tumbang, atau lampu taman mati.
- Informasi publik tentang fasilitas, jam operasional, dan kegiatan di RTH minim dan tidak terpusat.
- Pengelola sulit memprioritaskan perbaikan karena tidak ada riwayat laporan dan statistik kondisi yang terstruktur.
- Tidak ada indikator transparan yang memperlihatkan perkembangan kondisi RTH dari waktu ke waktu.

---

## 3. Tujuan dan Indikator Keberhasilan

| Tujuan | Indikator (KPI) | Target (asumsi awal) |
|---|---|---|
| Menyediakan peta RTH terpadu | Persentase RTH terdata dalam sistem | ≥ 80% RTH publik pada tahap pilot |
| Mempermudah pelaporan warga | Waktu pengisian laporan | ≤ 2 menit per laporan |
| Mempercepat tindak lanjut | Median waktu laporan hingga status "Diproses" | ≤ 3 hari kerja |
| Meningkatkan transparansi | Jumlah laporan berstatus selesai yang tampil publik | ≥ 60% laporan terselesaikan |
| Kinerja sistem | p95 waktu respons API peta | ≤ 500 ms |

---

## 4. Ruang Lingkup

### 4.1 Dalam Lingkup (In Scope)

- Peta interaktif RTH Kota Bandar Lampung (titik dan poligon) dengan filter kategori, kecamatan, dan kondisi.
- Halaman detail RTH: profil, foto, fasilitas, luas, kondisi terkini, dan riwayat laporan.
- Pelaporan kondisi oleh warga lengkap dengan foto dan lokasi GPS.
- Dasbor admin/pengelola untuk verifikasi, penugasan, dan pembaruan status laporan.
- Pengelolaan data master RTH oleh admin, termasuk impor GeoJSON.
- Statistik dan ekspor laporan (CSV) untuk evaluasi.

### 4.2 Di Luar Lingkup (Out of Scope)

- Aplikasi mobile native (tahap awal memakai web responsif/PWA).
- Integrasi langsung dengan sistem kepegawaian dan anggaran pemerintah daerah.
- Pemantauan sensor IoT (kualitas udara, kelembapan tanah), dicatat sebagai pengembangan lanjutan.
- Pembayaran atau reservasi fasilitas berbayar.

---

## 5. Pemangku Kepentingan dan Persona

| Peran | Deskripsi | Kebutuhan Utama |
|---|---|---|
| Warga / Pengunjung | Masyarakat umum, komunitas, mahasiswa | Menemukan RTH, melihat informasi, melapor tanpa proses rumit |
| Pelapor Terdaftar | Warga yang membuat akun | Melacak status laporan, riwayat laporan |
| Petugas Lapangan / Pengelola | Staf dinas atau pengelola taman | Menerima tugas, memperbarui progres, mengunggah bukti perbaikan |
| Admin Dinas | Pengelola konten dan data master | Verifikasi laporan, kelola data RTH, lihat statistik |
| Super Admin | Administrator sistem | Kelola pengguna, peran, dan konfigurasi |

---

## 6. Hasil Brainstorming

Ide-ide yang muncul dikelompokkan dan diprioritaskan dengan metode MoSCoW:

| Prioritas | Ide / Fitur |
|---|---|
| **Must have** | Peta interaktif RTH; detail RTH; form laporan dengan foto dan GPS; verifikasi dan status laporan; login berbasis peran; footer hak cipta |
| **Should have** | Statistik kondisi RTH per kecamatan; notifikasi perubahan status; pencarian dan filter; ekspor CSV |
| **Could have** | Penilaian/ulasan taman; kalender kegiatan RTH; peringkat taman terbaik; mode gelap |
| **Won't have (rilis ini)** | Aplikasi mobile native; integrasi sensor IoT; reservasi berbayar |

---

## 7. Kebutuhan Fungsional

| ID | Kebutuhan | Peran | Prioritas |
|---|---|---|---|
| FR-01 | Sistem menampilkan peta RTH dengan marker/poligon dan klaster pada zoom jauh | Publik | Must |
| FR-02 | Pengguna dapat memfilter RTH berdasarkan kategori (taman kota, hutan kota, jalur hijau, lapangan, pemakaman), kecamatan, dan kondisi | Publik | Must |
| FR-03 | Pengguna dapat mencari RTH berdasarkan nama dan melihat RTH terdekat dari lokasinya | Publik | Should |
| FR-04 | Halaman detail RTH menampilkan profil, luas, fasilitas, foto, skor kondisi, dan riwayat laporan | Publik | Must |
| FR-05 | Pengguna dapat mengirim laporan (kategori, deskripsi, foto maks. 3 berkas, lokasi GPS/pin peta) | Publik/Terdaftar | Must |
| FR-06 | Pengguna dapat mendaftar, masuk, keluar, dan mengatur ulang kata sandi | Terdaftar | Must |
| FR-07 | Pelapor dapat melacak status laporan: Baru → Terverifikasi → Diproses → Selesai / Ditolak | Terdaftar | Must |
| FR-08 | Admin dapat memverifikasi, menolak (dengan alasan), dan menugaskan laporan ke petugas | Admin | Must |
| FR-09 | Petugas dapat memperbarui progres dan mengunggah foto bukti penyelesaian | Petugas | Must |
| FR-10 | Admin dapat menambah, mengubah, dan menonaktifkan data RTH, serta mengimpor GeoJSON | Admin | Must |
| FR-11 | Sistem menampilkan statistik laporan dan kondisi RTH per kecamatan dan kategori | Admin/Publik | Should |
| FR-12 | Admin dapat mengekspor data laporan ke CSV | Admin | Should |
| FR-13 | Sistem mengirim notifikasi (email) saat status laporan berubah | Terdaftar | Should |
| FR-14 | Sistem mencatat log audit atas perubahan data dan status | Admin | Must |
| FR-15 | Setiap halaman aplikasi menampilkan logo Universitas Teknokrat Indonesia dan footer: "Copyright©2026 by Kelompok Daisy Mahasiswa dan Dr. Erliyan Redy Susanto, M.Kom" | Semua | Must |

---

## 8. Kebutuhan Non-Fungsional

| ID | Aspek | Kebutuhan |
|---|---|---|
| NFR-01 | Kinerja | p95 respons API ≤ 500 ms untuk 100 pengguna bersamaan; indeks B-tree pada kolom koordinat, status, dan tanggal |
| NFR-02 | Keamanan | Kata sandi di-hash bcrypt; sesi JWT di cookie HttpOnly dengan masa berlaku; RBAC; validasi input; proteksi CSRF, XSS, dan SQL injection; rate limiting pada pelaporan dan login |
| NFR-03 | Privasi | Data pribadi pelapor minimal; pelapor dapat memilih tampil anonim di publik; sesuai UU Pelindungan Data Pribadi |
| NFR-04 | Ketersediaan | Target uptime 99% pada tahap pilot; backup basis data harian |
| NFR-05 | Kegunaan | Responsif (mobile-first), kontras memenuhi WCAG 2.1 AA, bahasa Indonesia |
| NFR-06 | Skalabilitas | Fungsi serverless stateless yang menskalakan otomatis; basis data mendukung ≥ 100.000 laporan |
| NFR-07 | Pemeliharaan | Migrasi basis data berversi, pengujian otomatis, CI, logging terstruktur |
| NFR-08 | Penyimpanan berkas | Foto dikompresi dan dibatasi 5 MB per berkas; hanya JPEG/PNG/WebP |

---

## 9. Alur Pengguna Utama

### 9.1 Alur Pelaporan Warga

1. Warga membuka peta atau halaman detail RTH, lalu memilih "Laporkan Kondisi".
2. Warga memilih kategori masalah, mengisi deskripsi, mengunggah foto, dan menandai lokasi.
3. Sistem memvalidasi input, menyimpan laporan berstatus Baru, dan menampilkan kode pelacakan.
4. Admin memverifikasi dan menugaskan petugas; status berubah menjadi Diproses.
5. Petugas menyelesaikan perbaikan dan mengunggah bukti; status menjadi Selesai dan pelapor diberi notifikasi.

### 9.2 Alur Penelusuran Informasi

1. Pengunjung membuka peta, menerapkan filter, dan memilih RTH.
2. Pengunjung melihat detail, fasilitas, kondisi, dan riwayat perbaikan.

---

## 10. Arsitektur dan Teknologi

Seluruh komponen dipilih dari teknologi yang didukung langsung (native) oleh Vercel agar proses deployment sederhana dan bebas konfigurasi khusus.

### 10.1 Pilihan Teknologi

| Lapisan | Teknologi | Alasan |
|---|---|---|
| Framework | Next.js (App Router) + TypeScript | Full-stack dalam satu repositori; didukung penuh Vercel tanpa konfigurasi tambahan |
| Antarmuka | Tailwind CSS, Leaflet (react-leaflet) dengan peta OpenStreetMap, Recharts | Responsif, ringan, tanpa biaya lisensi peta |
| Backend API | Next.js Route Handlers (`app/api/*/route.ts`) | Berjalan sebagai Vercel Functions (runtime Node.js); satu deployment untuk UI dan API |
| Basis data | PostgreSQL (Neon, via Vercel Marketplace) | PostgreSQL penuh, serverless, mudah dihubungkan ke Vercel |
| Akses data | Drizzle ORM + `@neondatabase/serverless` | Cocok untuk lingkungan serverless dan bertipe aman (type-safe) |
| Autentikasi | bcryptjs (JavaScript murni) + jose (JWT) di cookie HttpOnly | Tanpa dependensi native sehingga aman saat build di Vercel |
| Validasi | Zod | Validasi input di sisi server dan klien dengan skema yang sama |
| Penyimpanan foto | Vercel Blob (unggah langsung dari browser) | Fungsi serverless tidak boleh menulis ke disk dan dibatasi ukuran body |
| Email (opsional) | Resend | Notifikasi status laporan; dapat dinonaktifkan tanpa memengaruhi fitur inti |
| Deployment | Vercel (integrasi GitHub) dengan Environment Variables | Deploy otomatis setiap push, pratinjau per cabang |
| Kualitas | ESLint, TypeScript strict, Vitest | Mencegah galat sebelum deploy |

### 10.2 Diagram Arsitektur (Logis)

```text
[Browser / PWA]
       |  HTTPS
[Vercel Edge Network / CDN]
       |
[Next.js di Vercel]
   +-- Halaman (React, App Router)
   +-- Route Handlers /api/*  (Vercel Functions)
            |                       |
   [PostgreSQL - Neon]       [Vercel Blob: foto]
            |
   [Resend: email notifikasi (opsional)]
```

### 10.3 Prinsip Rekayasa agar Aman di Vercel

- Tidak ada akses basis data saat proses build; halaman yang butuh data mengambilnya saat runtime.
- Tidak ada penulisan ke sistem berkas saat runtime; semua foto disimpan di Vercel Blob.
- Tidak memakai dependensi native atau bahasa selain JavaScript/TypeScript pada aplikasi.
- Seluruh rahasia (`DATABASE_URL`, `JWT_SECRET`, `BLOB_READ_WRITE_TOKEN`, `ADMIN_EMAIL`) disimpan di Environment Variables Vercel.
- Koneksi basis data memakai connection string *pooled* dari Neon.

---

## 11. Model Data

Entitas utama: pengguna, kecamatan, RTH, laporan, foto laporan, riwayat status, dan log audit. Koordinat disimpan sebagai latitude/longitude dan batas area RTH sebagai GeoJSON (JSONB), sehingga tidak memerlukan ekstensi khusus. Pencarian RTH terdekat memakai rumus Haversine. Skema berikut adalah rancangan awal.

```sql
CREATE TABLE users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'warga' CHECK (role IN ('warga','petugas','admin')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE districts (
  id SERIAL PRIMARY KEY,
  name TEXT NOT NULL UNIQUE
);

CREATE TABLE rth (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  category TEXT NOT NULL,
  district_id INT REFERENCES districts(id),
  address TEXT,
  area_m2 NUMERIC(12,2),
  facilities TEXT[] NOT NULL DEFAULT '{}',
  condition TEXT NOT NULL DEFAULT 'baik' CHECK (condition IN ('baik','sedang','rusak')),
  lat DOUBLE PRECISION NOT NULL,
  lng DOUBLE PRECISION NOT NULL,
  boundary JSONB,
  is_active BOOLEAN NOT NULL DEFAULT true,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX rth_coord_idx ON rth (lat, lng);

CREATE TABLE reports (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tracking_code TEXT NOT NULL UNIQUE,
  rth_id UUID NOT NULL REFERENCES rth(id),
  reporter_id UUID REFERENCES users(id),
  category TEXT NOT NULL,
  description TEXT NOT NULL CHECK (char_length(description) <= 2000),
  lat DOUBLE PRECISION,
  lng DOUBLE PRECISION,
  is_anonymous BOOLEAN NOT NULL DEFAULT false,
  status TEXT NOT NULL DEFAULT 'baru'
    CHECK (status IN ('baru','terverifikasi','diproses','selesai','ditolak')),
  assigned_to UUID REFERENCES users(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX reports_status_idx ON reports (status, created_at DESC);

-- Tabel pendukung: report_photos (URL Vercel Blob), report_history, audit_logs
```

---

## 12. Rancangan Endpoint API

Seluruh endpoint diimplementasikan sebagai Next.js Route Handler di folder `app/api` dan berjalan di domain yang sama dengan antarmuka (tanpa CORS).

| Metode | Endpoint | Fungsi | Akses |
|---|---|---|---|
| GET | `/api/rth?q=&category=&district=&condition=` | Daftar RTH sesuai filter | Publik |
| GET | `/api/rth/{id}` | Detail RTH | Publik |
| GET | `/api/rth/nearby?lat=&lng=&radius_km=` | RTH terdekat (Haversine) | Publik |
| POST | `/api/reports` | Kirim laporan (foto sudah diunggah ke Vercel Blob) | Publik / terdaftar |
| GET | `/api/reports/track?code=` | Lacak status laporan | Publik |
| GET | `/api/me/reports` | Riwayat laporan pengguna | Terdaftar |
| PATCH | `/api/admin/reports/{id}` | Verifikasi, tolak, atau tugaskan | Admin |
| PATCH | `/api/petugas/tasks/{id}` | Mulai atau selesaikan tugas | Petugas |
| POST | `/api/admin/rth` | Tambah RTH / impor GeoJSON | Admin |
| GET | `/api/stats` | Statistik per kecamatan, kategori, dan bulan | Publik |
| GET | `/api/admin/reports/export` | Ekspor CSV | Admin |
| POST | `/api/auth/register`, `/login`, `/logout` | Autentikasi | Publik |

---

## 13. Validasi PRD terhadap Next.js, PostgreSQL, dan Vercel

Setiap kebutuhan diperiksa kelayakannya terhadap stack yang dipilih dan batasan platform Vercel. Hasil: seluruh kebutuhan Must dan Should dapat dipenuhi, dengan catatan implementasi berikut.

| Kebutuhan | Dukungan Teknologi | Hasil | Catatan |
|---|---|---|---|
| FR-01, FR-02 Peta & filter | PostgreSQL + Leaflet (client component) | Layak | Leaflet dimuat dengan dynamic import tanpa SSR |
| FR-03 RTH terdekat | Rumus Haversine di SQL | Layak | Cukup untuk ratusan titik RTH; tanpa PostGIS |
| FR-04 Detail RTH | Next.js + Drizzle | Layak | Data diambil saat runtime, bukan saat build |
| FR-05 Laporan + foto | Vercel Blob (client upload) + Route Handler | Layak | Foto dikompresi di browser; batas body fungsi Vercel dihindari |
| FR-06 Auth | bcryptjs + jose + cookie HttpOnly | Layak | Reset kata sandi lewat admin pada rilis pertama |
| FR-07–09 Alur status | Transaksi PostgreSQL + tabel riwayat | Layak | Validasi transisi status di server |
| FR-10 Impor GeoJSON | Parsing JSON + validasi Zod | Layak | Batasi ukuran berkas impor |
| FR-11 Statistik | Agregasi SQL (GROUP BY) | Layak | Dapat di-cache dengan revalidate |
| FR-12 Ekspor CSV | Route Handler dengan respons text/csv | Layak | — |
| FR-13 Notifikasi email | Resend API | Layak (opsional) | Perlu API key; gagal kirim tidak menggagalkan laporan |
| FR-14 Audit log | Tabel `audit_logs` dalam transaksi yang sama | Layak | — |
| FR-15 Logo & footer | Komponen Footer di `app/layout.tsx` | Layak | Satu layout induk menjamin muncul di semua halaman |
| NFR-01 Kinerja | Vercel Functions + driver serverless Neon + indeks | Layak | Cold start singkat; verifikasi dengan uji beban |
| NFR-02 Keamanan | Zod, query terparameter, cookie HttpOnly/Secure, rate limiting | Layak | Tinjau keamanan sebelum rilis |
| NFR-06 Skalabilitas | Fungsi serverless otomatis menskalakan; Neon pooled | Layak | Gunakan connection string pooled |

**Batasan platform yang diperhitungkan:**

1. Fungsi serverless tidak dapat menulis ke disk, sehingga foto memakai Vercel Blob.
2. Ukuran body permintaan fungsi dibatasi, sehingga foto diunggah langsung dari browser.
3. Tidak boleh ada akses basis data saat build, sehingga halaman data diambil saat runtime.
4. Setiap fungsi punya batas durasi eksekusi, sehingga kueri harus berindeks dan ringan.

---

## 14. Spesifikasi Branding dan Footer Aplikasi

- Logo Universitas Teknokrat Indonesia ditampilkan pada header seluruh halaman (kiri atas) dan pada halaman login.
- Footer pada setiap halaman memuat teks tepat seperti berikut:
  **Copyright©2026 by Kelompok Daisy Mahasiswa dan Dr. Erliyan Redy Susanto, M.Kom**
- Footer berada di dasar halaman, rata tengah, tidak dapat dihapus melalui panel admin, dan tampil pada versi desktop maupun mobile.
- Implementasi: komponen Footer tunggal yang dipasang hanya di `app/layout.tsx`, sehingga logo dan footer konsisten di seluruh rute.

Contoh potongan komponen:

```tsx
export function Footer() {
  return (
    <footer className="site-footer">
      <p>Copyright©2026 by Kelompok Daisy Mahasiswa dan Dr. Erliyan Redy Susanto, M.Kom</p>
    </footer>
  );
}
```

---

## 15. Rencana Rilis

| Fase | Durasi | Keluaran |
|---|---|---|
| 1. Analisis & desain | Minggu 1–2 | PRD final, ERD, wireframe, skema basis data |
| 2. Fondasi | Minggu 3–4 | Proyek Next.js, migrasi DB, autentikasi, layout (logo & footer) |
| 3. Peta & informasi RTH | Minggu 5–7 | FR-01 s.d. FR-04, FR-10 |
| 4. Pelaporan & alur status | Minggu 8–10 | FR-05 s.d. FR-09, FR-14 |
| 5. Statistik & notifikasi | Minggu 11–12 | FR-11 s.d. FR-13 |
| 6. Pengujian & rilis pilot | Minggu 13–14 | Uji beban, UAT, deployment, dokumentasi |

---

## 16. Kriteria Penerimaan

- Seluruh kebutuhan berprioritas Must lulus uji fungsional.
- Peta memuat data RTH dengan p95 ≤ 500 ms pada uji beban 100 pengguna bersamaan.
- Laporan dapat dibuat, diverifikasi, diproses, dan diselesaikan end-to-end dengan riwayat tercatat.
- Logo Universitas Teknokrat Indonesia dan teks footer tampil identik pada semua halaman.
- Tidak ada temuan keamanan berkategori tinggi pada pengujian dasar (OWASP Top 10).

---

## 17. Risiko dan Mitigasi

| Risiko | Dampak | Mitigasi |
|---|---|---|
| Data RTH resmi tidak lengkap | Peta tidak representatif | Pendataan bertahap dan kerja sama dengan dinas terkait |
| Laporan palsu/spam | Beban verifikasi tinggi | Rate limiting, captcha, verifikasi admin |
| Penyalahgunaan unggahan | Risiko keamanan server | Validasi tipe, batas ukuran, pemindaian dasar |
| Keterbatasan waktu & keahlian tim | Jadwal mundur | Prioritas MoSCoW, pairing, pembagian modul |
| Adopsi rendah | Manfaat tidak tercapai | Sosialisasi kampus dan komunitas, antarmuka sederhana |

---

## 18. Lampiran: Glosarium

| Istilah | Arti |
|---|---|
| RTH | Ruang Terbuka Hijau |
| Neon | Layanan PostgreSQL serverless yang terintegrasi dengan Vercel |
| Haversine | Rumus untuk menghitung jarak dua koordinat di permukaan bumi |
| RBAC | Role-Based Access Control |
| Route Handler | Fungsi API di Next.js (`app/api`) yang berjalan sebagai Vercel Function |
| MoSCoW | Metode prioritas: Must, Should, Could, Won't |

---

<p align="center"><sub>Copyright©2026 by Kelompok Daisy Mahasiswa dan Dr. Erliyan Redy Susanto, M.Kom</sub></p>
