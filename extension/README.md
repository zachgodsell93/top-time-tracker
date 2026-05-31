# Tempo Chrome Extension

This MV3 extension shares the same Supabase backend as the web app.

## Load unpacked

1. Update `extension/config.js` with `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`. Hosted Supabase and local Supabase URLs are allowed by the manifest.
2. Run `npm --prefix extension run build`.
3. Open `chrome://extensions`.
4. Enable Developer mode.
5. Choose **Load unpacked** and select the `extension/dist/` directory.

The service worker updates the toolbar badge while a timer is running. The popup stores the Supabase user session in `chrome.storage.local` and writes timers to the same `time_entries` table as the web app.
