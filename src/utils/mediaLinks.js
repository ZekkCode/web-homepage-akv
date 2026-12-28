/**
 * Parser tautan bukti karya eksternal & video langsung:
 * - Video langsung (.mp4 / .webm / .mov / .m4v, mis. Cloudflare R2 CDN) -> native HTML5 <video>
 * - Video di situs sendiri (/assets/video/<nama>.mp4) -> native HTML5 <video>
 * - YouTube (watch, youtu.be, shorts, embed) -> lazy youtube-nocookie iframe + open link
 * - Google Drive file (/file/d/<id> atau ?id=<id>) -> lazy Drive preview iframe + open link
 * - Google Drive folder (/drive/folders/<id>) -> open folder link
 * - Website / URL lain -> live preview link
 */

export function parseProofMedia(rawUrl) {
  const url = String(rawUrl || '').trim()
  if (!url) return null

  if (/^\/assets\/video\/[\w-]+\.(mp4|webm)$/i.test(url)) {
    return { provider: 'video-file', label: 'Video Preview', id: null, videoUrl: url, embedUrl: null, openUrl: url }
  }

  let parsed
  try {
    parsed = new URL(url)
  } catch {
    return null
  }

  if (!['http:', 'https:'].includes(parsed.protocol)) return null

  const host = parsed.hostname.replace(/^www\./, '').toLowerCase()
  const lowerPath = parsed.pathname.toLowerCase()

  // Direct MP4 / WebM / MOV video file (mis. Cloudflare R2 CDN)
  if (/\.(mp4|webm|mov|m4v)$/i.test(lowerPath)) {
    return {
      provider: 'video-file',
      label: 'Video Preview',
      id: null,
      videoUrl: url,
      embedUrl: null,
      openUrl: url,
    }
  }

  // YouTube
  if (host === 'youtu.be' || host === 'youtube.com' || host === 'm.youtube.com') {
    let id = ''
    if (host === 'youtu.be') {
      id = parsed.pathname.split('/').filter(Boolean)[0] || ''
    } else if (parsed.pathname.startsWith('/shorts/')) {
      id = parsed.pathname.split('/')[2] || ''
    } else if (parsed.pathname.startsWith('/embed/')) {
      id = parsed.pathname.split('/')[2] || ''
    } else {
      id = parsed.searchParams.get('v') || ''
    }
    id = id.replace(/[^a-zA-Z0-9_-]/g, '')
    if (id) {
      return {
        provider: 'youtube',
        label: 'YouTube',
        id,
        embedUrl: `https://www.youtube-nocookie.com/embed/${id}?rel=0&autoplay=1`,
        openUrl: url,
      }
    }
  }

  // Google Drive
  if (host === 'drive.google.com' || host === 'docs.google.com') {
    const fileMatch = parsed.pathname.match(/\/file\/d\/([a-zA-Z0-9_-]+)/)
    const idParam = parsed.searchParams.get('id')
    const fileId = fileMatch?.[1] || (parsed.pathname === '/open' ? idParam : null)
    if (fileId) {
      return {
        provider: 'gdrive-file',
        label: 'Google Drive',
        id: fileId,
        embedUrl: `https://drive.google.com/file/d/${fileId}/preview`,
        openUrl: url,
      }
    }
    if (parsed.pathname.includes('/folders/')) {
      return {
        provider: 'gdrive-folder',
        label: 'Google Drive',
        id: null,
        embedUrl: null,
        openUrl: url,
      }
    }
    return {
      provider: 'gdrive-doc',
      label: 'Google Drive',
      id: null,
      embedUrl: null,
      openUrl: url,
    }
  }

  return {
    provider: 'web',
    label: 'Live Preview',
    id: null,
    embedUrl: null,
    openUrl: url,
  }
}

export const MEDIA_TYPE_LABELS = {
  id: {
    image: 'Desain / Foto',
    video: 'Video / Bumper',
    document: 'Dokumen / PPT',
    website: 'Website / UI',
  },
  en: {
    image: 'Design / Photo',
    video: 'Video / Bumper',
    document: 'Document / Deck',
    website: 'Website / UI',
  },
}
