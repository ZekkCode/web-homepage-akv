import Reveal from './ui/Reveal.jsx'
import SectionHeading from './ui/SectionHeading.jsx'
import { useContent } from '../data/store.js'
import { useLocale, t } from '../data/i18n.js'

export default function About() {
  const { teamMembers } = useContent()
  const locale = useLocale()
  const benefits = t(locale, 'why.benefits')

  return (
    <section
      id="tentang"
      className="bg-white py-20 sm:py-28 lg:py-32"
      aria-labelledby="tentang-heading"
    >
      <div className="container-akv">
        <div className="grid items-center gap-12 lg:grid-cols-12 lg:gap-16">
          {/* Pegi Studio Visual Anchor (single clean editorial frame) */}
          <Reveal className="lg:col-span-5">
            <div className="flex flex-col items-center justify-end overflow-hidden rounded-2xl bg-akv-light px-8 pt-10">
              <img
                src="/assets/pegi-present-sm.webp"
                srcSet="/assets/pegi-present-sm.webp 480w, /assets/pegi-present.webp 900w"
                sizes="(max-width: 1024px) 320px, 420px"
                alt={t(locale, 'about.pegiAlt')}
                loading="lazy"
                width="480"
                height="901"
                draggable="false"
                className="w-[min(70%,320px)] select-none object-contain"
              />
            </div>
          </Reveal>

          {/* Studio Story, Standards, and Founders */}
          <div className="lg:col-span-7">
            <SectionHeading
              title={<span id="tentang-heading">{t(locale, 'about.title')}</span>}
            />

            <Reveal delay={0.06}>
              <p className="mt-5 max-w-[50ch] text-base leading-relaxed text-akv-navy/85">
                {t(locale, 'about.p1Prefix')}
                <strong className="font-extrabold text-akv-navy">{t(locale, 'about.p1Brand')}</strong>
                {t(locale, 'about.p1Suffix')}
              </p>
            </Reveal>

            <Reveal delay={0.1}>
              <p className="mt-4 max-w-[50ch] text-base leading-relaxed text-akv-navy/80">
                {t(locale, 'about.p2')}
              </p>
            </Reveal>

            {/* Unboxed Typographic Studio Standards */}
            {Array.isArray(benefits) && benefits.length > 0 && (
              <Reveal delay={0.14}>
                <dl className="mt-8 grid gap-x-8 gap-y-6 sm:grid-cols-2">
                  {benefits.map((b) => (
                    <div key={b.title}>
                      <dt className="text-base font-extrabold text-akv-navy">{b.title}</dt>
                      <dd className="mt-1 max-w-[40ch] text-base leading-relaxed text-akv-navy/75">
                        {b.desc}
                      </dd>
                    </div>
                  ))}
                </dl>
              </Reveal>
            )}

            {/* Founders */}
            <Reveal delay={0.18}>
              <div className="mt-9">
                <p className="text-sm font-bold text-akv-navy/65">
                  {locale === 'id' ? 'Pendiri & Tim Kreatif (Est. 2023)' : 'Founders & Creative Team (Est. 2023)'}
                </p>
                <ul className="mt-3 flex flex-wrap gap-x-8 gap-y-4">
                  {teamMembers.map((member) => {
                    const Tag = member.url ? 'a' : 'span'
                    const linkProps = member.url
                      ? { href: member.url, target: '_blank', rel: 'noopener noreferrer', itemProp: 'url' }
                      : {}
                    return (
                      <li
                        key={member.name}
                        itemScope
                        itemType="https://schema.org/Person"
                      >
                        <Tag
                          {...linkProps}
                          className={`block leading-snug ${member.url ? 'transition-colors duration-150 hover:text-akv-blue' : ''}`}
                        >
                          <span itemProp="name" className="block text-base font-extrabold text-akv-navy">
                            {member.name}
                          </span>
                          <span itemProp="jobTitle" className="block text-sm font-medium text-akv-navy/65">
                            {member.role}
                          </span>
                        </Tag>
                      </li>
                    )
                  })}
                </ul>
              </div>
            </Reveal>
          </div>
        </div>
      </div>
    </section>
  )
}
