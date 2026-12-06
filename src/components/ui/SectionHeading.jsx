import Reveal from './Reveal.jsx'

/**
 * Heading section bersih tanpa eyebrow pill dekoratif.
 * Kiri-rata secara default agar seluruh halaman berbagi garis tepi yang disiplin.
 */
export default function SectionHeading({ title, desc, align = 'left', dark = false, className = '' }) {
  const alignCls = align === 'center' ? 'text-center mx-auto' : 'text-left'
  const titleColor = dark ? 'text-white' : 'text-akv-navy'
  const descColor = dark ? 'text-white/80' : 'text-akv-navy/80'

  return (
    <div className={`max-w-[42rem] ${alignCls} ${className}`}>
      <Reveal>
        <h2 className={`text-[1.75rem] font-extrabold leading-[1.12] tracking-[-0.025em] sm:text-4xl ${titleColor}`}>
          {title}
        </h2>
      </Reveal>
      {desc && (
        <Reveal delay={0.06}>
          <p className={`mt-4 max-w-[50ch] text-base leading-relaxed ${align === 'center' ? 'mx-auto' : ''} ${descColor}`}>
            {desc}
          </p>
        </Reveal>
      )}
    </div>
  )
}
