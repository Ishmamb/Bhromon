# Cloudinary images

BanglaVoyage can deliver photos from Cloudinary without changing the SQLite
records, photo credits or representative-image labels. No extra npm dependency
is needed. Local files remain the default and fallback until images are uploaded.

## Connect an account

1. Open your [Cloudinary console](https://console.cloudinary.com/) and go to
   Settings → API Keys. Copy the CLOUDINARY_URL environment variable for your
   product environment.
2. Create a local `.env` file in the BanglaVoyage project root if you do not
   already have one. Add the following line using your own credentials:

   ```dotenv
   CLOUDINARY_URL=cloudinary://API_KEY:API_SECRET@CLOUD_NAME
   ```

   Keep the secret private: do not paste it into chat, commit the .env file,
   or put it in a VITE_ environment variable.

3. Preview the upload, then upload the photos:

   ```bash
   npm run images:upload -- --dry-run
   npm run images:upload
   npm run dev
   ```

   The script uploads unique tracked photo contents and stores public delivery URLs,
   dimensions and hashes in `src/cloudinary-images.json`. It can resume after an
   interruption; the account secret is not stored in this file. Restart the server
   to reload the manifest. Commit the generated manifest, not the credentials.

Cloudinary serves browser-appropriate formats (`f_auto`), compressed quality
(`q_auto:good`), and limited widths with responsive source sets. The hero can
reach 1920 px, normal photos 1280 px, and compact thumbnails 256 px; smaller
originals are not enlarged. Actual bandwidth savings depend on the browser and
source image. Cloudinary storage, transformations, and bandwidth count against
your account's limits.

## Optional: reduce the checked-out repository size

Loading photos from the CDN does not itself shrink the local project.
After all images are uploaded, test the website and back up/commit the manifest
and the original files. To remove the tracked local photo copies:

```bash
npm run images:offload
npm run images:offload -- --apply
```

The first command is a dry run. The second verifies that every local original
matches the upload manifest and that both original and optimized CDN URLs are
accessible before it deletes any files. It preserves all source records and
credits; the server redirects old image URLs to Cloudinary. Run the site again
and test it before committing the deleted files and manifest together.

Offloading means images need network access to Cloudinary. Keep a backup of
originals if you need offline use. Removing files from the current checkout
does not remove historical image blobs from Git history.
