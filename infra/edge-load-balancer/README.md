# AKV Multi-Origin Edge Load Balancer (Cloudflare Workers)

Worker ini bertindak sebagai **Layer-7 Load Balancer + Edge DDoS Shield** di depan dua origin terpisah:
- **Origin Utama (`PRIMARY_ORIGIN`)**: Vercel (`web-homepage-akv.vercel.app`) yang melayani HTML prerender + Vercel Fluid Compute API (`/api/*`).
- **Origin Cadangan (`BACKUP_ORIGIN`)**: Mirror statis AKV di Cloudflare Pages (`dist/` hasil `npm run build`) agar seluruh landing page, portofolio, dan halaman layanan tetap online meski origin utama mengalami lonjakan ekstrem / gangguan.

## Fitur Utama
1. **Blokir Probe Exploit di Edge (`403`)**: `/.env`, `/.git`, `/wp-login.php`, `/wp-admin`, `/xmlrpc.php`, `/phpmyadmin`, path traversal langsung diblokir di Cloudflare Edge tanpa menyentuh origin.
2. **Mode Load Balancing**:
   - `failover` (default): 100% trafik normal ke Vercel, otomatis pindah ke Cloudflare Pages bila terjadi timeout atau HTTP `5xx`.
   - `weighted`: distribusi active-active (mis. 70% Vercel / 30% Cloudflare Pages untuk rute publik `GET`/`HEAD`, sementara `/api/*` tetap diarahkan ke Vercel) dengan otomatis retry ke origin sehat jika salah satu bermasalah.
3. **Edge Cache Shield + Degraded Fallback**: cache GET publik di Cloudflare Edge Cache dan fallback otomatis untuk `/api/public-content` bila semua origin sedang dibanjiri DDoS.
4. **Cron Active Health Check (`*/5 * * * *`)**: memantau `/api/health` di origin utama & `/` di origin cadangan dan mencatat log JSON terstruktur di Workers Logs.

## Cara Deploy (Saat Ingin Mengaktifkan Mode Dual-Cloud)

1. **Siapkan mirror statis di Cloudflare Pages** (hubungkan repo GitHub yang sama, build command `npm run build`, output directory `dist`). Catat URL `*.pages.dev`.
2. **Perbarui `vars`** di [wrangler.jsonc](./wrangler.jsonc):
   - `PRIMARY_ORIGIN`: URL `.vercel.app` proyek AKV (JANGAN pakai `https://akv.zakariamp.id` agar tidak terjadi redirect loop saat custom domain diarahkan ke Worker!).
   - `BACKUP_ORIGIN`: URL `.pages.dev` hasil langkah 1.
3. **Login & deploy Worker** dari folder ini:
   ```bash
   npx wrangler login
   npx wrangler deploy
   ```
4. **Sambungkan domain `akv.zakariamp.id`** (jika DNS `zakariamp.id` sudah memakai nameserver Cloudflare): tambahkan route Worker `akv.zakariamp.id/*` di Cloudflare Dashboard -> Workers & Pages -> `akv-edge-load-balancer` -> Settings -> Domains & Routes.
5. **Aktifkan Rate Limiting binding** (opsional): buka komentar blok `ratelimits` pada `wrangler.jsonc` lalu jalankan `npx wrangler deploy`.
