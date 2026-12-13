/**
 * ============================================================================
 *  AKV (Arah Karya Visual) - Google Form & Spreadsheet 2-Arah Sync Script
 * ============================================================================
 *  Cara Pakai (Sekali Setup):
 *  1. Buka https://script.google.com -> Proyek Baru -> tempel seluruh isi file ini.
 *  2. Isi WEBHOOK_SECRET di bawah dengan string acak panjang (sama persis dengan
 *     Environment Variable `GOOGLE_WEBHOOK_SECRET` di Vercel).
 *  3. Jalankan fungsi `createFormAndSheet()` 1 kali -> izinkan akses Google ->
 *     salin 3 URL (Spreadsheet, Form Pembeli, Form Edit) dari Execution Log.
 *  4. Klik Deploy -> New deployment -> Web app -> Execute as: Me ->
 *     Who has access: Anyone -> salin URL `/exec` ke Vercel env
 *     `GOOGLE_APPS_SCRIPT_URL` (dan tempel semua link di Kartu Rekapan /admin-akv).
 */

var AKV_WEBHOOK_URL = 'https://akv.zakariamp.id/api/bumper-order'
var WEBHOOK_SECRET = 'GANTI_DENGAN_GOOGLE_WEBHOOK_SECRET_VERCEL'
var SHEET_NAME = 'Rekap Order AKV'

var SHEET_HEADERS = [
  'Timestamp',
  'Sumber',
  'Kode Order',
  'Kategori Layanan',
  'Nama Pemesan / PIC',
  'WhatsApp',
  'Instansi / Brand',
  'Judul Proyek / Acara',
  'Tanggal Acara',
  'Target Deadline',
  'Jenis / Paket',
  'Format / Ukuran',
  'Durasi / Lingkup',
  'Gaya Visual',
  'Palet Warna',
  'Teks / Konten Wajib',
  'Alur / Catatan Brief',
  'Link Referensi',
  'Link Drive Aset',
  'Pertanyaan Buyer',
  'Status Progres',
  'Status Bayar',
  'Link Lacak Order',
]

var SERVICE_OPTIONS = [
  'Bumper Acara & Motion',
  'Editing Video & Reels',
  'Desain Grafis, Poster & Peta 3D',
  'Logo & Identitas Brand',
  'CV ATS, Portofolio & Dokumen',
  'Website & UI/UX Aplikasi',
]

function sanitizeSheetCell_(val) {
  var s = String(val === null || val === undefined ? '' : val).trim()
  if (!s) return ''
  if (/^[=+\-@\t\r]/.test(s)) return "'" + s
  return s
}

function mapServiceLabelToKey_(label) {
  var low = String(label || '').toLowerCase()
  if (low.indexOf('video') !== -1 || low.indexOf('reels') !== -1) return 'video'
  if (low.indexOf('grafis') !== -1 || low.indexOf('poster') !== -1) return 'grafis'
  if (low.indexOf('logo') !== -1 || low.indexOf('brand') !== -1) return 'branding'
  if (low.indexOf('cv') !== -1 || low.indexOf('dokumen') !== -1) return 'dokumen'
  if (low.indexOf('web') !== -1 || low.indexOf('ui/ux') !== -1) return 'website'
  return 'bumper'
}

function ensureSheet_() {
  var props = PropertiesService.getScriptProperties()
  var ssId = props.getProperty('AKV_SPREADSHEET_ID')
  var ss = ssId ? SpreadsheetApp.openById(ssId) : SpreadsheetApp.getActiveSpreadsheet()
  if (!ss) {
    ss = SpreadsheetApp.create('AKV - Rekap Orderan Otomatis')
    props.setProperty('AKV_SPREADSHEET_ID', ss.getId())
  }
  var sheet = ss.getSheetByName(SHEET_NAME)
  if (!sheet) {
    sheet = ss.getSheets()[0]
    sheet.setName(SHEET_NAME)
  }
  if (sheet.getLastRow() === 0) {
    sheet.appendRow(SHEET_HEADERS)
  }
  return { ss: ss, sheet: sheet }
}

