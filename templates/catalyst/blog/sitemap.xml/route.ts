import { createCatalystServerClient } from '@dropinblog/react-catalyst';

export async function GET() {
  const client = createCatalystServerClient();
  const data = await client.fetchSitemap();
  const sitemapXml = (data as any).sitemap || data.body_html;

  if (!sitemapXml) {
    return new Response('Sitemap not available', { status: 404 });
  }

  return new Response(sitemapXml, {
    status: 200,
    headers: {
      'Content-Type': data.content_type ?? 'application/xml',
      'Cache-Control': 'public, max-age=3600',
    },
  });
}
