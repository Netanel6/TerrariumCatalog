/** Public download URL for an object in the default Storage bucket. Public read is allowed by the rules. */
export function publicImageUrl(bucket: string, storagePath: string): string {
  return `https://firebasestorage.googleapis.com/v0/b/${bucket}/o/${encodeURIComponent(storagePath)}?alt=media`;
}