/**
 * Jalankan 1 kali untuk membuat Google Spreadsheet + Google Form terhubung + Trigger onFormSubmit.
 */
function createFormAndSheet() {
  var props = PropertiesService.getScriptProperties()
  var ss = SpreadsheetApp.create('AKV - Rekap Orderan Otomatis')
  var sheet = ss.getSheets()[0]
  sheet.setName(SHEET_NAME)
  sheet.getRange(1, 1, 1, SHEET_HEADERS.length).setValues([SHEET_HEADERS])
  sheet.setFrozenRows(1)

  // Styling header bergaya AKV Navy (#0D1B3D)
  var headerRange = sheet.getRange(1, 1, 1, SHEET_HEADERS.length)
  headerRange
    .setBackground('#0D1B3D')
    .setFontColor('#FFFFFF')
    .setFontWeight('bold')
    .setWrap(true)
    .setVerticalAlignment('middle')
  sheet.setRowHeight(1, 34)
  sheet.getRange(2, 1, 500, SHEET_HEADERS.length).setWrap(true).setVerticalAlignment('top')

  // Dropdown Status Progres & Status Bayar
  var stageRule = SpreadsheetApp.newDataValidation()
    .requireValueInList([
      '1/6 - Brief Diterima',
      '2/6 - Konfirmasi DP & Antrean',
      '3/6 - Konsep & Alur',
      '4/6 - Proses Produksi & Finishing',
      '5/6 - Pratinjau & Revisi',
      '6/6 - Selesai & File Master',
    ], true)
    .build()
  sheet.getRange(2, 21, 500, 1).setDataValidation(stageRule)

  var payRule = SpreadsheetApp.newDataValidation()
    .requireValueInList(['Menunggu DP', 'DP Diterima', 'Lunas'], true)
    .build()
  sheet.getRange(2, 22, 500, 1).setDataValidation(payRule)

  // Buat Google Form Pembeli AKV
  var form = FormApp.create('AKV - Form Order Layanan Kreatif')
  form.setDescription(
    'Formulir pemesanan alternatif AKV (Arah Karya Visual). Setelah mengisi, kamu otomatis mendapat Kode Order AKV untuk melacak progres di https://akv.zakariamp.id/lacak-order.'
  )
  form.setConfirmationMessage(
    'Terima kasih! Brief kamu sudah masuk ke sistem AKV. Lanjutkan konfirmasi estimasi & DP 50% lewat WhatsApp resmi AKV (+62 881-0817-72005).'
  )

  form.addListItem().setTitle('Kategori Layanan').setChoiceValues(SERVICE_OPTIONS).setRequired(true)
  form.addTextItem().setTitle('Nama Pemesan / PIC').setRequired(true)
  form.addTextItem().setTitle('Nomor WhatsApp Aktif').setRequired(true)
  form.addTextItem().setTitle('Instansi / Brand / Kampus (Opsional)').setRequired(false)
  form.addTextItem().setTitle('Judul Proyek / Nama Acara').setRequired(true)
  form.addTextItem().setTitle('Tanggal Acara / Peluncuran (Opsional)').setRequired(false)
  form.addTextItem().setTitle('Target Deadline Proyek Jadi').setRequired(true)
  form.addTextItem().setTitle('Jenis / Paket Layanan').setRequired(false)
  form.addTextItem().setTitle('Format / Ukuran / Rasio Output').setRequired(false)
  form.addTextItem().setTitle('Durasi / Lingkup Pengerjaan').setRequired(false)
  form.addTextItem().setTitle('Gaya & Nuansa Visual').setRequired(false)
  form.addTextItem().setTitle('Palet Warna Utama (Opsional)').setRequired(false)
  form.addParagraphTextItem().setTitle('Teks / Konten Wajib Dimuat').setRequired(false)
  form.addParagraphTextItem().setTitle('Alur / Catatan Brief Detail').setRequired(false)
  form.addParagraphTextItem().setTitle('Link Referensi Gaya (Opsional)').setRequired(false)
  form.addTextItem().setTitle('Link Folder Google Drive Aset (Opsional)').setRequired(false)
  form.addParagraphTextItem().setTitle('Pertanyaan Buyer / Catatan Khusus').setRequired(false)

  form.setDestination(FormApp.DestinationType.SPREADSHEET, ss.getId())

  props.setProperty('AKV_SPREADSHEET_ID', ss.getId())
  props.setProperty('AKV_FORM_ID', form.getId())

  // Pasang trigger onFormSubmit (hapus duplikat dulu)
  var triggers = ScriptApp.getProjectTriggers()
  for (var i = 0; i < triggers.length; i++) {
    if (triggers[i].getHandlerFunction() === 'onFormSubmit') {
      ScriptApp.deleteTrigger(triggers[i])
    }
  }
  ScriptApp.newTrigger('onFormSubmit').forForm(form).onFormSubmit().create()

  Logger.log('=== AKV 2-WAY SYNC SETUP SELESAI ===')
  Logger.log('Google Spreadsheet URL : ' + ss.getUrl())
  Logger.log('Google Form Pembeli URL: ' + form.getPublishedUrl())
  Logger.log('Google Form Edit URL   : ' + form.getEditUrl())
  Logger.log('Langkah akhir: Deploy -> New deployment -> Web app (Anyone) -> simpan URL /exec ke Vercel GOOGLE_APPS_SCRIPT_URL.')
}

