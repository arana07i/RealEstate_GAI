import { getListingIds } from '@/lib/listings';
import { getSiteUrl } from '@/lib/env';

export const runtime = 'edge';

export async function GET() {
  const baseUrl = getSiteUrl();
  const date = new Date().toISOString();

  const staticUrls = [
    { url: '/', changefreq: 'daily', priority: '1.0' },
    { url: '/map', changefreq: 'daily', priority: '0.7' },
    { url: '/mortgage', changefreq: 'monthly', priority: '0.7' },
    { url: '/emi', changefreq: 'monthly', priority: '0.7' },
    { url: '/trends', changefreq: 'weekly', priority: '0.7' },
    { url: '/privacy', changefreq: 'monthly', priority: '0.5' },
    { url: '/terms', changefreq: 'monthly', priority: '0.5' },
    { url: '/onboarding', changefreq: 'monthly', priority: '0.7' },
  ];

  const listingIds = await getListingIds();

  const listingUrls = listingIds.map((id) => ({
    url: `/listings/${id}`,
    changefreq: 'weekly',
    priority: '0.8',
  }));

  const allUrls = [...staticUrls, ...listingUrls];

  const escapeXml = (value: string) => value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&apos;');
  const urlElements = allUrls
    .map(({ url, changefreq, priority }) => 
      `  <url><loc>${escapeXml(`${baseUrl}${url}`)}</loc><lastmod>${date}</lastmod><changefreq>${changefreq}</changefreq><priority>${priority}</priority></url>`)
    .join('\n');

  const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urlElements}
</urlset>`;

  return new Response(sitemap, {
    headers: {
      'Content-Type': 'application/xml',
      'Cache-Control': 'public, max-age=3600',
    },
  });
}
