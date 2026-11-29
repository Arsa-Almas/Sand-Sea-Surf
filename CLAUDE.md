# SeaSurf Shopify theme

@AGENTS.md

Client store "Sand Sea and Surf" (St Ives, Cornwall): clothing, fancy dress and beachwear. The client brief is `Shopify_Project_Developer_Brief (Asal).docx` (in the user's Downloads). Key rules from it: don't buy themes/apps/add-ons without approval, don't touch bank/billing/payment details, don't publish the store or remove the storefront password until the client confirms, and verify EPOS Now integration before relying on sync.

## Git

- Remote: https://github.com/Arsa-Almas/Sand-Sea-Surf.git. `main` is the stable branch (imported into Shopify as a GitHub-connected theme); do work on `development` and merge to `main` only when asked.
- Commits are authored by Arsal only; no Claude co-author trailer.
- `core.autocrlf` is false for this repo so theme files keep Shopify's LF line endings.

## Store and dev server

- Store: `r5vukc-gt.myshopify.com`, saved as the `development` environment in `shopify.theme.toml`.
- Theme in this folder: "Theme Development | vArsal" (#203775246713). The live theme is Flora (#199406813561). Never push to or publish over the live theme.
- Dev server: `shopify theme dev -e development`, then preview at http://127.0.0.1:9292 (shareable preview uses theme id 203775508857 while it runs). The store is password-protected, so the user runs it in their own terminal (it prompts for the storefront password). Changes to files here hot-reload in that preview.
- Push only when asked: `shopify theme push -e development --theme 203775246713`.

## Browser (Playwright) profiles

Playwright tooling lives outside the theme, in `C:\Users\Arsal\.playwright-seasurf\` (Playwright installed there; run scripts from that folder so `import 'playwright'` resolves).

Always use the installed Google Chrome (`channel: 'chrome'` or the Chrome exe). Playwright's bundled Chromium renders blank pages on this machine, and the admin profile was created by real Chrome.

**Logged-in admin profile**: `C:\Users\Arsal\.playwright-seasurf\profiles\admin`
- Logged in to the Shopify admin (store "Sand Sea and Surf", https://admin.shopify.com/store/r5vukc-gt). No email account is logged in.
- Use it ONLY when a task needs admin-side work (Shopify admin, theme editor, store settings, apps).
- Preferred way to automate the admin: start `node admin-session.mjs` (real Chrome on the admin profile with CDP on port 9333, no automation flags so Shopify doesn't block it), then run steps with `node cdp.mjs steps/<step>.mjs [args]`. `cdp.mjs` works in its own "claude-work" tab so the user's tab is never navigated. Reusable steps are in `steps/` (screenshots, listing controls, file upload, product CSV import, collections, menu items and drag/nesting).
- Alternative: `chromium.launchPersistentContext('C:\\Users\\Arsal\\.playwright-seasurf\\profiles\\admin', { channel: 'chrome', headless: false })`, which only works while the CDP session isn't running.
- If a session has expired, don't try to log in through Playwright: Shopify and Google block sign-in in automated browsers. Ask the user to run `node C:\Users\Arsal\.playwright-seasurf\login-admin.mjs`, which opens the same profile in plain Chrome without automation, log in there, and close the window. Same for anything needing the user's credentials (e.g. GitHub OAuth).
- Only one Chrome process can use the profile at a time. Don't clear its cookies or storage, and don't change account settings unless asked.
- In Git Bash, arguments starting with `/` get rewritten into Windows paths; pass collection names rather than `/collections/...` paths, or set `MSYS_NO_PATHCONV=1`.

**Clean profile (everything else)**: for storefront testing, visual checks, screenshots and anything not needing admin access, use a fresh, logged-out browser instead:
- `node C:\Users\Arsal\.playwright-seasurf\open-clean.mjs [url]` (defaults to http://127.0.0.1:9292), or `chromium.launch({ channel: 'chrome' })` + `browser.newPage()` in a script (headless is fine for automated checks).
- Never point testing at the admin profile, so test runs can't act on the store as the logged-in user.

## Catalogue

- Product photos (renamed) and the import CSV generator live in `C:\Users\Arsal\Desktop\SeaSurf-assets\` (outside the repo). `build-products-csv.mjs` rebuilds `products-import.csv` from `file-urls.json` (Shopify Files CDN URLs).
- Products are one product per item with Colour × Size variants, tagged for automated collections: Clothing, Hoodies, Sweatshirts, Quarter Zips, Fleeces, Footwear, Accessories (plus Sliders, Trainers, Womens, Tie Dye). Tag `needs-confirmation` marks items whose details the client hasn't confirmed.
- All imported products are Draft with price 0.00 until the client supplies prices.
