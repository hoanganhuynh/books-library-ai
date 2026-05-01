import JSZip from 'jszip'
import type { ParsedBook, ParsedChapter } from '@/types'

export async function parseEPUB(buffer: Buffer): Promise<ParsedBook> {
  const zip = await JSZip.loadAsync(buffer)

  const opfFile = await findOPF(zip)
  if (!opfFile) {
    return { title: 'Unknown', chapters: [{ number: 1, title: 'Content', content: '' }] }
  }

  const opfContent = await opfFile.async('text')
  const title = extractMetaValue(opfContent, 'dc:title') || 'Untitled'

  const spineItems = extractSpineItems(opfContent)
  const chapters: ParsedChapter[] = []

  for (let i = 0; i < spineItems.length; i++) {
    const itemId = spineItems[i]
    const href = extractItemHref(opfContent, itemId)
    if (!href) continue

    const file = findFileInZip(zip, href)
    if (!file) continue

    const html = await file.async('text')
    const text = stripHtml(html).trim()

    if (text.length > 50) {
      chapters.push({
        number: i + 1,
        title: extractChapterTitle(html) || `Chương ${i + 1}`,
        content: text,
      })
    }
  }

  return { title, chapters: chapters.length > 0 ? chapters : [{ number: 1, title: 'Content', content: '' }] }
}

async function findOPF(zip: JSZip) {
  const containerXml = zip.file('META-INF/container.xml')
  if (!containerXml) return null

  const content = await containerXml.async('text')
  const match = content.match(/full-path="([^"]+\.opf)"/)
  if (!match) return null

  return zip.file(match[1])
}

function extractMetaValue(opf: string, tag: string): string | null {
  const match = opf.match(new RegExp(`<${tag}[^>]*>([^<]+)<\\/${tag}>`))
  return match?.[1]?.trim() || null
}

function extractSpineItems(opf: string): string[] {
  const spineMatch = opf.match(/<spine[^>]*>([\s\S]*?)<\/spine>/)
  if (!spineMatch) return []

  return Array.from(spineMatch[1].matchAll(/idref="([^"]+)"/g)).map(m => m[1])
}

function extractItemHref(opf: string, id: string): string | null {
  const match = opf.match(new RegExp(`<item[^>]+id="${id}"[^>]+href="([^"]+)"`))
  return match?.[1] || null
}

function findFileInZip(zip: JSZip, href: string) {
  const candidates = [href, `OEBPS/${href}`, `OPS/${href}`, `content/${href}`]
  for (const path of candidates) {
    const file = zip.file(path)
    if (file) return file
  }
  return null
}

function stripHtml(html: string): string {
  return html
    .replace(/<style[^>]*>[\s\S]*?<\/style>/gi, '')
    .replace(/<script[^>]*>[\s\S]*?<\/script>/gi, '')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/\s+/g, ' ')
    .trim()
}

function extractChapterTitle(html: string): string | null {
  const match = html.match(/<h[1-3][^>]*>([^<]+)<\/h[1-3]>/)
  return match ? stripHtml(match[1]).trim() : null
}
