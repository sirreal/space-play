# sirreal play

Family games for the phone, installable as an offline web app. Live at <https://play.sirre.al/>.

Static HTML, CSS and JS. No build step. Everything served lives in `site/`; `sf.jsonc` tells Spacefast to publish only that folder. Serve it from its root (paths are absolute):

```sh
python3 -m http.server 8000 --directory site
```

Tests use Playwright with the installed Chrome and run on every pull request:

```sh
cd tests && npm ci && npx playwright test
```

In `site/`:

- `index.html`, `style.css`: landing page and shared styles.
- `shared/common.js`: `window.Play` helpers (storage, language, global sound, footer).
- `sw.js`: service worker. Precaches `FILES`; bump `CACHE` when adding or renaming files.
- `pwa.js`, `manifest.webmanifest`, `icons/`: install support.
- `_headers`: Spacefast response headers (`no-cache` on `sw.js`).
- One folder per game: `charades/`, `spy/`, `stop/`, `connect4/`, `dots/`, `ultimate/`, `codebreaker/`, `wavelength/`, `telephone/`, `corpse/`.

Hosted on [Spacefast](https://spacefast.com/) as the `sirreal-play` Space.
