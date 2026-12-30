# octet-web

Website for [Octet](https://github.com/octet-app/octet). Next.js, static export.

```sh
pnpm install
pnpm dev        # http://localhost:3000
pnpm test       # the one-line setup parser
pnpm build      # static site in out/
```

```
app/          layout (language, theme and Mac picked before paint; metadata), the page with all its copy, styles, favicon
components/   live: everything that moves (theme and language switches, the window at the top, the five pictures)
lib/          the wallpaper that unfolds, icons, site links / release version, and the check on public/app
public/       app/: a copy of Octet's ui/ (runs in the page on sample data, ?embed); pics/: its pictures and the wallpaper;
              share.jpg: the link preview
scripts/      pictures: takes public/pics from public/app
```

When Octet ships a new version, replace `public/app/` with its `ui/` folder, then:

```sh
pnpm test                   # the page still finds everything it uses in the app
node scripts/pictures.mjs   # new pictures, in both themes and languages (needs Edge or Chrome)
```

The copy is in `app/page.tsx`, Thai and English side by side; the Thai follows the app's own wording. Both languages are in the
page and `<html lang>` shows one. It switches in place, is remembered in `localStorage`, and defaults to Thai for Thai browsers.

## Deploy

`.github/workflows/deploy.yml` builds and publishes to GitHub Pages on every push to `main`, by hand
(Actions → deploy → Run workflow), and whenever an Octet release is published: the octet repo sends an
`octet-release` dispatch, so the version shown on the site updates by itself. Download links always point
at `releases/latest`, so they never need a rebuild.
