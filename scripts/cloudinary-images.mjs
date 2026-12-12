import 'dotenv/config';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { cloudinaryDeliveryUrl } from '../src/utils/cloudinaryImages.js';

const manifestFile = path.resolve('src/cloudinary-images.json');
const command = process.argv[2];
const args = new Set(process.argv.slice(3));
const manifest = JSON.parse(fs.readFileSync(manifestFile, 'utf8'));
const digest = (value) => createHash('sha256').update(value).digest('hex');
const photos = execFileSync('git', ['ls-files', '-z', '--', 'public/images', 'src/assets/images'], { encoding: 'utf8' })
  .split('\0').filter(file => /\.(jpe?g|png|webp|avif|gif)$/i.test(file) && fs.existsSync(file))
  .map(file => {
    const data = fs.readFileSync(file);
    return { file, url: '/' + file, sha256: digest(data), bytes: data.length };
  });
const groups = new Map();
for (const photo of photos) {
  if (!groups.has(photo.sha256)) groups.set(photo.sha256, []);
  groups.get(photo.sha256).push(photo);
}
const valid = photo => manifest[photo.url]?.sha256 === photo.sha256 &&
  cloudinaryDeliveryUrl(manifest[photo.url], 320);
function writeManifest() {
  // Write a resumable, public metadata-only file. No API keys or secrets.
  const sorted = Object.fromEntries(Object.entries(manifest).sort(([a], [b]) => a.localeCompare(b)));
  fs.writeFileSync(manifestFile + '.tmp', JSON.stringify(sorted, null, 2) + '\n');
  fs.renameSync(manifestFile + '.tmp', manifestFile);
}
function credentials() {
  try {
    const url = new URL(process.env.CLOUDINARY_URL || '');
    if (url.protocol !== 'cloudinary:' || !url.hostname || !url.username || !url.password) throw Error();
    return { cloud: url.hostname, key: decodeURIComponent(url.username), secret: decodeURIComponent(url.password) };
  } catch {
    throw Error('Set CLOUDINARY_URL in your local .env file using the value from Cloudinary. Never commit it.');
  }
}
async function upload(photo, auth) {
  const params = { overwrite: 'false', public_id: 'banglavoyage/' + photo.sha256, timestamp: String(Math.floor(Date.now() / 1000)) };
  const signature = createHash('sha1').update(Object.keys(params).sort().map(key => `${key}=${params[key]}`).join('&') + auth.secret).digest('hex');
  const data = fs.readFileSync(photo.file);
  const form = new FormData();
  for (const [key, value] of Object.entries(params)) form.append(key, value);
  form.append('api_key', auth.key);
  form.append('signature', signature);
  form.append('file', new Blob([data]), path.basename(photo.file));
  const response = await fetch(`https://api.cloudinary.com/v1_1/${encodeURIComponent(auth.cloud)}/image/upload`, {
    method: 'POST', body: form, signal: AbortSignal.timeout(120000),
  });
  const result = await response.json();
  if (!response.ok) throw Error(`Cloudinary upload failed (HTTP ${response.status}): ${result.error?.message || 'check your account and quota'}`);
  const entry = { url: result.secure_url, width: result.width, height: result.height, sha256: photo.sha256 };
  if (!cloudinaryDeliveryUrl(entry, 320)) throw Error('Cloudinary returned an invalid delivery URL or width.');
  return entry;
}
async function parallel(items, action, workers = 4) {
  let next = 0;
  const errors = [];
  await Promise.all(Array.from({ length: Math.min(workers, items.length) }, async () => {
    while (next < items.length) {
      const item = items[next++];
      try { await action(item); } catch (error) { errors.push(error); }
    }
  }));
  if (errors.length) throw Error(`${errors.length} operation(s) failed. ${errors[0].message} Run again to resume.`);
}
async function verifyDelivery(entry) {
  // Verify the public original before pruning, not just a thumbnail.
  for (const url of [entry.url, cloudinaryDeliveryUrl(entry, 320)]) {
    const response = await fetch(url, { method: 'HEAD', signal: AbortSignal.timeout(30000) });
    if (!response.ok || !response.headers.get('content-type')?.startsWith('image/')) {
      throw Error('Cloudinary image could not be verified: ' + url);
    }
  }
}

console.log(`${photos.length} local photos · ${(photos.reduce((n, photo) => n + photo.bytes, 0) / 1048576).toFixed(2)} MiB · ${groups.size} unique image contents`);
if (command === 'upload') {
  if (args.has('--dry-run')) {
    console.log(`${photos.filter(photo => !valid(photo)).length} photos need a manifest entry. No upload performed.`);
  } else {
    const auth = credentials();
    const prefix = `https://res.cloudinary.com/${auth.cloud}/`;
    const existing = new Map(Object.values(manifest).filter(entry =>
      entry?.url?.startsWith(prefix) && cloudinaryDeliveryUrl(entry, 320)
    ).map(entry => [entry.sha256, entry]));
    let done = 0;
    await parallel([...groups.values()], async group => {
      const first = group[0];
      const entry = existing.get(first.sha256) || await upload(first, auth);
      for (const photo of group) manifest[photo.url] = entry;
      writeManifest();
      done += group.length;
      console.log(`Mapped ${done}/${photos.length}: ${first.file}`);
    });
    console.log('Upload complete. Restart / rebuild BanglaVoyage to use optimized Cloudinary photos.');
  }
} else if (command === 'offload') {
  if (!args.has('--apply')) {
    console.log('Dry run only. Commit/back up the originals and manifest first. Use --apply only after testing the uploaded photos.');
  } else {
    if (photos.some(photo => !valid(photo))) throw Error('Some photos have not been uploaded or have changed; run images:upload first. No files removed.');
    // Confirm every unique original can be accessed before removing any local file.
    await parallel([...new Map(photos.map(photo => [manifest[photo.url].url, manifest[photo.url]])).values()], verifyDelivery);
    for (const photo of photos) fs.unlinkSync(photo.file);
    console.log(`Removed ${photos.length} verified local originals. Keep src/cloudinary-images.json. The previous Git commit retains your backups.`);
  }
} else {
  throw Error('Use upload or offload.');
}
