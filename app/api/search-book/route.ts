import { NextRequest, NextResponse } from 'next/server'

interface OpenLibraryDoc {
  title: string
  author_name?: string[]
  cover_i?: number
  first_publish_year?: number
  subject?: string[]
  key: string
}

interface GoogleBooksVolume {
  volumeInfo: {
    title: string
    authors?: string[]
    description?: string
    imageLinks?: { thumbnail?: string }
    publishedDate?: string
    categories?: string[]
  }
}

export async function GET(request: NextRequest) {
  const query = request.nextUrl.searchParams.get('q')
  if (!query) {
    return NextResponse.json({ error: 'Query required' }, { status: 400 })
  }

  const [openLibResults, googleResults] = await Promise.allSettled([
    searchOpenLibrary(query),
    searchGoogleBooks(query),
  ])

  const books = [
    ...(openLibResults.status === 'fulfilled' ? openLibResults.value : []),
    ...(googleResults.status === 'fulfilled' ? googleResults.value : []),
  ]

  // Deduplicate by title
  const seen = new Set<string>()
  const unique = books.filter(b => {
    const key = b.title.toLowerCase()
    if (seen.has(key)) return false
    seen.add(key)
    return true
  })

  return NextResponse.json({ books: unique.slice(0, 10) })
}

async function searchOpenLibrary(query: string) {
  const url = `https://openlibrary.org/search.json?q=${encodeURIComponent(query)}&limit=5`
  const res = await fetch(url, { next: { revalidate: 3600 } })
  if (!res.ok) return []

  const data = await res.json()
  return (data.docs as OpenLibraryDoc[]).map(doc => ({
    title: doc.title,
    author: doc.author_name?.[0] || null,
    cover_url: doc.cover_i ? `https://covers.openlibrary.org/b/id/${doc.cover_i}-M.jpg` : null,
    description: null,
    source: 'openlibrary' as const,
    external_id: doc.key,
    year: doc.first_publish_year || null,
  }))
}

async function searchGoogleBooks(query: string) {
  const apiKey = process.env.GOOGLE_BOOKS_API_KEY
  const url = `https://www.googleapis.com/books/v1/volumes?q=${encodeURIComponent(query)}&maxResults=5${apiKey ? `&key=${apiKey}` : ''}`
  const res = await fetch(url, { next: { revalidate: 3600 } })
  if (!res.ok) return []

  const data = await res.json()
  return ((data.items || []) as GoogleBooksVolume[]).map(item => ({
    title: item.volumeInfo.title,
    author: item.volumeInfo.authors?.[0] || null,
    cover_url: item.volumeInfo.imageLinks?.thumbnail?.replace('http:', 'https:') || null,
    description: item.volumeInfo.description || null,
    source: 'google_books' as const,
    external_id: null,
    year: item.volumeInfo.publishedDate?.slice(0, 4) ? parseInt(item.volumeInfo.publishedDate.slice(0, 4)) : null,
  }))
}
