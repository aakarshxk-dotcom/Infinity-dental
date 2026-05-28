import { MetadataRoute } from 'next'

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      { userAgent: '*', allow: '/', disallow: ['/admin/', '/api/', '/dashboard/', '/my-courses/'] },
    ],
    sitemap: 'https://infinityindiadental.com/sitemap.xml',
  }
}
