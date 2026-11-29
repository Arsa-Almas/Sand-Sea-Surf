# SeaSurf Shopify theme

@AGENTS.md

## Store and dev server

- Store: `r5vukc-gt.myshopify.com`, saved as the `development` environment in `shopify.theme.toml`.
- Theme in this folder: "Theme Development | vArsal" (#203775246713). The live theme is Flora (#199406813561). Never push to or publish over the live theme.
- Dev server: `shopify theme dev -e development`, then preview at http://127.0.0.1:9292. The store is password-protected, so the user must run it in their own terminal (it prompts for the storefront password), or pass `--store-password`.
- Push only when asked: `shopify theme push -e development --theme 203775246713`.

## Browser (Playwright) profiles

Playwright tooling lives outside the theme, in `C:\Users\Arsal\.playwright-seasurf\` (Playwright installed there; run scripts from that folder so `import 'playwright'` resolves).

Always launch with `channel: 'chrome'` (the installed Google Chrome). Playwright's bundled Chromium renders blank pages on this machine, and the admin profile was created by real Chrome.

**Logged-in admin profile**: `C:\Users\Arsal\.playwright-seasurf\profiles\admin`
- Logged in to the Shopify admin (store "Sand Sea and Surf", https://admin.shopify.com/store/r5vukc-gt). No email account is logged in.
- Use it ONLY when a task needs admin-side work (Shopify admin, theme editor, store settings, apps).
- Open it with `node C:\Users\Arsal\.playwright-seasurf\open-admin.mjs [url]`, or in your own script with `chromium.launchPersistentContext('C:\\Users\\Arsal\\.playwright-seasurf\\profiles\\admin', { channel: 'chrome', headless: false })`.
- If a session has expired, don't try to log in through Playwright: Shopify and Google block sign-in in automated browsers. Ask the user to run `node C:\Users\Arsal\.playwright-seasurf\login-admin.mjs`, which opens the same profile in plain Chrome without automation, log in there, and close the window.
- Only one process can use the profile at a time; close it when done. Don't clear its cookies or storage, and don't change account settings unless asked.

**Clean profile (everything else)**: for storefront testing, visual checks, screenshots and anything not needing admin access, use a fresh, logged-out browser instead:
- `node C:\Users\Arsal\.playwright-seasurf\open-clean.mjs [url]` (defaults to http://127.0.0.1:9292), or `chromium.launch({ channel: 'chrome' })` + `browser.newPage()` in a script (headless is fine for automated checks).
- Never point testing at the admin profile, so test runs can't act on the store as the logged-in user.
