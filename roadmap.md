# CocoTrace roadmap

## Database PostgreSQL
- [ ] Terapkan relasi profiles, products, batches, inspections, ai_analyses, verifications, blockchain_records, distributions
- [ ] Batasi akses produsen, penugasan verifikator, dan publikasi konsumen dengan RLS
- [ ] Verifikasi struktur dan aturan akses pada database terhubung
- [ ] Pertahankan registrasi perangkat sampai database dapat diverifikasi

- [ ] Design system: dark green, white, cream
- [ ] App shell: left sidebar with icons, header with logo + user profile
- [ ] Dashboard: stats, product chart, latest products table
- [x] Data Produk (list + detail)
- [x] Registrasi Produk (form adds product + blockchain block)
- [ ] Analisis AI (simulated authenticity scoring)
- [ ] Verifikasi Komunitas (votes → verified)
- [ ] Blockchain Records (hash chain + validation)
- [ ] QR Code (generate + download)
- [ ] Pengaturan
- [ ] Sample data only for now (no saving to database yet)

## Registrasi tersimpan
- [x] Penyimpanan produk dan foto di perangkat (IndexedDB)
- [x] Form wajib, batch otomatis, pesan berhasil/gagal
- [x] Daftar dan detail membaca produk tersimpan
- [x] Uji validasi dan alur simpan sampai setelah muat ulang

Penyimpanan saat ini khusus perangkat/browser ini. Sinkronisasi Lovable Cloud tidak diterapkan karena layanan belum siap.
