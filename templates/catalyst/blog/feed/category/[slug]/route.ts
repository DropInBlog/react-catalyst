import {
  createCatalystServerClient,
  getRequestOrigin,
  isApiNotFoundError,
} from '@dropinblog/react-catalyst';

export async function GET(
  request: Request,
  { params }: { params: Promise<{ locale: string; slug: string }> },
) {
  const { slug } = await params;
  const client = createCatalystServerClient({
    basePath: '/blog',
    requestOrigin: getRequestOrigin(request.headers),
  });

  try {
    const data = await client.fetchCategoryFeed(slug);
    const feedXml = (data as any).feed || data.body_html;

    return new Response(feedXml, {
      status: 200,
      headers: {
        'Content-Type': data.content_type ?? 'application/rss+xml',
        'Cache-Control': 'public, max-age=3600',
      },
    });
  } catch (error) {
    if (isApiNotFoundError(error)) {
      return new Response('Not found', { status: 404 });
    }
    throw error;
  }
}
