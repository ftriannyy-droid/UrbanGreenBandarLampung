# Laporan Audit Security & Perbaikan UrbanGreen

Tanggal: 30 November 2026

## Ringkasan

Audit dilakukan terhadap source code UrbanGreen pada lapisan autentikasi, otorisasi, API publik, validasi input, penyimpanan data, kode pelacakan, dan konfigurasi deployment.

## Temuan dan tindakan

| ID | Tingkat | Temuan | Tindakan |
|---|---|---|---|
| SEC-01 | Tinggi | API publik dapat mengembalikan ID dan nama akun pelapor untuk laporan non-anonim. | Data identitas disamarkan pada respons publik; ID pelapor tidak dikirim. |
| SEC-02 | Tinggi | Kode pelacakan lama berurutan dan mudah ditebak. | Kode baru menggunakan suffix acak kriptografis 80-bit. Kode tidak lagi ditampilkan pada daftar publik dan riwayat publik RTH. |
| SEC-03 | Tinggi | Login, registrasi, pelacakan, dan pengiriman laporan belum memiliki pembatasan permintaan. | Ditambahkan rate limiter per alamat IP pada instance aplikasi. |
| SEC-04 | Sedang | Endpoint autentikasi dan laporan menerima body tanpa pemeriksaan media type dan batas body yang konsisten. | Login/registrasi/laporan mewajibkan `application/json`; ukuran body login/registrasi dibatasi 16 KB dan laporan 900 KB. |
| SEC-05 | Sedang | Bcrypt hanya memproses maksimal 72 byte input; validasi sebelumnya mengizinkan password lebih panjang. | Password registrasi dan login dibatasi maksimal 72 karakter dan 72 byte UTF-8. |
| SEC-06 | Tinggi | Production dapat jatuh ke penyimpanan memori/demo ketika database tidak tersedia, sehingga operasi data berisiko tidak persisten. | Production sekarang gagal tertutup jika `DATABASE_URL` tidak ada atau inisialisasi PostgreSQL gagal. Mode Demo hanya untuk development. |
| SEC-07 | Rendah | Header keamanan browser belum lengkap. | Ditambahkan `Strict-Transport-Security`, `Permissions-Policy`, dan `X-Permitted-Cross-Domain-Policies`; header proteksi yang sudah ada dipertahankan. |

## Pemeriksaan yang sudah dijalankan

- TypeScript `tsc --noEmit`: LULUS.
- ESLint melalui Next.js: LULUS, tidak ada warning/error.
- Production build: BELUM DAPAT DIVERIFIKASI. Build berhenti karena paket binary opsional `@next/swc-linux-x64-gnu` / `@next/swc-linux-x64-musl` tidak tersedia pada lingkungan audit. Ini bukan bukti bahwa source build gagal karena error aplikasi; build harus diulang di CI/Vercel dengan dependency terpasang.

## Catatan batasan keamanan

Rate limiter yang ditambahkan menyimpan penghitung di memori proses. Pada Vercel/serverless dengan banyak instance, penghitung tidak dibagi antar-instance dan dapat ter-reset saat instance diganti. Untuk perlindungan produksi yang kuat, aktifkan rate limiting di WAF/edge atau gunakan penyimpanan bersama seperti Redis/Upstash. Rate limiter ini merupakan lapisan tambahan, bukan pengganti kontrol tersebut.

Kode pelacakan yang sudah pernah diterbitkan sebelum perbaikan tetap menggunakan format lama di database. Kode lama tidak diubah otomatis agar tautan yang sudah dibagikan tidak langsung rusak. Kode baru menggunakan format acak. Pertimbangkan rotasi kode lama jika data sebelumnya sudah terekspos.

## Konfigurasi wajib Vercel

- `DATABASE_URL`: connection string PostgreSQL/Neon production.
- `JWT_SECRET`: secret acak unik minimal 32 karakter.
- Jangan commit file `.env` atau secret ke repository.
- Pastikan domain production menggunakan HTTPS.

## Status

Perbaikan source code untuk temuan di atas telah diterapkan. Typecheck dan lint lulus. Deployment production dan pengujian penetrasi eksternal belum dilakukan.
