# Temuan Audit (Fase 0 + Fase 1)

Catatan hidup. Setiap audit fase menambah temuan baru di bawah. **Semua temuan di sini
DITUNDA** -- baru dikerjakan setelah SELURUH fase selesai dibangun dan diaudit (instruksi
pengguna, 2026-12-08). Jangan hapus baris; tandai status saat dikerjakan.

Status: `terbuka` | `dikerjakan` | `tidak-relevan` (dgn alasan)

## Audit #1 -- Fase 0 + Fase 1 (MS-0.1..MS-1.7), 2026-12-08

Dilakukan agent independen (general-purpose, belum lihat histori kerja). Ringkasan status
milestone: MS-0.1 partial, 0.2 lengkap, 0.3 partial, 0.4 partial, 1.1 lengkap, 1.2 partial,
1.3 lengkap, 1.4 partial, 1.5 partial, 1.6 partial, 1.7 partial.

| # | Severity | Status | Ringkasan | Rujukan doc | Lokasi |
|---|---|---|---|---|---|
| 1 | High | terbuka | Service worker (`apps/web/sw.js`) hanya precache file same-origin; modul CDN (Preact/htm/Dexie/supabase-js dari esm.sh) tak ter-cache -- offline cold-load bisa gagal total render. | MS-0.1/MS-0.4 syarat lulus (PWA kosong terbuka offline) | apps/web/sw.js |
| 2 | High | terbuka | `revokeDevice()` (devices.js) dan `recoverAsOwner()` (pairing.js) sudah ada di backend+client lib tapi TAK PERNAH dipanggil dari UI manapun -- FR-LOG-04 (cabut/pulihkan perangkat) tak bisa dilakukan lewat app sungguhan. | FR-LOG-04 AC1/AC2 | apps/web/src/main.js (tak ada pemanggil) |
| 3 | Medium | terbuka | FR-USR-02 "Persetujuan PIN" (modal approval saat anggota tak berizin coba aksi) -- nol implementasi, cuma komentar di auth.js. | FR-USR-02 AC1/AC2, MS-1.5 syarat lulus | apps/web/src/auth.js (komentar saja) |
| 4 | Medium | terbuka | FR-USR-03 AC2: mode sederhana tak menyembunyikan menu admin -- tombol Anggota/Perangkat gated oleh permission, bukan `view_mode`. | FR-USR-03 AC2 | apps/web/src/main.js (Home()) |
| 5 | Medium | terbuka | `qr_payload`/`wa_url` sudah dikembalikan device-invite-create tapi dibuang client; DevicesScreen cuma tampilkan kode teks. Layar approval tak tampilkan jenis perangkat/waktu/peringatan wajib. | FR-LOG-01 AC1/AC5, BR-LOG-12 | apps/web/src/main.js (DevicesScreen) |
| 6 | Medium | terbuka | `devices.code` pakai hex random (`authUser.user.id.slice(0,8)`), bukan skema sekuensial "A1, A2, ..." per toko. | BR-LOG-14, FR-LOG-01 AC3 | supabase/functions/device-invite-approve, device-register-owner |
| 7 | Medium | terbuka | Konflik dokumen: Model_data.md §4.1 tandai `see_activity_log` sbg (P), Aturan_bisnis_dan_glosarium.md §3.2 tidak. Kode (roles.mjs, migrasi 0028) ikut bacaan yang longgar tanpa menandai konfliknya -- perlu keputusan produk. | Model_data.md §4.1 vs Aturan_bisnis §3.2 | packages/shared/roles.mjs (OWNER_ONLY_KEYS) |
| 8 | Low | terbuka | Tak ada pesan "aksi ini perlu internet" saat aksi langkah-PIN dicoba offline -- cuma error jaringan mentah. | MS-1.6 syarat lulus | apps/web/src/main.js (semua alur prompt() PIN) |
| 9 | Low | terbuka | Fingerprint rate-limit pakai header `x-forwarded-for` (bisa dipalsukan client) sebelum `cf-connecting-ip`. Cap 20/toko tetap jadi backstop. | BR-LOG-12 | supabase/functions/device-invite-request/index.ts |
| 10 | Low | terbuka | Filter log aktivitas (per anggota/jenis aksi/tanggal) belum ada di `activity_log_list` atau UI -- cuma limit jumlah baris. | FR-USR-04 AC1 | supabase/migrations/0028..., apps/web/src/main.js (MembersScreen) |
| 11 | Low/nit | terbuka | Pesan error register toko tak persis "Login sudah terdaftar" -- muncul pesan generik Supabase auth. | FR-ADM-01 AC2 (nama FR perlu dicek ulang) | supabase/functions/admin-create-toko |

### Sudah dikonfirmasi bersih (tidak perlu tindakan)
- PBKDF2-SHA256 210.000 iterasi satu-satunya jalur hash PIN; bcrypt/crypt()/gen_salt lama sudah tergantikan total di skema final.
- Bug `search_path` mengecualikan `extensions` tidak berulang di fungsi lain selain yang sudah diperbaiki (0029).
- Model auth KP-06 (device-JWT + PIN step-up, password hanya utk BR-LOG-10) konsisten di semua RPC/Edge Function.
- RLS menolak device baca tabel sensitif langsung lewat PostgREST (NFR-SEC-10/14/TS-SEC-07).
- Preset peran (`roles.mjs`) cocok persis dgn tabel §3.2 utk 4 peran.
- 26 unit test `packages/shared/*.test.mjs` lolos semua.

### Gap yang SUDAH diketahui sebelumnya (bukan temuan baru, dicatat utk kelengkapan)
- FR-LOG-03 AC3 (laci pribadi & gerbang jualan) ditunda ke MS-4.1.
- FR-USR-04 AC4 (kartu ringkasan beranda mode sederhana) ditunda ke MS-2.x.
- UI PIN pakai `prompt()` bukan modal (DevicesScreen/MembersScreen) -- shortcut UX diketahui.
- Migrasi 0016-0019 (edge function lama) belum di-backfill ke repo lokal.
- `platform_admins`/toko sungguhan belum ada -- semua pengujian lewat data seed/SQL transaksi rollback, belum end-to-end lewat app nyata.
