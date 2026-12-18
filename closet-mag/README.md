# CLOSET MAG

Private wardrobe PWA: editorial start page, a clothing rail, an outfit generator and a buy check.
Vite + vanilla JS, Netlify Functions, Netlify Blobs. All UI text is German.

## Netlify environment variables

| Name | Value |
| --- | --- |
| `ACCESS_CODE` | Exactly 6 digits, for example `482913`. This is the login code. |
| `SESSION_SECRET` | Random string, at least 32 characters. Create one with `openssl rand -hex 32`. Changing it logs everyone out. |
| `ANTHROPIC_API_KEY` | Claude API key from console.anthropic.com. Only the `tag` function uses it; it never reaches the browser. |

Set them under Site configuration > Environment variables, with the scope "Functions" included.

## Deploy

1. Push the repository to GitHub and "Add new project > Import an existing project" in Netlify.
2. Base directory: `closet-mag`. Build command `npm run build`, publish directory `dist` (both also come from `netlify.toml`).
   If the app is moved into its own repository, set `base = "."` in `netlify.toml`.
3. Add the three environment variables above, then deploy.
4. Netlify Blobs needs no setup; the stores `closet` and `login-attempts` are created on first use.
5. On the phone: open the site, log in, then "Zum Home-Bildschirm" (iPhone, Safari share menu) or "App installieren" (Android, Chrome).

## Local development

```bash
npm install
npm install -g netlify-cli
cp .env.example .env   # or create .env with the three variables
netlify dev            # http://localhost:8888
```

`netlify dev` runs Vite and the functions together and keeps Blobs in `.netlify/blobs-serve`.

## Where things live

- `src/config.js`: site name (`SITE_NAME`), `DAILY_UPLOAD_LIMIT` (null = no limit), session and lockout settings, Claude model.
  After renaming the site, run `npm run icons` to redraw the app icons.
- `src/content.js`: every editorial image path and text. Put real photos in `public/` and change the paths there.
- `public/placeholders/`, `public/demo/`: generated placeholder art (`npm run art` recreates them).
- `src/lib/outfit-engine.js`: outfit rules and scoring (runs in the browser).
- `netlify/functions/`: `login`, `logout`, `session`, `tag`, `items-list`, `item-save`, `item-update`, `item-delete`, `demo-remove`, `image`, `favorites`.

## Security notes

- Login sets a signed `HttpOnly; Secure; SameSite=Strict` cookie for 30 days. Every other function checks it.
- 5 wrong codes lock that IP for 15 minutes. The error message is always the same.
- Uploaded images are served only through `/api/image/:id`, behind the cookie, with private caching.
- `noindex` meta tag, `X-Robots-Tag` header and a `robots.txt` that disallows everything.

## Background removal

`@imgly/background-removal` runs in the browser and downloads its model (about 40 MB, cached afterwards) from
`staticimgly.com` the first time. If that fails, the original photo is used and the app says so.
The package is licensed AGPL-3.0, which is fine for this private app but matters if the code is ever published as a service.