/**
 * Webhook penerima dari Web AKV (Web -> Google Spreadsheet).
 */
function doPost(e) {
  try {
    var raw = e && e.postData && e.postData.contents ? e.postData.contents : '{}'
    var data = JSON.parse(raw)

    if (!data || data.webhook_secret !== WEBHOOK_SECRET) {
      return ContentService.createTextOutput(
        JSON.stringify({ ok: false, error: 'INVALID_SECRET' })
      ).setMimeType(ContentService.MimeType.JSON)
    }

    var ctx = ensureSheet_()
    if (data.is_test === true) {
      return ContentService.createTextOutput(
        JSON.stringify({
          ok: true,
          mode: 'test',
          sheet_name: ctx.sheet.getName(),
          spreadsheet_url: ctx.ss.getUrl(),
        })
      ).setMimeType(ContentService.MimeType.JSON)
    }

    var row = [
      new Date(),
      'Web AKV',
      sanitizeSheetCell_(data.order_code),
      sanitizeSheetCell_(data.service_label || data.service_type || 'Bumper Acara'),
      sanitizeSheetCell_(data.buyer_name),
      sanitizeSheetCell_(data.buyer_whatsapp),
      sanitizeSheetCell_(data.organization),
      sanitizeSheetCell_(data.event_name),
      sanitizeSheetCell_(data.event_date),
      sanitizeSheetCell_(data.deadline_date),
      sanitizeSheetCell_(data.bumper_type),
      sanitizeSheetCell_(data.screen_ratio),
      sanitizeSheetCell_(data.duration),
      sanitizeSheetCell_(data.visual_style),
      sanitizeSheetCell_(data.color_palette),
      sanitizeSheetCell_(data.must_include_text),
      sanitizeSheetCell_(data.storyboard_flow),
      sanitizeSheetCell_(data.reference_link),
      sanitizeSheetCell_(data.assets_drive_link),
      sanitizeSheetCell_(data.buyer_questions),
      '1/6 - Brief Diterima',
      'Menunggu DP',
      sanitizeSheetCell_(data.tracking_url),
    ]
    ctx.sheet.appendRow(row)

    return ContentService.createTextOutput(
      JSON.stringify({ ok: true, order_code: data.order_code || '', rows: ctx.sheet.getLastRow() })
    ).setMimeType(ContentService.MimeType.JSON)
  } catch (err) {
    return ContentService.createTextOutput(
      JSON.stringify({ ok: false, error: String(err && err.message ? err.message : err) })
    ).setMimeType(ContentService.MimeType.JSON)
  }
}

