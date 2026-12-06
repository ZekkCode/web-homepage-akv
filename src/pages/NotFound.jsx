import { Link } from 'react-router-dom'
import Icon from '../components/ui/Icon.jsx'
import { useLocale, t } from '../data/i18n.js'
import { usePageSeo } from '../utils/seo.js'

export default function NotFound() {
  const locale = useLocale()
  usePageSeo({
    title: t(locale, 'notFound.pageTitle'),
    robots: 'noindex, nofollow',
    locale,
  })

  return (
    <main className="flex min-h-[100svh] w-full items-center justify-center bg-akv-pale px-5 py-16">
      <div className="container-akv flex flex-col items-center text-center">
        <img
          src="/assets/pegi-point.webp"
          alt={t(locale, 'notFound.pegiAlt')}
          width="512"
          height="930"
          draggable="false"
          className="mx-auto mb-6 w-28 select-none sm:w-36"
        />
        <h1 className="text-3xl font-extrabold tracking-tight text-akv-navy sm:text-5xl">
          {t(locale, 'notFound.title1')}
          {t(locale, 'notFound.title2')}
        </h1>
        <p className="mx-auto mt-4 max-w-[46ch] text-base leading-relaxed text-akv-navy/80">
          {t(locale, 'notFound.desc')}
        </p>
        <Link to="/" className="btn-primary mt-8">
          <span>{t(locale, 'notFound.btn')}</span>
          <Icon name="arrowRight" size={16} />
        </Link>
      </div>
    </main>
  )
}
