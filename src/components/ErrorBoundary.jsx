import { Component } from 'react'
import Icon from './ui/Icon.jsx'
import { getLocale, t } from '../data/i18n.js'

export default class ErrorBoundary extends Component {
  state = { error: null }

  static getDerivedStateFromError(error) {
    return { error }
  }

  componentDidCatch(error, info) {
    console.error('[ErrorBoundary]', error, info.componentStack)
  }

  render() {
    if (!this.state.error) return this.props.children

    const locale = getLocale()

    return (
      <main className="flex min-h-[100svh] items-center justify-center bg-akv-pale px-5 py-16">
        <div className="max-w-md text-center">
          <h1 className="text-3xl font-extrabold tracking-tight text-akv-navy sm:text-4xl">
            {t(locale, 'error.title1')}
            {t(locale, 'error.title2')}
          </h1>
          <p className="mx-auto mt-4 text-base leading-relaxed text-akv-navy/80">
            {t(locale, 'error.desc')}
          </p>
          <div className="mt-7 flex flex-wrap justify-center gap-3">
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="btn-primary"
            >
              <span>{t(locale, 'error.reload')}</span>
              <Icon name="arrowRight" size={16} />
            </button>
            <a href="/" className="btn-secondary">
              {t(locale, 'error.home')}
            </a>
          </div>
        </div>
      </main>
    )
  }
}
