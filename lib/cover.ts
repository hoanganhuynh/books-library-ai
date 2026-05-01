import JSZip from 'jszip'
import type { SupabaseClient } from '@supabase/supabase-js'

// Extract cover image buffer from EPUB (pure ZIP parsing, no native deps)
export async function extractEPUBCover(buffer: Buffer): Promise<{ data: Buffer; mimeType: string } | null> {
  try {
    const zip = await JSZip.loadAsync(buffer)

    const containerXml = zip.file('META-INF/container.xml')
    if (!containerXml) return null

    const containerContent = await containerXml.async('text')
    const opfMatch = containerContent.match(/full-path="([^"]+\.opf)"/)
    if (!opfMatch) return null

    const opfPath = opfMatch[1]
    const opfFile = zip.file(opfPath)
    if (!opfFile) return null

    const opfContent = await opfFile.async('text')
    const opfDir = opfPath.includes('/') ? opfPath.substring(0, opfPath.lastIndexOf('/') + 1) : ''

    let coverHref: string | null = null
    let mimeType = 'image/jpeg'

    // Method 1: <meta name="cover" content="item-id">
    const coverMetaMatch = opfContent.match(/<meta[^>]+name="cover"[^>]+content="([^"]+)"/)
      || opfContent.match(/<meta[^>]+content="([^"]+)"[^>]+name="cover"/)
    if (coverMetaMatch) {
      const coverId = coverMetaMatch[1]
      const itemMatch = opfContent.match(new RegExp(`<item[^>]+id="${coverId}"[^>]+href="([^"]+)"[^>]+media-type="(image/[^"]+)"`))
        || opfContent.match(new RegExp(`<item[^>]+id="${coverId}"[^>]+media-type="(image/[^"]+)"[^>]+href="([^"]+)"`))
      if (itemMatch) {
        coverHref = itemMatch[1]
        // figure out which group is href vs mime
        if (coverHref && coverHref.startsWith('image/')) {
          // groups swapped
          mimeType = itemMatch[1]
          coverHref = itemMatch[2]
        }
      }
    }

    // Method 2: item with id/properties containing "cover" and image mime type
    if (!coverHref) {
      const patterns = [
        /<item[^>]+id="[^"]*cover[^"]*"[^>]+href="([^"]+)"[^>]+media-type="(image\/[^"]+)"/i,
        /<item[^>]+properties="[^"]*cover-image[^"]*"[^>]+href="([^"]+)"[^>]+media-type="(image\/[^"]+)"/i,
        /<item[^>]+href="([^"]+)"[^>]+media-type="(image\/[^"]+)"[^>]+properties="[^"]*cover-image[^"]*"/i,
      ]
      for (const pattern of patterns) {
        const m = opfContent.match(pattern)
        if (m) { coverHref = m[1]; mimeType = m[2]; break }
      }
    }

    if (!coverHref) return null

    // Resolve relative to OPF directory
    const candidates = [
      opfDir + coverHref,
      coverHref,
      `OEBPS/${coverHref}`,
      `OPS/${coverHref}`,
      `content/${coverHref}`,
    ]
    for (const candidate of candidates) {
      const file = zip.file(candidate)
      if (file) {
        const data = Buffer.from(await file.async('arraybuffer'))
        if (data.length > 500) return { data, mimeType }
      }
    }

    return null
  } catch {
    return null
  }
}

// Search Google Books API then Open Library for a cover URL
export async function searchBookCoverUrl(title: string, author?: string): Promise<string | null> {
  // Google Books
  try {
    const q = [
      `intitle:${encodeURIComponent(title)}`,
      author ? `inauthor:${encodeURIComponent(author)}` : '',
    ].filter(Boolean).join('+')

    const res = await fetch(
      `https://www.googleapis.com/books/v1/volumes?q=${q}&maxResults=5&fields=items(volumeInfo(imageLinks))`,
      { signal: AbortSignal.timeout(8000) }
    )

    if (res.ok) {
      const data = await res.json()
      for (const item of data.items || []) {
        const links = item.volumeInfo?.imageLinks
        const url = links?.extraLarge || links?.large || links?.medium || links?.thumbnail
        if (url) {
          return url.replace('http://', 'https://').replace('&edge=curl', '').replace('zoom=1', 'zoom=3')
        }
      }
    }
  } catch { /* fall through */ }

  // Open Library fallback
  try {
    const q = encodeURIComponent(`${title}${author ? ' ' + author : ''}`)
    const res = await fetch(
      `https://openlibrary.org/search.json?q=${q}&fields=cover_i&limit=5`,
      { signal: AbortSignal.timeout(8000) }
    )

    if (res.ok) {
      const data = await res.json()
      for (const doc of data.docs || []) {
        if (doc.cover_i) {
          return `https://covers.openlibrary.org/b/id/${doc.cover_i}-L.jpg`
        }
      }
    }
  } catch { /* fall through */ }

  return null
}

// Verify a remote URL actually returns an image, then return it directly.
// We do NOT re-upload to Supabase to avoid storage RLS issues on public reads.
export async function fetchAndStoreCover(
  coverUrl: string,
  _bookId: string,
  _userId: string,
  _supabase: SupabaseClient
): Promise<string | null> {
  try {
    const res = await fetch(coverUrl, {
      method: 'HEAD',
      signal: AbortSignal.timeout(8000),
    })
    if (!res.ok) return null
    const ct = res.headers.get('content-type') || ''
    if (!ct.startsWith('image/')) return null
    return coverUrl // use the external URL directly
  } catch {
    // HEAD not supported by some CDNs — try GET with small range
    try {
      const res = await fetch(coverUrl, {
        headers: { Range: 'bytes=0-1023' },
        signal: AbortSignal.timeout(8000),
      })
      if (!res.ok) return null
      return coverUrl
    } catch {
      return null
    }
  }
}

// Upload raw image buffer to Supabase Storage and return public URL
// Throws an error with the real Supabase message so callers can surface it.
export async function uploadCoverBuffer(
  buffer: Buffer,
  mimeType: string,
  bookId: string,
  userId: string,
  supabase: SupabaseClient
): Promise<string> {
  const ext = mimeType.includes('png') ? 'png' : mimeType.includes('gif') ? 'gif' : mimeType.includes('webp') ? 'webp' : 'jpg'
  // userId MUST be the first path segment so Supabase RLS (auth.uid() = foldername[1]) allows it
  const path = `${userId}/covers/${bookId}.${ext}`

  const { error } = await supabase.storage
    .from('books')
    .upload(path, buffer, { contentType: mimeType, upsert: true })

  if (error) {
    throw new Error(`Supabase Storage: ${error.message} (path: ${path})`)
  }

  const { data: { publicUrl } } = supabase.storage.from('books').getPublicUrl(path)
  return publicUrl
}
