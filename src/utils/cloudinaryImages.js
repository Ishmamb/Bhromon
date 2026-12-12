// The manifest is keyed by the original local photo URL. Keep those URLs in
// SQLite so existing records, context labels and photo credits still work.
export function cloudinaryDeliveryUrl(entry, width) {
  if (!entry?.url || !Number.isFinite(entry.width) || entry.width < 1) return null;
  try {
    const url = new URL(entry.url);
    if (url.protocol !== 'https:' || url.hostname !== 'res.cloudinary.com' ||
        !/^\/[^/]+\/image\/upload\/v\d+\//.test(url.pathname)) return null;
    const target = Math.max(1, Math.min(Math.round(width), entry.width));
    url.pathname = url.pathname.replace('/image/upload/', `/image/upload/f_auto,q_auto:good,c_limit,w_${target}/`);
    return url.href;
  } catch {
    return null;
  }
}

export function getCloudinaryImage(source, manifest, { compact = false, hero = false } = {}) {
  if (typeof source !== 'string') return null;
  const localPath = source.split(/[?#]/, 1)[0];
  if (!Object.hasOwn(manifest, localPath)) return null;
  const entry = manifest[localPath];
  const maxWidth = hero ? 1920 : compact ? 256 : 1280;
  const src = cloudinaryDeliveryUrl(entry, maxWidth);
  if (!src) return null;
  const widths = compact ? [128, 256] : hero ? [640, 960, 1280, 1920] : [320, 640, 960, 1280];
  const actual = [...new Set(widths.map(width => Math.min(width, entry.width)))];
  return {
    src,
    srcSet: actual.map(width => `${cloudinaryDeliveryUrl(entry, width)} ${width}w`).join(', '),
    sizes: compact ? '64px' : hero ? '100vw' : '(max-width: 639px) 100vw, (max-width: 1023px) 60vw, 50vw',
  };
}
