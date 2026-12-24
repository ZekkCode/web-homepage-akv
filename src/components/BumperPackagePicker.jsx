import Icon from './ui/Icon.jsx'
import {
  BUMPER_ADDONS,
  BUMPER_PACKAGES,
  BUMPER_TERMS_EN,
  BUMPER_TERMS_ID,
  bumperPaymentText,
  formatPackagePrice,
} from '../data/bumperPackages.js'

/** Pilihan paket dan biaya tambahan bumper. Radio dan checkbox asli agar ramah keyboard. */
export function BumperPackagePicker({ form, onChange, isEn, error, firstInputRef }) {
  return (
    <section className="rounded-2xl bg-white p-6 sm:p-8">
      <h2 className="text-lg font-extrabold text-akv-navy sm:text-xl">
        {isEn ? 'Choose a bumper package' : 'Pilih paket bumper'}
      </h2>
      <p className="mt-1 text-sm text-akv-navy/70">
        {isEn
          ? 'The final price depends on concept, duration, and difficulty.'
          : 'Harga final menyesuaikan konsep, durasi, dan tingkat kesulitan.'}
      </p>

      <fieldset className="mt-5" aria-describedby={error ? 'bumper-package-error' : undefined}>
        <legend className="sr-only">{isEn ? 'Bumper package' : 'Paket bumper'}</legend>
        <div className="grid gap-3 md:grid-cols-3">
          {BUMPER_PACKAGES.map((pkg, idx) => {
            const selected = form.bumper_package === pkg.key
            return (
              <label
                key={pkg.key}
                data-testid={`bumper-package-${pkg.key}`}
                className={`flex cursor-pointer flex-col rounded-2xl border-2 p-4 transition-colors duration-150 focus-within:ring-2 focus-within:ring-akv-blue focus-within:ring-offset-2 ${
                  selected
                    ? 'border-akv-blue bg-akv-pale'
                    : 'border-akv-navy/10 bg-white hover:border-akv-blue/45'
                }`}
              >
                <span className="flex items-center justify-between gap-2">
                  <span className="text-base font-extrabold text-akv-navy">{pkg.name}</span>
                  <input
                    ref={idx === 0 ? firstInputRef : undefined}
                    type="radio"
                    name="bumper_package"
                    value={pkg.key}
                    checked={selected}
                    onChange={() => onChange('bumper_package', pkg.key)}
                    className="h-5 w-5 shrink-0 accent-akv-blue"
                  />
                </span>
                <span className="mt-1 text-sm font-extrabold tabular-nums text-akv-blue">
                  {formatPackagePrice(pkg, isEn)}
                </span>
                <span className="mt-0.5 text-xs font-bold text-akv-navy/70">{bumperPaymentText(pkg.key, isEn)}</span>
                <ul className="mt-3 flex-1 space-y-1.5">
                  {(isEn ? pkg.pointsEn : pkg.pointsId).map((point) => (
                    <li key={point} className="flex items-start gap-1.5 text-xs leading-relaxed text-akv-navy/80">
                      <Icon name="check" size={13} className="mt-[3px] shrink-0 text-akv-blue" />
                      <span>{point}</span>
                    </li>
                  ))}
                </ul>
                <span className="mt-3 border-t border-akv-navy/10 pt-3 text-xs leading-relaxed text-akv-navy/70">
                  {isEn ? 'For: ' : 'Cocok untuk: '}
                  {isEn ? pkg.fitEn : pkg.fitId}
                </span>
              </label>
            )
          })}
        </div>
        {error && (
          <p id="bumper-package-error" role="alert" className="mt-2 text-xs font-bold text-akv-blue">
            {isEn ? 'Choose one package first.' : 'Pilih salah satu paket dulu.'}
          </p>
        )}
      </fieldset>

      <fieldset className="mt-6">
        <legend className="mb-2 text-sm font-extrabold text-akv-navy">
          {isEn ? 'Add-ons (optional)' : 'Tambahan (opsional)'}
        </legend>
        <div className="grid gap-3 sm:grid-cols-2">
          {BUMPER_ADDONS.map((addon) => (
            <label
              key={addon.key}
              data-testid={addon.key}
              className={`flex cursor-pointer items-start gap-3 rounded-2xl border-2 p-4 transition-colors duration-150 focus-within:ring-2 focus-within:ring-akv-blue focus-within:ring-offset-2 ${
                form[addon.key] ? 'border-akv-blue bg-akv-pale' : 'border-akv-navy/10 bg-white hover:border-akv-blue/45'
              }`}
            >
              <input
                type="checkbox"
                checked={Boolean(form[addon.key])}
                onChange={(e) => onChange(addon.key, e.target.checked)}
                className="mt-0.5 h-5 w-5 shrink-0 accent-akv-blue"
              />
              <span className="min-w-0">
                <span className="block text-sm font-extrabold text-akv-navy">
                  {isEn ? addon.labelEn : addon.labelId}{' '}
                  <span className="whitespace-nowrap tabular-nums text-akv-blue">
                    +Rp{addon.price.toLocaleString(isEn ? 'en-US' : 'id-ID')}
                  </span>
                </span>
                <span className="mt-0.5 block text-xs leading-relaxed text-akv-navy/70">
                  {isEn ? addon.descEn : addon.descId}
                </span>
              </span>
            </label>
          ))}
        </div>
      </fieldset>
    </section>
  )
}

/** Ketentuan pemesanan dan persetujuan wajib. */
export function BumperTerms({ checked, onChange, isEn, error, inputRef }) {
  return (
    <section className="rounded-2xl bg-white p-6 sm:p-8">
      <h2 className="text-lg font-extrabold text-akv-navy sm:text-xl">
        {isEn ? 'Order terms' : 'Ketentuan pemesanan'}
      </h2>
      <dl className="mt-4 grid gap-x-8 gap-y-4 sm:grid-cols-2">
        {(isEn ? BUMPER_TERMS_EN : BUMPER_TERMS_ID).map(([title, desc]) => (
          <div key={title}>
            <dt className="text-sm font-extrabold text-akv-navy">{title}</dt>
            <dd className="mt-0.5 text-xs leading-relaxed text-akv-navy/75">{desc}</dd>
          </div>
        ))}
      </dl>
      <label className="mt-6 flex min-h-[44px] cursor-pointer items-center gap-3 border-t border-akv-navy/10 pt-5">
        <input
          ref={inputRef}
          type="checkbox"
          data-testid="agree-terms"
          checked={checked}
          onChange={(e) => onChange(e.target.checked)}
          aria-describedby={error ? 'bumper-terms-error' : undefined}
          className="h-5 w-5 shrink-0 accent-akv-blue"
        />
        <span className="text-sm font-bold text-akv-navy">
          {isEn ? 'I have read and agree to these terms' : 'Saya sudah membaca dan setuju dengan ketentuan ini'}
        </span>
      </label>
      {error && (
        <p id="bumper-terms-error" role="alert" className="mt-1.5 text-xs font-bold text-akv-blue">
          {isEn ? 'Tick this box to continue.' : 'Centang kotak ini untuk melanjutkan.'}
        </p>
      )}
    </section>
  )
}
