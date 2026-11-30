# Laporan Testing dan Debugging — UrbanGreen

**Tanggal:** 30 November 2026  
**Basis pengujian:** source project `Urbangreen.rar`  
**Lingkungan:** Node.js 22.16.0, Next.js 14.2.35, TypeScript 5.6.3

## 1. Ringkasan

Project berhasil melewati pemeriksaan TypeScript, ESLint, serta pengujian smoke pada alur data utama Mode Demo. Ditemukan dua masalah keamanan pada konfigurasi autentikasi production dan keduanya telah diperbaiki.

Build production belum dapat divalidasi sampai selesai pada lingkungan pemeriksaan ini karena arsip dependency yang diberikan hanya memuat binary Next.js SWC untuk Windows, sedangkan lingkungan pengujian menggunakan Linux. Next.js mencoba mengunduh binary Linux, tetapi koneksi ke registry npm tidak tersedia. Ini merupakan keterbatasan dependency/lingkungan, bukan error kompilasi source yang telah teridentifikasi.

## 2. Temuan dan perbaikan

| No. | Temuan | Risiko/Dampak | Perbaikan |
|---|---|---|---|
| 1 | JWT production menggunakan secret fallback yang tertanam di source ketika `JWT_SECRET` tidak tersedia atau terlalu pendek. | Pengguna yang mengetahui secret fallback berpotensi membuat token sesi palsu, termasuk token admin. | Production sekarang mewajibkan `JWT_SECRET` minimal 32 karakter. Aplikasi menolak proses login/registrasi sebelum memproses akun jika konfigurasi tersebut belum benar. Fallback hanya dipakai pada development lokal. |
| 2 | Akun pertama yang mendaftar otomatis menjadi admin, dan sebelumnya tersedia opsi penetapan admin hanya berdasarkan email. | Pendaftaran publik dapat memperoleh hak administrator tanpa proses verifikasi kepemilikan email. | Pada production, semua pendaftaran publik sekarang mendapat peran `warga`. Pembuatan admin dilakukan langsung oleh pemilik database. Perilaku akun pertama menjadi admin tetap dipertahankan untuk development lokal. |

## 3. Hasil pengujian

| Pengujian | Hasil | Keterangan |
|---|---|---|
| TypeScript typecheck | LULUS | `tsc --noEmit` tanpa error. |
| ESLint | LULUS | Next.js ESLint tidak menemukan warning atau error. |
| Memuat data awal | LULUS | Mode Demo memuat 8 kecamatan dan 8 data RTH. |
| Membuat laporan | LULUS | Laporan baru berhasil dibuat dan memperoleh kode pelacakan. |
| Melacak laporan | LULUS | Kode pelacakan dapat dicari tanpa membedakan huruf besar/kecil. |
| Privasi laporan anonim | LULUS | `reporter_id` menjadi `null` dan nama pelapor ditampilkan sebagai `Anonim`. |
| Perubahan status laporan | LULUS | Alur `baru → terverifikasi → diproses → selesai` berhasil. |
| Validasi status final | LULUS | Perubahan lanjutan setelah status final ditolak dengan status error 400. |
| Pencarian RTH terdekat | LULUS | Hasil RTH terdekat berhasil dihitung dan diurutkan berdasarkan jarak. |
| Statistik | LULUS | Data laporan terhitung dalam statistik. |
| Validasi secret JWT production | LULUS | Production menolak konfigurasi tanpa secret minimal 32 karakter. |
| Hak akses pendaftaran production | LULUS | Pendaftaran publik mendapat role `warga`, bukan `admin`. |
| Bootstrap admin development | LULUS | Akun pertama pada development lokal tetap mendapat role `admin`. |
| Build production | BELUM TERVERIFIKASI | Binary SWC Linux tidak tersedia dalam arsip `node_modules`; unduhan dependency gagal karena jaringan registry npm tidak tersedia. |

## 4. Konfigurasi wajib sebelum deploy Vercel

1. Tambahkan environment variable `JWT_SECRET` di Vercel dengan nilai acak unik minimal 32 karakter.
2. Tambahkan `DATABASE_URL` dari Neon PostgreSQL agar data tidak bergantung pada memori instance serverless.
3. Deploy ulang setelah environment variable disimpan.
4. Buat akun melalui halaman registrasi. Akun baru akan memiliki role `warga`.
5. Untuk memberikan akses admin pertama, jalankan perintah berikut pada database Neon sebagai pemilik database dan ganti email sesuai akun admin:

```sql
UPDATE users
SET role = 'admin'
WHERE email = 'email-admin-anda@example.com';
```

Jangan memberikan akses SQL/database kepada pengguna umum.

## 5. Perintah verifikasi setelah instalasi bersih

Jalankan pada Node.js 20.x sesuai `package.json`:

```bash
npm ci
npm run typecheck
npm run lint
npm run build
```

`npm ci` pada Vercel/Linux akan memasang binary SWC yang sesuai platform dari dependency lockfile. Build final tetap perlu dijalankan pada lingkungan tersebut karena belum dapat diselesaikan di lingkungan pemeriksaan ini.

## 6. File yang diperbaiki

- `lib/auth.ts`
- `lib/store.ts`
- `app/api/auth/login/route.ts`
- `app/api/auth/register/route.ts`
- `.env.example`

