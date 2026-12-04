# KALAN MEDIA

Standalone media library replacing the KALAN-SOUNDS frontend. The old studio remains recoverable from Git history.

## Architecture
- Cloudflare Pages: frontend
- Cloudflare Worker: API and signed upload/download URLs
- Cloudflare R2: media objects
- Cloudflare D1: metadata
- Public visitors can browse and play public items. Uploads require the owner's upload token.

## Setup
1. Create an R2 bucket named kalan-media and a D1 database named kalan-media in Cloudflare.
2. Create R2 S3 API credentials with read/write access to this bucket.
3. Run npm install.
4. Replace REPLACE_WITH_D1_DATABASE_ID in wrangler.toml with the D1 database ID.
5. Add Worker secrets with wrangler secret put: R2_ACCOUNT_ID, R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY and UPLOAD_TOKEN.
6. Run npm run db:init and npm run deploy:worker.
7. Set window.KALAN_MEDIA_API to your deployed Worker URL before the frontend loads. The frontend currently uses an empty API URL; see app.js.

## Limits
This first version sends files directly from the browser to R2 using short-lived signed PUT URLs, avoiding the Worker request-body limit. Single uploads are limited to 5 GB and total library metadata is capped at 10 GiB. Multipart/resumable uploads are not implemented yet.

## Legacy KALANGAMER uploads
The old KALANGAMER implementation used Supabase tables media_items and media_shares plus the private Storage bucket kalan-media. Do not delete or modify that bucket or its rows during this project. This initial release does not yet migrate those objects. Preserve old IDs, titles, descriptions, MIME types, owner IDs and visibility when implementing the importer. Friend-only shares must not be converted to public. Verify copied object count and total bytes before any cutover. Keep the old Supabase library available until migration is explicitly verified.
