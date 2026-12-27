import test from 'node:test'
import assert from 'node:assert/strict'
import { build } from 'esbuild'

/** Muat store.js seperti di browser, dengan isi CMS tersimpan di localStorage. */
async function loadStore(saved) {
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
  const localStorage = { getItem: () => JSON.stringify(saved), setItem() {}, removeItem() {} }
  const { createRequire } = await import('node:module')
  new Function('module', 'exports', 'require', 'localStorage', out.outputFiles[0].text)(
    mod,
    mod.exports,
    createRequire(import.meta.url),
    localStorage
  )
  return mod.exports
}

test('store: isi CMS dipakai, bukan diam-diam kembali ke teks bawaan', async () => {
  const store = await loadStore({
    services: [{ title: 'Layanan Uji', desc: 'Deskripsi dari admin', price: 'Rp 1', duration: '1 hari' }],
    pricingPackages: [{ name: 'Paket Uji', price: 'Rp 2', features: ['Fitur dari admin'] }],
    faqs: [{ question: 'Pertanyaan uji?', answer: 'Jawaban dari admin' }],
  })
  const content = store.getContent()
  assert.equal(content.services[0].desc, 'Deskripsi dari admin')
  assert.deepEqual(content.pricingPackages[0].features, ['Fitur dari admin'])
  assert.equal(content.faqs[0].answer, 'Jawaban dari admin')
})

test('store: kartu gabungan lama dipecah jadi bumper dan editing video', async () => {
  const store = await loadStore({
    services: [
      { icon: 'palette', title: 'Desain Grafis & Peta 3D', desc: 'a', price: 'Mulai Rp 35rb', duration: '1 hari' },
      { icon: 'video', title: 'Bumper & Editing Video', desc: 'b', price: 'Mulai Rp 75rb', duration: '1-3 hari' },
      { icon: 'file', title: 'Dokumen, Laporan & PPT', desc: 'c', price: 'Mulai Rp 50rb', duration: '1-3 hari' },
    ],
  })
  assert.deepEqual(
    store.getContent().services.map((s) => [s.title, s.price]),
    [
      ['Desain Grafis & Peta 3D', 'Mulai Rp 35rb'],
      ['Bumper Acara', 'Mulai Rp 50rb'],
      ['Editing Video & Reels', 'Mulai Rp 30rb'],
      ['Dokumen, Laporan & PPT', 'Mulai Rp 50rb'],
    ]
  )
})

test('store: peran lama yang menyebut pemilik atau pendiri tidak tampil, peran lain tetap', async () => {
  const store = await loadStore({
    teamMembers: [
      { id: 1, name: 'Zakaria Mujur Prasetyo', role: 'Owner & Founder · Visual Designer', url: '' },
      { id: 2, name: 'Lia Nur Khasanah', role: 'Co-Founder · Creative Director', url: '' },
      { id: 3, name: 'Anggota lain', role: 'Editor Video', url: '' },
    ],
  })
  assert.deepEqual(
    store.getContent().teamMembers.map((m) => m.role),
    ['Visual Designer', 'Creative Director', 'Editor Video']
  )
})
