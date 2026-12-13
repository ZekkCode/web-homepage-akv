import { useEffect } from 'react'

const DEFAULT_ROBOTS = 'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1'

function upsertMeta(attrName, attrValue, content) {
  if (!content) return
  let el = document.head.querySelector(`meta[${attrName}="${attrValue}"]`)
  if (!el) {
    el = document.createElement('meta')
    el.setAttribute(attrName, attrValue)
    document.head.appendChild(el)
  }
  el.setAttribute('content', content)
}

function upsertLink(rel, href, extraAttrs = {}) {
  if (!href) return
  const selector = Object.entries(extraAttrs)
    .map(([k, v]) => `[${k}="${v}"]`)
    .join('')
  let el = document.head.querySelector(`link[rel="${rel}"]${selector}`)
  if (!el) {
    el = document.createElement('link')
    el.setAttribute('rel', rel)
    Object.entries(extraAttrs).forEach(([k, v]) => el.setAttribute(k, v))
    document.head.appendChild(el)
  }
  el.setAttribute('href', href)
}

function removeLinks(selector) {
  document.head.querySelectorAll(selector).forEach((el) => el.remove())
}

function upsertJsonLd(id, data) {
  let el = document.head.querySelector(`script#${id}`)
  if (!data) {
    if (el) el.remove()
    return
  }
  if (!el) {
    el = document.createElement('script')
    el.id = id
    el.type = 'application/ld+json'
    document.head.appendChild(el)
  }
  el.textContent = JSON.stringify(data).replace(/</g, '\\u003c')
}

/**
 * Sinkronisasi title, meta description, robots, canonical, hreflang,
 * Open Graph, dan JSON-LD per halaman dan per bahasa (id / en).
 */
export function usePageSeo({
  title,
  description,
  robots = DEFAULT_ROBOTS,
  canonical,
  alternates,
  locale = 'id',
  jsonLd = null,
}) {
  const altId = alternates?.id || ''
  const altEn = alternates?.en || ''
  const altDefault = alternates?.xDefault || altId
  const jsonLdStr = jsonLd ? JSON.stringify(jsonLd) : ''

  useEffect(() => {
    const isNoIndex = /\bnoindex\b/i.test(robots || '')

    if (title) {
      document.title = title
      upsertMeta('property', 'og:title', title)
      upsertMeta('name', 'twitter:title', title)
    }

    if (description) {
      upsertMeta('name', 'description', description)
      upsertMeta('property', 'og:description', description)
      upsertMeta('name', 'twitter:description', description)
    }

    if (robots) {
      upsertMeta('name', 'robots', robots)
      upsertMeta('name', 'googlebot', robots)
    }

    if (isNoIndex) {
      removeLinks('link[rel="canonical"]')
      removeLinks('link[rel="alternate"][hreflang]')
    } else {
      if (canonical) {
        upsertLink('canonical', canonical)
        upsertMeta('property', 'og:url', canonical)
        upsertMeta('name', 'twitter:url', canonical)
      }
      if (altId && altEn) {
        upsertLink('alternate', altId, { hreflang: 'id-ID' })
        upsertLink('alternate', altEn, { hreflang: 'en-US' })
        upsertLink('alternate', altDefault || altId, { hreflang: 'x-default' })
      }
    }

    document.documentElement.lang = locale === 'en' ? 'en' : 'id'
    upsertMeta('property', 'og:locale', locale === 'en' ? 'en_US' : 'id_ID')
    upsertMeta('property', 'og:locale:alternate', locale === 'en' ? 'id_ID' : 'en_US')

    upsertJsonLd('route-structured-data', jsonLdStr ? JSON.parse(jsonLdStr) : null)
  }, [title, description, robots, canonical, altId, altEn, altDefault, locale, jsonLdStr])
}
