/** @type {import('next').NextConfig} */
const nextConfig = {
  images: {
    remotePatterns: [
      { protocol: 'https', hostname: 'covers.openlibrary.org' },
      { protocol: 'https', hostname: 'books.google.com' },
      { protocol: 'https', hostname: '*.googleusercontent.com' },
      { protocol: 'https', hostname: '*.supabase.co' },
      { protocol: 'https', hostname: 'img.youtube.com' },       // YouTube thumbnails
      { protocol: 'https', hostname: 'i.ytimg.com' },           // YouTube thumbnails (alt CDN)
      { protocol: 'https', hostname: 'lh3.googleusercontent.com' }, // Google Books covers
    ],
  },
  experimental: {
    serverComponentsExternalPackages: ['pdf-parse'],
  },
  webpack: (config, { isServer }) => {
    if (!isServer) {
      config.resolve.fallback = {
        ...config.resolve.fallback,
        fs: false,
        path: false,
        stream: false,
        canvas: false,
      }
    }
    return config
  },
}

export default nextConfig
