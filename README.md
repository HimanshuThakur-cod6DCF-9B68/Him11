# StoryFrame — Creator Portfolio + CMS Portal

A dark editorial documentary creator portfolio with an integrated full-featured CMS Portal, matching a modern creator studio aesthetic (hero monochrome gradient, expanding 5-card story formats accordion, monthly reach stats, partner brand marquee, interactive India dot-matrix map, courses/workshops catalog, behind-the-camera bento grid, photo-essays, and giant watermark footer).

## Quick Start (Windows)

1. Double-click **`start.bat`** (or run in PowerShell):
   ```powershell
   powershell -ExecutionPolicy Bypass -File .\start-server.ps1 -Port 8080
   ```
2. Open:
   - **Public Portfolio**: http://localhost:8080/
   - **CMS Portal**: http://localhost:8080/admin.html

The local server runs on your computer and writes edits to the project files. It does not use a shared password. Do not deploy a local or hard-coded CMS password to a public site.

## How CMS Persistence Works

- **Local Server Mode:** Edits save to `data/cms-content.json`, and uploaded media is stored in `uploads/` on this computer.
- **Static draft mode:** The CMS can save text edits in the current browser and export JSON, but those drafts do not change the public site. Media uploads are disabled because browser storage is not permanent file storage.
- **Hosted live CMS:** Configure Supabase once, then edits save to the shared database and images, videos, and music upload to Supabase Storage. The public portfolio reads the saved content directly, so content changes appear without rebuilding the site.

## Enable the Hosted CMS

1. Create a Supabase project, invite your admin account under Authentication → Users, and turn off public sign-ups.
2. In [`supabase/schema.sql`](supabase/schema.sql), replace every `REPLACE_WITH_ADMIN_EMAIL` placeholder with the invited admin email, then run the file in the Supabase SQL Editor. The RLS rules restrict content edits, inquiry access, and media uploads to that email.
3. Copy the Project URL and the publishable/anon key into `js/supabase-config.js`. Never put a service-role key or account password in this folder.
4. Deploy this folder to Netlify. This folder currently has no Git repository or Netlify CLI, so edits in Antigravity do not automatically reach the live site. Either connect a Git repository to the Netlify site for deploys on each push, or manually deploy the updated site folder from Netlify's Deploys page.
5. Open the deployed CMS, sign in, and click **Save Changes** once. This seeds the shared content row from the site's existing content. After that, CMS content and media changes save to Supabase and appear on the public site directly.

The Supabase bucket is public for portfolio playback, while upload access requires the invited admin account. Review the RLS policies in the SQL file before using the live CMS.
