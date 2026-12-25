import test from 'node:test'
import assert from 'node:assert/strict'
import { services } from '../src/data/site.js'
import { getPackageOrderPath, getServiceOrderPath, withLocale } from '../src/data/servicePages.js'

test('tombol tiap kartu layanan membuka form yang sesuai', () => {
  const paths = Object.fromEntries(services.map((s) => [s.title, getServiceOrderPath(s)]))
  assert.match(paths['Bumper Acara'], /order-bumper|service=bumper/)
  assert.equal(paths['Editing Video & Reels'], '/order?service=video')
  assert.equal(paths['Dokumen, Laporan & PPT'], '/order?service=dokumen')
  assert.equal(paths['Website & UI/UX Sistem'], '/order?service=website')
  assert.equal(paths['Branding dan Logo'], '/order?service=branding')
  assert.equal(paths['Desain Grafis & Peta 3D'], '/order?service=grafis')
})

test('tautan form membawa nama paket dan bahasa', () => {
  assert.equal(getPackageOrderPath({ name: 'Paket Starter' }), '/order?service=grafis&minat=Paket%20Starter')
  assert.equal(withLocale('/order?service=video', 'en'), '/order?service=video&locale=en')
  assert.equal(withLocale('/order', 'en'), '/order?locale=en')
  assert.equal(withLocale('/order', 'id'), '/order')
})
