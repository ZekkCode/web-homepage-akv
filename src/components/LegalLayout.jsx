import { useEffect } from 'react'
import { Link } from 'react-router-dom'
import Icon from '../components/ui/Icon.jsx'
import { useContent, waLink } from '../data/store.js'
import { useLocale, setLocale } from '../data/i18n.js'

export default function LegalLayout({ active, title, subtitle, updatedAt, sections }) {
  const { contact } = useContent()
  const locale = useLocale()
  const isEn = locale === 'en'

  useEffect(() => {
    window.scrollTo(0, 0)
  }, [active])

  return (
    <div className="min-h-[100svh] bg-akv-pale text-akv-navy">
      <header className="sticky top-0 z-40 bg-white">
        <div className="container-akv flex h-16 items-center justify-between gap-4">
          <Link to="/" className="flex shrink-0 items-center" aria-label="AKV Beranda">
            <img
              src="/assets/logo-akv-sm.webp"
              alt="Logo AKV, Arah Karya Visual"
              className="h-8 w-auto select-none md:h-9"
              width="120"
              height="71"
              decoding="async"
              draggable="false"
            />
          </Link>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setLocale(isEn ? 'id' : 'en')}
              aria-label={isEn ? 'ID: Ganti ke Bahasa Indonesia' : 'EN: Switch to English'}
              className="inline-flex h-10 min-w-[40px] items-center justify-center rounded-full bg-akv-light/80 px-3 text-sm font-bold text-akv-navy transition-colors duration-150 hover:bg-akv-blue hover:text-white"
            >
              {isEn ? 'ID' : 'EN'}
            </button>
            <Link
              to="/"
              className="inline-flex min-h-[42px] items-center rounded-full bg-akv-pale px-4 py-2 text-sm font-bold text-akv-navy transition-colors duration-150 hover:bg-akv-light hover:text-akv-blue"
            >
              {isEn ? 'Back to Home' : 'Ke Beranda'}
            </Link>
          </div>
        </div>
      </header>

      <main className="container-akv max-w-4xl py-12 sm:py-16">
        <nav
          aria-label={isEn ? 'Legal documents' : 'Dokumen legal'}
          className="mb-8 flex flex-wrap gap-2"
        >
          <Link
            to="/syarat-ketentuan"
            className={`min-h-[42px] rounded-full px-5 py-2.5 text-sm font-bold transition-colors duration-150 ${
              active === 'terms'
                ? 'bg-akv-navy text-white'
                : 'bg-white text-akv-navy hover:bg-akv-light hover:text-akv-blue'
            }`}
          >
            {isEn ? 'Terms of Order' : 'Syarat & Ketentuan Order'}
          </Link>
          <Link
            to="/privasi"
            className={`min-h-[42px] rounded-full px-5 py-2.5 text-sm font-bold transition-colors duration-150 ${
              active === 'privacy'
                ? 'bg-akv-navy text-white'
                : 'bg-white text-akv-navy hover:bg-akv-light hover:text-akv-blue'
            }`}
          >
            {isEn ? 'Privacy Policy' : 'Kebijakan Privasi'}
          </Link>
        </nav>

        <article className="rounded-2xl bg-white p-6 sm:p-10 md:p-12">
          <h1 className="text-3xl font-extrabold leading-tight tracking-tight text-akv-navy sm:text-4xl">
            {title}
          </h1>
          <p className="mt-4 max-w-[60ch] text-base leading-relaxed text-akv-navy/80">
            {subtitle}
          </p>
          <p className="mt-3 text-sm font-semibold text-akv-navy/65">
            {isEn ? 'Last updated:' : 'Terakhir diperbarui:'} {updatedAt}
          </p>

          <div className="mt-10 space-y-8">
            {sections.map((sec, idx) => (
              <section key={sec.heading} aria-labelledby={`legal-sec-${idx}`}>
                <h2
                  id={`legal-sec-${idx}`}
                  className="text-lg font-extrabold text-akv-navy sm:text-xl"
                >
                  {idx + 1}. {sec.heading}
                </h2>
                {sec.paragraphs?.map((p, i) => (
                  <p
                    key={i}
                    className="mt-2.5 max-w-[64ch] text-[15px] leading-relaxed text-akv-navy/80 sm:text-base"
                  >
                    {p}
                  </p>
                ))}
                {sec.bullets && (
                  <ul className="mt-3 space-y-2 text-[15px] leading-relaxed text-akv-navy/80 sm:text-base">
                    {sec.bullets.map((b, i) => (
                      <li key={i} className="flex items-start gap-3">
                        <span
                          aria-hidden="true"
                          className="mt-2.5 h-1.5 w-1.5 shrink-0 rounded-full bg-akv-blue"
                        />
                        <span className="max-w-[62ch]">{b}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </section>
            ))}
          </div>

          <div className="mt-12 flex flex-col gap-4 rounded-2xl bg-akv-pale p-6 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-base font-extrabold text-akv-navy">
                {isEn ? 'Need clarification before ordering?' : 'Ada yang ingin ditanyakan sebelum pesan?'}
              </p>
              <p className="mt-1 text-sm text-akv-navy/75">
                {isEn
                  ? `Contact AKV via WhatsApp or email ${contact.email}.`
                  : `Hubungi AKV lewat WhatsApp atau email ke ${contact.email}.`}
              </p>
            </div>
            <a
              href={waLink(
                isEn
                  ? 'Hi AKV! I have a question regarding your terms and order process.'
                  : 'Halo AKV! Saya ingin bertanya mengenai syarat dan alur pemesanan.'
              )}
              target="_blank"
              rel="noopener noreferrer"
              className="btn-primary shrink-0"
            >
              <Icon name="whatsapp" size={16} />
              {isEn ? 'Chat on WhatsApp' : 'Tanya via WhatsApp'}
            </a>
          </div>
        </article>
      </main>
    </div>
  )
}
