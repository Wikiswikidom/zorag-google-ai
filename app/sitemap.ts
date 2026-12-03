import type { MetadataRoute } from 'next'
import { createClient } from '@/lib/supabase/server'
import { absoluteUrl } from '@/lib/seo'

export const revalidate = 3600

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  let products: Array<{ slug: string; updated_at: string | null }> | null = null
  let stories: Array<{ slug: string; published_at: string | null; updated_at: string | null }> | null = null
  let categories: Array<{ slug: string; updated_at: string | null }> | null = null

  try {
    const supabase = await createClient()
    const [pRes, sRes, cRes] = await Promise.all([
      supabase.from('products').select('slug,updated_at').eq('status', 'published').limit(5000),
      supabase.from('journal_articles').select('slug,published_at,updated_at').eq('status', 'published').limit(5000),
      supabase.from('categories').select('slug,updated_at').eq('is_active', true).limit(500),
    ])
    products = pRes.data
    stories = sRes.data
    categories = cRes.data
  } catch {
    // Fallback to static pages when Supabase env vars are not configured.
  }

  const staticPages: MetadataRoute.Sitemap = [
    { url: absoluteUrl('/landing'), changeFrequency: 'weekly', priority: 1 },
    { url: absoluteUrl('/shop'), changeFrequency: 'daily', priority: 0.9 },
    { url: absoluteUrl('/collections'), changeFrequency: 'weekly', priority: 0.8 },
    { url: absoluteUrl('/journal'), changeFrequency: 'weekly', priority: 0.7 },
  ]

  const productPages = (products ?? []).map(product => ({
    url: absoluteUrl(`/products/${product.slug}`),
    lastModified: product.updated_at ? new Date(product.updated_at) : undefined,
    changeFrequency: 'weekly' as const,
    priority: 0.8,
  }))

  const journalPages = (stories ?? []).map(story => {
    const lastModified = story.updated_at || story.published_at
    return {
      url: absoluteUrl(`/journal/${story.slug}`),
      lastModified: lastModified ? new Date(lastModified) : undefined,
      changeFrequency: 'monthly' as const,
      priority: 0.6,
    }
  })

  // Categories currently resolve through the /collections browser rather than
  // dedicated /categories/[slug] routes, so they are not emitted as fake URLs.
  void categories

  return [...staticPages, ...productPages, ...journalPages]
}
