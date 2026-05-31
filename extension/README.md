# Tempo Chrome Extension

This MV3 extension shares the same Supabase backend as the web app.

## Load unpacked

1. Update `extension/config.js` with `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY`. Hosted Supabase and local Supabase URLs are allowed by the manifest.
2. Open `chrome://extensions`.
3. Enable Developer mode.
4. Choose **Load unpacked** and select the `extension/` directory.

The service worker updates the toolbar badge while a timer is running. The popup stores the Supabase user session in `chrome.storage.local` and writes timers to the same `time_entries` table as the web app.
