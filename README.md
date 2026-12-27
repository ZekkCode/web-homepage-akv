# AKV - Arah Karya Visual · Landing & Admin Platform

Website resmi **AKV (Arah Karya Visual)** di **[karyavisual.arahin.biz.id](https://karyavisual.arahin.biz.id)** — studio jasa kreatif Indonesia oleh **Zakaria Mujur Prasetyo** (Visual Designer) dan **Lia Nur Khasanah** (Co-Founder · Creative Director).

**Tagline:** Arahkan Konten, Urus Visual. · EST 2023

[Buka website](https://karyavisual.arahin.biz.id) · [Pesan bumper acara](https://karyavisual.arahin.biz.id/order-bumper) · [Lihat portofolio](https://karyavisual.arahin.biz.id/portofolio)

| Layanan | Harga mulai |
|---|---|
| [Desain bumper acara](https://karyavisual.arahin.biz.id/layanan/jasa-desain-bumper-acara) | Rp50.000 |
| [Editing video dan Reels](https://karyavisual.arahin.biz.id/layanan/jasa-editing-video-reels) | Rp30.000 |
| [Desain grafis dan poster](https://karyavisual.arahin.biz.id/layanan/jasa-desain-grafis-poster) | Rp35.000 |
| [Logo dan branding](https://karyavisual.arahin.biz.id/layanan/jasa-logo-branding) | Rp150.000 |
| [Website dan UI/UX](https://karyavisual.arahin.biz.id/layanan/jasa-website-ui-ux) | Rp350.000 |
| [Dokumen, laporan, dan PPT](https://karyavisual.arahin.biz.id/layanan/jasa-cv-ats-dokumen-ppt) | Rp50.000 |

Butuh CV ATS atau surat lamaran? Pakai [Arahin Karier](https://karier.arahin.biz.id).

## English Summary

Arah Karya Visual (AKV) is an Indonesian creative studio, active since 2023, managed by [Zakaria Mujur Prasetyo](https://www.zakariamp.my.id) and Lia Nur Khasanah. This repository contains its official website, live at [karyavisual.arahin.biz.id](https://karyavisual.arahin.biz.id). The platform presents the studio's portfolio, services, and pricing to prospective clients, with a Supabase-powered admin CMS for managing content. It is built with React, Supabase, and Tailwind CSS.

## Fitur Utama

- **Landing Page Siap Jualan:** Hero interaktif (intro cepat ~1.5s, sekali per sesi), sekuens brand scroll-scrub (desktop) & showcase kompak (mobile), 8 Layanan dengan estimasi harga & tombol order WA langsung, 3 Paket Harga Utama, Portofolio dengan filter kategori & Modal Detail, Proses Kerja, FAQ Accordion, form order bumper dengan estimasi harga, serta Floating WhatsApp CTA.
- **Halaman Legal Bilingual (ID/EN):** `/syarat-ketentuan` dan `/privasi`, terintegrasi dengan `?locale=en`.
- **Dashboard Admin (`/admin-akv`):** Login via **Supabase Auth** (dilindungi RLS whitelist email admin). CRUD penuh untuk Kontak, Layanan, Paket Harga, Portofolio, Testimoni, FAQ, dan Tim.
- **Upload Portofolio ke Cloudflare R2 + Kompres WebP Otomatis:** Gambar PNG/JPG/WebP otomatis di-resize (maks 1400px), dikompres target <= 250 KB, dan dikonversi ke WebP di browser sebelum diunggah ke Cloudflare R2 melalui Vercel Function `/api/upload-r2`.
- **SEO & Keamanan Produksi:** Sitemap Index (`sitemap.xml`, `sitemap-main.xml`, `sitemap-images.xml`, `sitemap.xsl`), JSON-LD `@graph` (`WebSite`, `WebPage`, `ProfessionalService`, `Person`, `ItemList`, `FAQPage`, `BreadcrumbList`), OG Banner 1200×630 WebP, `manifest.webmanifest`, serta security headers + CSP di `vercel.json`.

## Teknologi

- [Vite](https://vitejs.dev) + [React 18](https://react.dev) + [React Router](https://reactrouter.com)
- [Tailwind CSS v3](https://tailwindcss.com) (token warna AKV di `tailwind.config.js`)
- [Framer Motion](https://www.framer.com/motion/) + [GSAP ScrollTrigger](https://gsap.com/scrolltrigger/) + [Lenis](https://lenis.darkroom.engineering/)
- [Supabase](https://supabase.com) (Database + Auth + RLS)
- [Cloudflare R2](https://developers.cloudflare.com/r2/) via Vercel Node.js Function (`api/upload-r2.js`)

## Menjalankan Lokal

```bash
npm install
npm run dev                  # http://localhost:5173
npm run build                # build produksi ke dist/
npm run preview              # pratinjau hasil build
npm run generate-seo-assets  # regenerasi og-akv.webp & ikon WebP
```

## Konfigurasi Environment

Salin konfigurasi ke `.env` lokal dan **Vercel Dashboard → Project Settings → Environment Variables**:

```env
# Public (aman di client)
VITE_SITE_URL=https://karyavisual.arahin.biz.id
VITE_ADMIN_ROUTE=/admin-akv
VITE_SUPABASE_URL=https://<project>.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=<publishable-key>

# Server-side only (JANGAN pakai prefix VITE_)
ADMIN_EMAILS=<email-admin>
R2_ACCOUNT_ID=<cloudflare-account-id>
R2_ACCESS_KEY_ID=<r2-api-access-key>
R2_SECRET_ACCESS_KEY=<r2-api-secret-key>
R2_BUCKET_NAME=akv-assets
R2_PUBLIC_URL=https://cdn.akv.zakariamp.id
```

## Setup Database Supabase

Jalankan isi [supabase/setup.sql](supabase/setup.sql) di **Supabase Dashboard → SQL Editor**. Script bersifat idempoten (aman dijalankan ulang) dan membuat 7 tabel, fungsi whitelist `public.is_akv_admin()`, RLS policies, serta seed data awal. Pastikan **Allow new users to sign up** di Supabase Auth dimatikan (OFF) agar hanya akun admin yang terdaftar yang bisa login.

---

## License

All Rights Reserved — see [LICENSE](./LICENSE). This repository is shared for portfolio viewing and evaluation only; copying, modification, distribution, sublicensing, selling, redeployment, use of its design, assets, brand, or content for another business, or any commercial use requires prior written permission from Arah Karya Visual.
