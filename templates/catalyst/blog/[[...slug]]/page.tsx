import {
  createCatalystServerClient,
  extractStylesAndScripts,
  getMetadata,
  isApiNotFoundError,
} from '@dropinblog/react-catalyst';
import { notFound } from 'next/navigation';
import { headers } from 'next/headers';
import Script from 'next/script';

interface PageParams {
  params: Promise<{
    locale: string;
    slug?: string[];
  }>;
  searchParams: Promise<{
    preview?: string | string[];
  }>;
}

// The rendered API uses the request origin to build pretty /blog/{slug}
// permalinks during SSR. DROPINBLOG_BLOG_URL overrides it when the public
// URL differs from the request host (e.g. behind a proxy).
async function getRequestOrigin() {
  const h = await headers();
  const host = h.get('host');
  if (!host) return undefined;
  const isLocal = host.startsWith('localhost') || host.startsWith('127.0.0.1');
  const proto = h.get('x-forwarded-proto') ?? (isLocal ? 'http' : 'https');
  return `${proto}://${host}`;
}

async function fetchData(slug?: string[], preview?: string) {
  // Shared client: react-core's TTL cache + in-flight dedupe collapse the
  // double fetch between generateMetadata and the page render.
  const client = createCatalystServerClient({ requestOrigin: await getRequestOrigin() });
  const [first, second, third, fourth] = slug ?? [];

  try {
    if (!slug || slug.length === 0) {
      // /blog - main list
      return await client.fetchMainList(1);
    }

    if (slug.length === 2 && first === 'page' && second) {
      // /blog/page/{page} - main list pagination
      const page = parseInt(second, 10);
      if (isNaN(page)) notFound();
      return await client.fetchMainList(page);
    }

    if (slug.length === 2 && first === 'category' && second) {
      // /blog/category/{slug} - category list
      return await client.fetchCategory(second, 1);
    }

    if (slug.length === 4 && first === 'category' && second && third === 'page' && fourth) {
      // /blog/category/{slug}/page/{page} - category pagination
      const page = parseInt(fourth, 10);
      if (isNaN(page)) notFound();
      return await client.fetchCategory(second, page);
    }

    if (slug.length === 2 && first === 'author' && second) {
      // /blog/author/{slug} - author list
      return await client.fetchAuthor(second, 1);
    }

    if (slug.length === 4 && first === 'author' && second && third === 'page' && fourth) {
      // /blog/author/{slug}/page/{page} - author pagination
      const page = parseInt(fourth, 10);
      if (isNaN(page)) notFound();
      return await client.fetchAuthor(second, page);
    }

    if (slug.length === 1 && first) {
      // /blog/{postSlug} - single post
      // ?preview carries the token from the admin's Preview Post link for a draft or scheduled post
      return await client.fetchPost(first, { preview });
    }
  } catch (error) {
    // Missing post/category/author renders the storefront's 404 page
    // instead of crashing with a raw API error.
    if (isApiNotFoundError(error)) notFound();
    throw error;
  }

  notFound();
}

async function getPreview(searchParams: PageParams['searchParams']) {
  const { preview } = await searchParams;
  return typeof preview === 'string' ? preview : undefined;
}

export async function generateMetadata({ params, searchParams }: PageParams) {
  const { slug } = await params;
  const data = await fetchData(slug, await getPreview(searchParams));
  return getMetadata({ data, blogBaseUrl: '/blog' });
}

export default async function BlogPage({ params, searchParams }: PageParams) {
  const { slug } = await params;
  const data = await fetchData(slug, await getPreview(searchParams));
  const { styles, scripts } = extractStylesAndScripts({ data, blogBaseUrl: '/blog' });

  const proxyjsScript = scripts.find((s) => s.src?.includes('proxyjs'));

  return (
    <>
      <style dangerouslySetInnerHTML={{ __html: styles }} suppressHydrationWarning />
      <div dangerouslySetInnerHTML={{ __html: data.body_html || '' }} suppressHydrationWarning />
      {proxyjsScript && (
        <Script
          src={proxyjsScript.src}
          strategy="afterInteractive"
        />
      )}
      {scripts.filter((s) => s.content).map((script, index) => (
        <Script
          key={`inline-${index}`}
          id={`inline-script-${index}`}
          strategy="afterInteractive"
          type={script.type}
          dangerouslySetInnerHTML={{ __html: script.content || '' }}
        />
      ))}
    </>
  );
}
