/**
 * Detects a 404 thrown by the core DropInBlog client. The client throws
 * `Error('DropInBlog request failed (404): ...')` for missing posts,
 * categories and authors, so templates can map it to Next's notFound().
 */
export function isApiNotFoundError(error: unknown): boolean {
  return error instanceof Error && /\(404\)/.test(error.message);
}
