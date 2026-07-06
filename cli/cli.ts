#!/usr/bin/env node
import { Command } from 'commander';
import { installTemplates } from './installer.js';

const program = new Command();

program
  .name('dropinblog-catalyst')
  .description('CLI to install DropInBlog templates for BigCommerce Catalyst')
  .version('1.0.0');

program
  .command('install')
  .description('Install DropInBlog templates into your Catalyst storefront')
  .option('-d, --dir <directory>', 'Catalyst project directory (monorepo root or core/)', process.cwd())
  .option('-p, --path <route>', 'Route path to mount the blog at', 'blog')
  .action(async (options) => {
    try {
      await installTemplates(options.dir, options.path);
    } catch (error) {
      console.error('Installation failed:', error instanceof Error ? error.message : error);
      process.exit(1);
    }
  });

program.parse();
