import * as fs from 'fs-extra';
import * as path from 'path';
import chalk from 'chalk';

const DEFAULT_GROUP = path.join('app', '[locale]', '(default)');

async function firstExisting(candidates: string[]): Promise<string | null> {
  for (const candidate of candidates) {
    if (await fs.pathExists(candidate)) {
      return candidate;
    }
  }
  return null;
}

/**
 * Normalizes a user-supplied mount path into a clean route segment.
 *   '/news/'      -> 'news'
 *   'company/news'-> 'company/news'
 *   ''            -> 'blog'
 */
function normalizeRoutePath(input: string): string {
  const trimmed = (input ?? '').trim().replace(/^\/+/, '').replace(/\/+$/, '');
  const segments = trimmed.split('/').filter(Boolean);
  return segments.length ? segments.join('/') : 'blog';
}

/**
 * Catalyst is a pnpm monorepo where the Next.js app lives in core/, but
 * support being run from inside core/ (or a flattened setup) as well.
 */
async function findDefaultGroupDir(targetDir: string): Promise<string> {
  const candidates = [
    path.join(targetDir, 'core', DEFAULT_GROUP),
    path.join(targetDir, DEFAULT_GROUP),
  ];

  const found = await firstExisting(candidates);
  if (found) {
    return found;
  }

  throw new Error(
    `Could not find the Catalyst app directory (${DEFAULT_GROUP}).\n` +
      `Searched in:\n${candidates.map((c) => `  - ${c}`).join('\n')}\n` +
      'Run this command from your Catalyst project root (or core/), or pass --dir <directory>.',
  );
}

/**
 * Moves an existing directory at the target route out of the way, into an
 * underscore-prefixed folder. Next.js treats underscore-prefixed folders as
 * private, so the backup is excluded from routing but easy to restore.
 */
async function backupExistingDir(parentDir: string, existingDir: string, name: string): Promise<string> {
  let backupName = `_${name}-backup`;
  let backupDir = path.join(parentDir, backupName);
  let counter = 2;

  while (await fs.pathExists(backupDir)) {
    backupName = `_${name}-backup-${counter}`;
    backupDir = path.join(parentDir, backupName);
    counter += 1;
  }

  await fs.move(existingDir, backupDir);

  return backupName;
}

/**
 * Rewrites the default `/blog` mount path in every copied template file to the
 * chosen path. The templates only ever reference the mount path as the literal
 * `/blog` (basePath, blogBaseUrl and comments), and the package imports use
 * `@dropinblog/...` (which contains `nblog/`, never `/blog`), so a literal
 * replace is safe and complete.
 */
async function rewriteRoutePath(dir: string, routePath: string): Promise<void> {
  const replacement = `/${routePath}`;
  const entries = await fs.readdir(dir, { withFileTypes: true });
  for (const entry of entries) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      await rewriteRoutePath(fullPath, routePath);
      continue;
    }
    const contents = await fs.readFile(fullPath, 'utf8');
    if (contents.includes('/blog')) {
      await fs.writeFile(fullPath, contents.split('/blog').join(replacement));
    }
  }
}

export async function installTemplates(targetDir: string, routePathInput = 'blog'): Promise<void> {
  const routePath = normalizeRoutePath(routePathInput);
  console.log(chalk.blue(`Installing DropInBlog templates for BigCommerce Catalyst at /${routePath}...`));

  const packageRoot = path.join(__dirname, '..');
  const templatesDir = await firstExisting([
    path.join(packageRoot, 'templates', 'catalyst', 'blog'),
    path.join(packageRoot, 'dist', 'templates', 'catalyst', 'blog'),
  ]);

  if (!templatesDir) {
    throw new Error('Templates directory not found. Did the package build successfully?');
  }

  const defaultGroupDir = await findDefaultGroupDir(path.resolve(targetDir));
  const targetBlogDir = path.join(defaultGroupDir, routePath);

  if (await fs.pathExists(targetBlogDir)) {
    const backupName = await backupExistingDir(
      path.dirname(targetBlogDir),
      targetBlogDir,
      path.basename(targetBlogDir),
    );
    console.log(chalk.yellow(`Found an existing directory at ${targetBlogDir}`));
    if (routePath === 'blog') {
      console.log(chalk.yellow('(Some Catalyst versions ship a built-in BigCommerce blog — DropInBlog replaces it.)'));
    }
    console.log(chalk.yellow(`It was moved to ${path.join(path.dirname(targetBlogDir), backupName)} and is excluded from routing.`));
    console.log(chalk.yellow('Delete the backup once you are happy with DropInBlog, or move it back to restore the original.'));
  }

  await fs.ensureDir(targetBlogDir);
  await fs.copy(templatesDir, targetBlogDir, { overwrite: true });

  if (routePath !== 'blog') {
    await rewriteRoutePath(targetBlogDir, routePath);
  }

  // The Next.js app root is three levels up from app/[locale]/(default) —
  // core/ in the monorepo layout, the project root in the flattened layout.
  const appRoot = path.dirname(path.dirname(path.dirname(defaultGroupDir)));

  console.log(chalk.green('✓ Templates installed successfully!'));
  console.log(chalk.cyan(`\nInstalled into: ${targetBlogDir}`));
  console.log(chalk.cyan('\nNext steps:'));
  console.log(`1. Install dependencies (from ${appRoot}):`);
  console.log('   pnpm add @dropinblog/react-catalyst @dropinblog/react-nextjs @dropinblog/react-core');
  console.log(`2. Add your DropInBlog credentials to ${path.join(appRoot, '.env.local')}:`);
  console.log('   DROPINBLOG_BLOG_ID=your-blog-id');
  console.log('   DROPINBLOG_API_KEY=your-api-key');
  console.log('3. Start your Catalyst development server');
  console.log(`4. Visit http://localhost:3000/${routePath} to see your blog`);
}
