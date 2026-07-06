export { createCatalystServerClient } from './server-client';
export { isApiNotFoundError } from './errors';
export type { CatalystDropInBlogConfig, CatalystServerClient } from './types';

// Re-exported Next.js helpers so templates import everything from one package.
export {
  getMetadata,
  getHeadElementDescriptors,
  extractStylesAndScripts,
  HeadElements,
} from '@dropinblog/react-nextjs';
export type {
  NextServerClient,
  NextMetadataProps,
  NextDropInBlogConfig,
  HeadElementDescriptor,
} from '@dropinblog/react-nextjs';
