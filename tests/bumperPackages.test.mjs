import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'

import {
  BUMPER_PACKAGES,
  bumperPaymentText,
  describeBumperOrder,
  estimateBumperPrice,
  getBumperPackage,
  isBasicBumperOrder,
} from '../src/data/bumperPackages.js'

test('bumper packages: price ranges match the published price list', () => {
  assert.deepEqual(
    BUMPER_PACKAGES.map((p) => [p.key, p.min, p.max, p.openEnded]),
    [
      ['basic', 50000, 100000, false],
      ['medium', 100000, 200000, false],
      ['premium', 200000, 350000, true],
    ]
  )
  assert.equal(getBumperPackage('unknown'), null)
})

test('bumper estimate: add-ons raise both ends of the range', () => {
  assert.equal(estimateBumperPrice({}), '')
  assert.equal(estimateBumperPrice({ bumper_package: 'basic' }), 'Rp50.000 - Rp100.000')
  assert.equal(
    estimateBumperPrice({ bumper_package: 'medium', addon_express: true, addon_voice_over: true }),
    'Rp200.000 - Rp300.000'
  )
  assert.equal(
    estimateBumperPrice({ bumper_package: 'premium', addon_express: true }),
    'Rp250.000 - Rp400.000+'
  )
})

test('bumper order description keeps type, package, and add-ons within the API limit', () => {
  assert.equal(
    describeBumperOrder({ bumper_type: 'Opening Bumper Acara', bumper_package: 'medium', addon_express: true }),
    'Opening Bumper Acara · Paket Medium + Express'
  )
  const services = fs.readFileSync(new URL('../src/data/orderServices.js', import.meta.url), 'utf8')
  const bumperBlock = services.slice(services.indexOf("key: 'bumper'"), services.indexOf("key: 'video'"))
  const types = bumperBlock.match(/subTypes(?:Id|En): \[[^\]]*\]/g).flatMap((b) => b.match(/'[^']+'/g))
  assert.ok(types.length > 0)
  for (const quoted of types) {
    const text = describeBumperOrder({
      bumper_type: quoted.slice(1, -1),
      bumper_package: 'premium',
      addon_express: true,
      addon_voice_over: true,
    })
    assert.ok(text.endsWith('+ Express + Voice Over'), `Add-ons cut off for ${quoted}`)
  }
})

test('bumper payment rule: Basic is paid in full, Medium and Premium use a 50% deposit', () => {
  assert.equal(bumperPaymentText('basic'), 'Lunas di awal')
  assert.equal(bumperPaymentText('medium'), 'DP 50% di awal')
  assert.equal(bumperPaymentText('premium'), 'DP 50% di awal')
  const describe = (bumper_package) =>
    describeBumperOrder({ bumper_type: 'Opening Bumper Acara', bumper_package, addon_express: true })
  assert.equal(isBasicBumperOrder({ bumper_type: describe('basic') }), true)
  assert.equal(isBasicBumperOrder({ bumper_type: describe('medium') }), false)
  assert.equal(isBasicBumperOrder(null), false)
})

test('unverified claims stay out of public copy', () => {
  const read = (rel) => fs.readFileSync(new URL(`../${rel}`, import.meta.url), 'utf8')
  for (const rel of ['src/components/About.jsx', 'src/pages/PortfolioPage.jsx', 'scripts/sitemapGenerator.js']) {
    assert.doesNotMatch(read(rel), /1\.000\+/, `Unverified project count in ${rel}`)
  }
})

test('legacy CMS copy is refreshed, custom admin copy is kept', async () => {
  const { refreshLegacyCopy } = await import('../src/data/legacyCopy.js')
  const { faqs } = await import('../src/data/site.js')
  const old = 'Tata letak proposal CSR, jurnal IMRAD, slide presentasi riset, serta CV ATS & kreatif.'
  assert.doesNotMatch(refreshLegacyCopy(old), /CV/)
  assert.equal(refreshLegacyCopy('Teks buatan admin'), 'Teks buatan admin')
  assert.equal(refreshLegacyCopy(undefined), undefined)
  assert.match(faqs[1].answer, /bumper Basic, pembayaran lunas/)
})
