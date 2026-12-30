# sonrisacode.com

Static site for **Sonrisa**, a small family of Android apps. Published with GitHub Pages at <https://sonrisacode.com> (`CNAME`, `.nojekyll`).

## Apps

| App | Folder | Languages | Google Play package |
|---|---|---|---|
| Sonrisa Music Player | `music-player/` | 73 | `com.nilportugues.sonrisa_music_player` |
| Sonrisa Gallery | `gallery/` | 21 | `com.nilportugues.sonrisa_photo_gallery` |
| Sonrisa Wi‑Fi | `wifi/` | 21 | `com.nilportugues.sonrisa_wifi` |
| ListaVoz (SayList in English) | `listavoz/` | 74 | `com.nilportugues.sonrisa_voice_reminder` (not on Google Play yet) |

Each folder has an `index.html` (landing page) and a `privacy.html` (privacy policy).

## Layout

```
index.html      Home: all apps
styles.css      Shared styles
site.js         Shared behavior (reveal, carousels, zoom, demo phones)
img/<app>/      Icons, QR codes and screenshots (plain and @2x)
<app>/          Landing page and privacy policy for each app
```

No build step, no dependencies. Plain HTML, CSS and JS.

## Preview

```sh
python3 -m http.server 8000
```

Open <http://localhost:8000>.

## Keeping the site true

The site must match the apps. When an app changes, check these before publishing:

- Language count (the number of files in the app's `src/i18n/locales`).
- Privacy claims. Music Player, Gallery and Wi‑Fi send anonymous usage statistics (Amplitude, EU region, on by default, opt-out in Settings). Do not write "no analytics" or "no tracking". The accurate claims are no accounts, no ads and no ad trackers. ListaVoz has no analytics. All four apps fetch `apps.json` from this site when opened.
- The privacy policy in each app folder, and the Data safety answers on Google Play.
- Features, screenshots and the Play Store links.

## Deploy

Push to `main`. GitHub Pages serves the repository root.
