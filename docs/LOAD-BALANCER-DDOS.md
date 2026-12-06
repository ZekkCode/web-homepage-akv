# Arsitektur Load Balancing & Perlindungan Anti-DDoS AKV

Dokumen ini menjelaskan lapisan **Load Balancing, CDN Origin Shielding, Rate Limiting, Circuit Breaker, dan Failover Multi-Origin** untuk website **AKV (Arah Karya Visual)** di `https://akv.zakariamp.id`.

---

## Ringkasan 5 Lapisan Perlindungan

| Lapisan | Mekanisme | Status Saat Ini | Fungsi Saat Trafik Tinggi / DDoS |
| :--- | :--- | :--- | :--- |
| **1. Global Anycast Edge & L3/L4/L7 DDoS** | Vercel Global Edge Network (`akv.zakariamp.id` CNAME ke Vercel Anycast) + Automatic DDoS Mitigation | **Aktif otomatis** | Menyerap serangan volumetrik L3/L4/L7 dan membagi trafik ke Edge PoP terdekat (`sin1` untuk Indonesia). Trafik yang diblokir WAF/DDoS tidak dihitung tagihan. |
| **2. Edge CDN Origin Shield + Request Collapsing** | `vercel.json` (`Cache-Control` `s-maxage=300, stale-while-revalidate=86400`) + `/api/public-content` (`Vercel-CDN-Cache-Control` + Runtime Cache + Circuit Breaker) | **Aktif setelah deploy** | Mengganti 7-8 query langsung browser ke Supabase menjadi 1 endpoint ter-cache di CDN Edge. Ribuan request bersamaan digabung (*request collapsing*) menjadi 1 query saja sehingga Supabase tidak tumbang. |
| **3. Fluid Compute Autoscaling & Fast Cancellation** | `vercel.json` (`fluid: true`, `regions: ["sin1"]`, `maxDuration: 15`, `supportsCancellation: true`) + `/api/health` | **Aktif setelah deploy** | Function otomatis scale hingga 30.000 konkurensi lintas Availability Zone dengan failover otomatis. Koneksi hit-and-run DDoS langsung dibatalkan (`request.signal`) agar tidak menggantungkan koneksi upstream. |
| **4. API Gateway Rate Limiter & Anti-Bot** | `api/_lib/shield.js`, `/api/bumper-order`, `/api/upload-r2`, honeypot + timing guard, dan Postgres rate guard di `supabase/setup.sql` | **Aktif setelah deploy** (+ jalankan `setup.sql`) | Membatasi flood order (2/mnt & 5/10mnt per IP, 3/15mnt per nomor WA), lookup lacak (30/mnt), dan brute-force admin (blokir 429 setelah 10 gagal auth/5mnt + validasi format JWT sebelum menyentuh Supabase Auth). |
| **5. Multi-Origin Dual-Cloud Load Balancer (Opsional)** | Cloudflare Worker di `infra/edge-load-balancer/` (Vercel Primary + Cloudflare Pages Backup Mirror) | **Siap deploy kapan saja** | Membagi trafik (`weighted`) atau otomatis memindahkan trafik (`failover`) ke mirror Cloudflare Pages bila origin Vercel penuh/terganggu, plus blokir probe exploit & Cloudflare Under Attack Mode. |

---

## Alur Trafik Saat Serangan DDoS Terjadi

```text
Pengunjung / Bot DDoS
        |
        v
[1] Global Anycast Edge (Vercel PoP / Opsional Cloudflare Worker LB)
    - L3/L4/L7 DDoS Mitigation & WAF
    - Halaman statis prerender (/, /portofolio, /layanan/*) + /assets/*
      langsung dilayani dari Edge Cache (0 beban server & 0 beban database)
        |
        +---> GET /api/public-content
        |       -> Edge CDN Cache (s-maxage=120, SWR=86400)
        |       -> Runtime Cache Regional (sin1)
        |       -> Circuit Breaker -> fallback static site.js bila DB sibuk
        |
        +---> POST/GET /api/bumper-order
        |       -> Same-Origin + Max 16KB + Honeypot + Rate Limit (429 + Retry-After)
        |       -> Supabase RPC (guard per-WA 3/15mnt & global 25/5mnt)
        |
        +---> POST/DELETE /api/upload-r2
        |       -> Same-Origin + Max 4.4MB + Rate Limit + JWT pre-check + brute-force lock
        |       -> Supabase Auth -> Cloudflare R2
        |
        +---> GET /api/health (?deep=1)
                -> Health probe untuk External Load Balancer & Uptime Monitor
```

---

## Langkah Operasional Wajib (Sekali Saja)

### 1. Jalankan `supabase/setup.sql` di Supabase SQL Editor
Buka Supabase Dashboard -> **SQL Editor** -> tempel isi `supabase/setup.sql` -> klik **Run**.
Ini mengaktifkan:
- Tabel `promo_popups` dan `bumper_orders` beserta RLS Admin-only.
- RPC aman `create_bumper_order` dengan **guard anti-flood langsung di PostgreSQL** (maks 3 order / 15 menit per WA dan circuit breaker global 25 order / 5 menit) agar tetap aman meski penyerang memanggil REST Supabase langsung.
- RPC `track_bumper_order` dengan validasi pola kode order sebelum query.

### 2. Aturan Vercel Firewall WAF (Rekomendasi Rollout Bertahap)
Jika sudah login ke Vercel CLI (`npx vercel login` & `npx vercel link`), kamu bisa menambahkan aturan WAF bertahap (mulai dari mode `log`, cek di Vercel Dashboard -> Firewall -> Traffic, lalu ubah ke `rate_limit` / `deny`):

```bash
# 1. Blokir probe exploit umum (uji dulu dengan --action log)
npx vercel firewall rules add "Block exploit probes" \
  --condition '{"type":"path","op":"inc","value":["/wp-admin","/wp-login.php","/.env","/.git/config","/phpmyadmin","/xmlrpc.php"]}' \
  --action log --yes

# 2. Rate limit global seluruh endpoint /api/* per IP di level Edge WAF (0 biaya function)
npx vercel firewall rules add "Rate limit AKV API" \
  --condition '{"type":"path","op":"pre","value":"/api/"}' \
  --action rate_limit \
  --rate-limit-window 60 \
  --rate-limit-requests 120 \
  --rate-limit-keys ip \
  --rate-limit-action log --yes

# 3. Review perubahan lalu publish dari akun pemilik
npx vercel firewall diff
npx vercel firewall publish
```

**Tombol Darurat Saat DDoS Aktif (Vercel Attack Mode):**
Aktifkan lewat Vercel Dashboard -> Project -> **Firewall** -> **Attack Mode** (atau jalankan secara interaktif `npx vercel firewall attack-mode enable --duration 1h`). Pengunjung mencurigakan akan melewati verifikasi otomatis sementara Googlebot / Bingbot terverifikasi tetap lolos agar SEO tidak turun.

### 3. Mengaktifkan Multi-Origin Dual-Cloud Load Balancer (Opsional)
> **Catatan penting dari Vercel:** Jangan menaruh reverse proxy eksternal di depan Vercel secara permanen tanpa konfigurasi Verified Proxy bila tidak dibutuhkan, karena bisa menyamarkan IP asli untuk WAF Vercel. Gunakan arsitektur Dual-Cloud ini jika kamu memang memindahkan DNS `zakariamp.id` ke Cloudflare sebagai lapisan WAF + Load Balancer utama dan memiliki mirror cadangan di Cloudflare Pages.

Panduan deploy lengkap tersedia di [infra/edge-load-balancer/README.md](../infra/edge-load-balancer/README.md).
