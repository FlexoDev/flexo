/**
 * Client-safe utility for image handling.
 * The proxy helper was removed; we avoid rewriting Cloudinary URLs.
 */

/**
 * Get the original Cloudinary URL from a proxied URL (if ever used).
 * If input is already an external URL, it is returned unchanged.
 */
export function getOriginalCloudinaryUrl(url: string): string {
  if (!url) return url
  // If it was a proxied path (e.g. /api/image/...), reconstruct original —
  // otherwise return as-is.
  if (url.startsWith('/api/image/')) {
    const path = url.replace('/api/image/', '')
    return `https://res.cloudinary.com/${process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME}/${path}`
  }
  return url
}
