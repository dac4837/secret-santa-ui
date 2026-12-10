# Secret Santa

React client for the Secret Santa site. Each person opens `/santa/<token>` to edit their wish
list and see the list of the person they're buying for. The API (`/elf/:id`, `/elfList/:id`) and
the static files are served by the `home-server` repo.

Built with Vite, React 19, React Router and Bootstrap. Tests use Vitest and Testing Library.

## Scripts

- `npm start` (or `npm run dev`): dev server on <http://localhost:3000>. API requests to `/elf*`
  are proxied to `http://localhost:8080`; set `API_TARGET` to point elsewhere.
- `npm run build`: production build into `build/`. Copy it to `<DATA_DIR>/santa-client/` on the
  server.
- `npm run preview`: serve the production build locally.
- `npm test`: run the tests once. `npm run test:watch` runs them in watch mode.

## Assignments

`node randomize-santa.js` shuffles `santa-config.json` (copy `santa-config.example.json` to get
started; the real file is git-ignored), writes the new `santaTo` values and per-person tokens back
into it, and prints each person's link. Set `SANTA_SITE_URL` to the site's base URL.
