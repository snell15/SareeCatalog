# Shri Sai Creation - Multi-photo Upgrade

## New features
- Upload up to 8 JPG/PNG/WebP images per saree, maximum 5 MB each, directly from a phone.
- Preview selected and existing images, remove them from the product, set main image and change their order.
- Customer gallery with thumbnail selection and Previous/Next controls.
- Admin login, sold-out, edit, delete and product ordering remain available.
- Fixed `reset is not a function` issue. Successful save displays a green popup and clears the entire form, including selected photos.

## Upgrade your EXISTING website (do not recreate your database)
1. Back up your existing Supabase `products` table and existing deployed website.
2. Open Supabase > SQL Editor. Run **migration.sql once**. It adds `image_urls` and copies existing main images into the new array. It does not delete old sarees.
3. Confirm your existing `sarees` Storage bucket and admin-only upload policy still exist. Only authenticated, approved admins should be able to upload.
4. Copy your existing project URL, PUBLIC publishable/anon key and WhatsApp business number into `config.js`. Never place the service_role or secret key in browser code.
5. Deploy this whole folder to Netlify Drop or Vercel Drop. Make sure `index.html` is at the root. The new files replace old website files, not your database.
6. Open `admin.html` on your phone. Sign in, edit an existing saree or create one, select up to 8 images, choose the main photo and save. Check the green success popup and cleared form.
7. Open the customer catalogue and tap View photos to test the gallery. Test sold-out and WhatsApp links.

## Important behavior
- Removing a photo in the editor removes its URL from that saree when saved, but does NOT delete the actual file from Supabase Storage. Delete unused files manually from the Storage dashboard.
- If an upload succeeds but the database save fails, uploaded files may remain in Storage. Retry only after checking the products table to avoid duplicates.
- Changes to the order of photos are saved when Save Saree is clicked. First image becomes the main catalogue photo.
- Supabase free storage quotas apply. Compress phone photos before uploading.
- This package was syntax-checked and ZIP-validated, but live Supabase upload/login testing requires your connected project.

## New: delete unused images from Storage
1. In the EXISTING Supabase project, run `storage_delete_policy.sql` in SQL Editor. It grants DELETE and SELECT on the `sarees` bucket to approved admins only. Do not disable RLS.
2. In the admin editor, remove a photo from the preview and click **Save Saree**. The database URLs update first; only then will the application attempt to delete the unused object from Supabase Storage.
3. If a photo URL is still referenced by another product, or points outside this project's `sarees/products/` path, the file is not deleted. This protects shared and external images.
4. Deleting an entire saree also attempts to clean up its unused images after deleting the database row.
5. If cleanup fails, the product change remains saved and an error message explains that the file may still exist in Storage. Remove that orphaned file manually if needed.
6. Photos removed from the form are not deleted until you click Save. Clearing the form does not delete files.

**Deployment:** Copy your existing `config.js` credentials into this package, run both `migration.sql` (if not already run) and `storage_delete_policy.sql`, then deploy the whole folder. Back up the existing database first.
