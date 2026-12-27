/**
 * Public origin of the current request. The rendered API uses it to build
 * permalinks. It comes from the headers because behind a proxy a route
 * handler's `request.url` holds the server's own address (such as
 * localhost:3000). DROPINBLOG_BLOG_URL overrides it when the public URL
 * differs from the Host header.
 */
export function getRequestOrigin(headers: Pick<Headers, 'get'>): string | undefined {
  const host = headers.get('host');
  if (!host) return undefined;
  const isLocal = host.startsWith('localhost') || host.startsWith('127.0.0.1');
  const proto = headers.get('x-forwarded-proto') ?? (isLocal ? 'http' : 'https');
  return `${proto}://${host}`;
}