/**
 * Trigger otomatis saat buyer mengisi Google Form (Google Form -> Web API -> Supabase + /lacak-order + Admin).
 */
function onFormSubmit(e) {
  if (!e || !e.response) return
  var items = e.response.getItemResponses()
  var map = {}
  for (var i = 0; i < items.length; i++) {
    map[items[i].getItem().getTitle()] = String(items[i].getResponse() || '').trim()
  }

  var serviceLabel = map['Kategori Layanan'] || 'Bumper Acara & Motion'
  var payload = {
    service_type: mapServiceLabelToKey_(serviceLabel),
    buyer_name: map['Nama Pemesan / PIC'] || '',
    buyer_whatsapp: map['Nomor WhatsApp Aktif'] || '',
    organization: map['Instansi / Brand / Kampus (Opsional)'] || '',
    event_name: map['Judul Proyek / Nama Acara'] || '',
    event_date: map['Tanggal Acara / Peluncuran (Opsional)'] || '',
    deadline_date: map['Target Deadline Proyek Jadi'] || 'Menyesuaikan WA',
    bumper_type: map['Jenis / Paket Layanan'] || serviceLabel,
    screen_ratio: map['Format / Ukuran / Rasio Output'] || '',
    duration: map['Durasi / Lingkup Pengerjaan'] || '',
    visual_style: map['Gaya & Nuansa Visual'] || '',
    color_palette: map['Palet Warna Utama (Opsional)'] || '',
    must_include_text: map['Teks / Konten Wajib Dimuat'] || '',
    storyboard_flow: map['Alur / Catatan Brief Detail'] || '',
    reference_link: map['Link Referensi Gaya (Opsional)'] || '',
    assets_drive_link: map['Link Folder Google Drive Aset (Opsional)'] || '',
    buyer_questions: map['Pertanyaan Buyer / Catatan Khusus'] || '',
  }

  var res = UrlFetchApp.fetch(AKV_WEBHOOK_URL, {
    method: 'post',
    contentType: 'application/json',
    headers: {
      'X-AKV-Action': 'gform-intake',
      'X-Webhook-Secret': WEBHOOK_SECRET,
    },
    payload: JSON.stringify(payload),
    muteHttpExceptions: true,
  })

  var parsed = {}
  try {
    parsed = JSON.parse(res.getContentText() || '{}')
  } catch (parseErr) {
    Logger.log('AKV webhook non-JSON response: ' + res.getContentText())
  }

  var ctx = ensureSheet_()
  ctx.sheet.appendRow([
    new Date(),
    'Google Form',
    sanitizeSheetCell_(parsed.order_code || 'PENDING'),
    sanitizeSheetCell_(serviceLabel),
    sanitizeSheetCell_(payload.buyer_name),
    sanitizeSheetCell_(payload.buyer_whatsapp),
    sanitizeSheetCell_(payload.organization),
    sanitizeSheetCell_(payload.event_name),
    sanitizeSheetCell_(payload.event_date),
    sanitizeSheetCell_(payload.deadline_date),
    sanitizeSheetCell_(payload.bumper_type),
    sanitizeSheetCell_(payload.screen_ratio),
    sanitizeSheetCell_(payload.duration),
    sanitizeSheetCell_(payload.visual_style),
    sanitizeSheetCell_(payload.color_palette),
    sanitizeSheetCell_(payload.must_include_text),
    sanitizeSheetCell_(payload.storyboard_flow),
    sanitizeSheetCell_(payload.reference_link),
    sanitizeSheetCell_(payload.assets_drive_link),
    sanitizeSheetCell_(payload.buyer_questions),
    '1/6 - Brief Diterima',
    'Menunggu DP',
    sanitizeSheetCell_(parsed.tracking_url || ''),
  ])
}
