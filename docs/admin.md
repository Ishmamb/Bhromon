# Admin dashboard

Signing in as an administrator opens the **Admin Dashboard** directly. For a
local classroom demo, set `BHROMON_DEMO_ADMIN_PASSWORD` to a private password
(at least eight characters) in the ignored `.env` file, then restart the app.
The configured account is `admin@banglavoyage.com`; an existing account's
password is not overwritten by server startup.

If the reserved demo email was previously registered as a traveller or you
forgot its password, stop the server and run:

```bash
npm run admin:setup -- --reset
npm run dev
```

This explicitly restores the reserved demo account's administrator role and
the password in your local .env, preserves its journey data, and invalidates
old login sessions. Use this command only on a database you own. Without
`--reset` the setup command never changes an existing account.

- Overview: district, destination, food/product, user and saved-trip counts.
- Destinations: search, filter, add, edit, delete, publish/unpublish, set popular
  and hidden-gem flags, costs, descriptions and travel details.
- Food/products: search, filter, add, edit, delete, replace photo and recognition.
- Users: search by name/email, filter role/status, suspend/reactivate, promote
  or demote other accounts. Account changes invalidate existing JWTs.
- Photos: upload JPEG, PNG or WebP (up to 5 MB) or use an HTTPS image URL.
  Uploaded files live in `public/images/admin-uploads/` and are excluded
  from Git. Back up this folder with the SQLite database.

The admin API is role-protected. Administrators cannot change their own role
or suspension status, and at least one active administrator must remain.
Unpublished destinations are not included in public destination endpoints,
search or public destination exports. Train catalogue data remains in SQLite;
the public and admin navigation no longer have a Trains page.

After pulling the update, run `npm run dev`. The existing `db:setup` script
adds two defaulted user columns (`isSuspended` and `sessionVersion`) without
deleting existing users or travel data.
