import { createNextServerClient } from '@dropinblog/react-nextjs';
import type { CatalystDropInBlogConfig, CatalystServerClient } from './types';

const DEFAULT_PACKAGE_SOURCE =
  typeof __DIB_PACKAGE_VERSION__ !== 'undefined'
    ? `catalyst@${__DIB_PACKAGE_VERSION__}`
    : 'catalyst';

function readServerEnv(key: string): string | undefined {
  if (typeof process !== 'undefined' && process?.env) {
    return process.env[key];
  }
  return undefined;
}

/**
 * Shared client instances keyed by resolved config. Sharing one underlying
 * DropInBlogClient means react-core's TTL cache and in-flight request dedupe
 * apply across generateMetadata and the page render (and across requests),
 * instead of each call site getting a fresh, empty cache.
 */
const clientCache = new Map<string, CatalystServerClient>();

export function createCatalystServerClient(
  config: CatalystDropInBlogConfig = {},
): CatalystServerClient {
  const packageSource = config.packageSource ?? DEFAULT_PACKAGE_SOURCE;

  const cacheKey = JSON.stringify([
    config.blogId ?? readServerEnv('DROPINBLOG_BLOG_ID'),
    config.basePath,
    config.apiBaseUrl,
    config.blogUrl,
    config.requestOrigin,
    config.cacheTtlMs,
    config.defaultFields,
    packageSource,
    // Custom fetch implementations can't be hashed; all configs that share
    // the remaining shape share one client. Templates never pass one.
    config.fetchImpl ? 'custom-fetch' : 'default-fetch',
  ]);

  const existing = clientCache.get(cacheKey);
  if (existing) {
    return existing;
  }

  const client = createNextServerClient({ ...config, packageSource });
  clientCache.set(cacheKey, client);
  return client;
}
