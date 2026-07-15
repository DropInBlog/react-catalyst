# @dropinblog/react-catalyst

[BigCommerce Catalyst](https://www.catalyst.dev/) adapter for [@dropinblog/react-core](https://www.npmjs.com/package/@dropinblog/react-core), built on top of [@dropinblog/react-nextjs](https://www.npmjs.com/package/@dropinblog/react-nextjs).

Catalyst is built on Next.js, but its App Router lives at `core/app/[locale]/(default)/` and every request is routed through Catalyst's locale-aware routing layer. This package ships templates that are placed in the correct location and work in a Catalyst storefront right after install, with no manual file moving required.

## Features

- Full server-side rendering (SSR) support
- Templates installed directly into `core/app/[locale]/(default)/blog/`, working out of the box with Catalyst's locale routing
- Blog pages render inside your storefront's existing header/footer layout
- SEO-optimized with the Next.js metadata API
- Missing posts render your storefront's 404 page
- Replaces Catalyst's built-in blog if one exists (the original is safely backed up)
- Easy CLI installation with a configurable mount path

## Installation

From your Catalyst project's `core/` directory:

```bash
pnpm add @dropinblog/react-catalyst @dropinblog/react-nextjs @dropinblog/react-core
```

## Quick Start

### 1. Configure Environment Variables

Add your DropInBlog credentials to `core/.env.local`:

```env
DROPINBLOG_BLOG_ID=your_dropinblog_blog_id
DROPINBLOG_API_TOKEN=your_dropinblog_api_token
```

### 2. Install Templates

Run the CLI from your Catalyst project root (or `core/`; both work):

```bash
npx dropinblog-catalyst install
```

This installs the blog routes into `core/app/[locale]/(default)/blog/`:

- `/blog` - Main blog list
- `/blog/page/[page]` - Paginated blog list
- `/blog/category/[slug]` - Category pages
- `/blog/category/[slug]/page/[page]` - Paginated category pages
- `/blog/author/[slug]` - Author pages
- `/blog/author/[slug]/page/[page]` - Paginated author pages
- `/blog/[slug]` - Single post pages
- `/blog/sitemap.xml` - Sitemap
- `/blog/feed` - RSS feed
- `/blog/feed/category/[slug]` - Category RSS feeds
- `/blog/feed/author/[slug]` - Author RSS feeds

> **Note:** If a `blog/` directory already exists (some Catalyst versions ship a built-in BigCommerce blog), the installer moves it to `_blog-backup/` (the underscore prefix makes it a [private folder](https://nextjs.org/docs/app/getting-started/project-structure#private-folders), so it is excluded from routing). Delete it once you're happy with DropInBlog, or move it back to `blog/` to restore the original.

### 3. Start Your Dev Server

```bash
pnpm run dev
```

Visit `http://localhost:3000/blog` to see your blog rendered inside your storefront layout.

## How It Works

Catalyst's routing layer rewrites every storefront request to a locale-prefixed path (e.g. `/blog/my-post` → `/en/blog/my-post`), so all blog routes, including the RSS feeds and sitemap, live under the `[locale]` segment. The templates handle the `locale` param automatically, and the blog pages render within the `(default)` route group so they inherit your storefront's header, footer, and providers.

## CLI Options

```bash
npx dropinblog-catalyst install [options]

Options:
  -d, --dir <directory>  Catalyst project directory (monorepo root or core/)
                         (default: current working directory)
  -p, --path <route>     Route path to mount the blog at (default: "blog")
```

Use `--path` to mount the blog somewhere other than `/blog`:

```bash
npx dropinblog-catalyst install --path news
```

This installs the templates into `core/app/[locale]/(default)/news/` and rewrites all route references accordingly. Set your blog's URL in DropInBlog to match, e.g. `https://your-store.example.com/news`.

## Configuration Reference

Templates use `createCatalystServerClient()`, which reads its config from environment variables. You can also pass config explicitly:

```ts
import { createCatalystServerClient } from '@dropinblog/react-catalyst';

const client = createCatalystServerClient({
  blogId: '...',        // default: DROPINBLOG_BLOG_ID
  apiToken: '...',      // default: DROPINBLOG_API_TOKEN
  basePath: 'blog',     // mount path used for route building
  cacheTtlMs: 300000,   // rendered-API response cache TTL (default 5 minutes)
});
```

The client is shared per config, so repeated calls (e.g. `generateMetadata` plus the page render) reuse one response cache and deduplicate in-flight requests.

## License

MIT
