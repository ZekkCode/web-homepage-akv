import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { build } from 'esbuild'
import { portfolioItems } from '../src/data/site.js'
import { parseProofMedia } from '../src/utils/mediaLinks.js'
import { getPortfolioSlug } from '../src/data/caseStudies.js'
import { featuredPortfolio, featuredVideos, sortByPicks } from '../src/data/featured.js'

/** Isi portofolio yang tampil di situs bila CMS berisi `rows`. */
async function itemsFromCms(rows) {
  const out = await build({
    entryPoints: ['src/data/store.js'],
    bundle: true,
    write: false,
    format: 'cjs',
    platform: 'node',
    define: { 'import.meta.env': '{}' },
    logLevel: 'silent',
  })
  const mod = { exports: {} }
  const localStorage = { getItem: () => JSON.stringify({ portfolioItems: rows }), setItem() {}, removeItem() {} }
  new Function('module', 'exports', 'localStorage', out.outputFiles[0].text)(mod, mod.exports, localStorage)
  return mod.exports.getContent().portfolioItems
}

const oldSeed = () =>
  portfolioItems.slice(0, 33).map(({ mediaType, proofUrl, ...p }) => ({ ...p, media_type: mediaType, proof_url: '' }))

test('bukti video: id berurutan, gambar ada, dan semua tautan bisa diputar di situs', () => {
  portfolioItems.forEach((item, i) => {
    assert.equal(item.id, i + 1)
    assert.ok(fs.existsSync(`public${item.image}`), item.image)
    if (item.proofUrl) {
      assert.ok(parseProofMedia(item.proofUrl)?.videoUrl, item.title)
      assert.ok(fs.existsSync(`public${item.proofUrl}`), item.proofUrl)
    }
  })
  assert.equal(portfolioItems.filter((item) => item.proofUrl).length, 13)
})

test('parseProofMedia: hanya video di /assets/video yang diterima sebagai tautan lokal', () => {
  assert.equal(parseProofMedia('/assets/video/a.mp4')?.videoUrl, '/assets/video/a.mp4')
  assert.equal(parseProofMedia('//evil.test/assets/video/a.mp4'), null)
  assert.equal(parseProofMedia('/assets/video/../../admin.mp4'), null)
})

test('karya pilihan beranda: semua slug ada dan tampil sesuai urutan', () => {
  assert.equal(featuredPortfolio.length, 12)
  assert.equal(featuredVideos.length, 8)
  for (const picks of [featuredPortfolio, featuredVideos]) {
    const top = sortByPicks(portfolioItems, picks).slice(0, picks.length)
    assert.deepEqual(top.map(getPortfolioSlug), picks)
  }
  featuredVideos.forEach((slug) => assert.ok(portfolioItems.find((it) => getPortfolioSlug(it) === slug).proofUrl))
})

test('store: 33 karya lama di CMS yang belum disunting memakai daftar terbaru', async () => {
  const items = await itemsFromCms(oldSeed())
  assert.equal(items.length, portfolioItems.length)
  assert.ok(items[0].proofUrl)
})

test('store: suntingan admin pada karya lama tetap dipakai', async () => {
  const rows = oldSeed()
  rows[4].title = 'Judul dari admin'
  const items = await itemsFromCms(rows)
  assert.equal(items.length, 33)
  assert.equal(items[4].title, 'Judul dari admin')
})
