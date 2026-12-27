import { createCatalystServerClient, getRequestOrigin } from '@dropinblog/react-catalyst';

export async function GET(request: Request) {
  // Created inside the handler so `next build` doesn't require env vars at
  // module-evaluation time; the shared client makes this free.
  const client = createCatalystServerClient({
    basePath: '/blog',
    requestOrigin: getRequestOrigin(request.headers),
  });
  const data = await client.fetchFeed();
  const feedXml = (data as any).feed || data.body_html;

  return new Response(feedXml, {
    status: 200,
    headers: {
      'Content-Type': data.content_type ?? 'application/rss+xml',
      'Cache-Control': 'public, max-age=3600',
    },
  });
}
