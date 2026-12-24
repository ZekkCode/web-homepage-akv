import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'

import {
  BUMPER_PACKAGES,
  describeBumperOrder,
  estimateBumperPrice,
  getBumperPackage,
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
