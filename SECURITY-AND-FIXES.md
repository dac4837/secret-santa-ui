# Secret Santa: problems and fixes

Written 2026-12-07 for a fresh session. Delete this file when done.

## How santa works

- **Client:** this repo (`secret-santa`), a Create React App build. Each person opens
  `/santa/<elfId>`. The page shows their wish list, which they can edit, and the list of the
  person they're buying for.
- **Server:** santa has **no server of its own**. Its API and static files are served by the
  `home-server` repo. That repo has been **replaced by the rewritten monorepo**: npm workspaces
  `shared/`, `server/`, `web/`, TypeScript, Node 26, Express 5. See its README. The santa parts
  are:
  - `server/src/services/santaStore.ts`: reads and writes the santa data files
  - `server/src/routes/santa.ts`: the endpoints below
  - `server/src/services/santaStore.test.ts`: unit tests (Vitest; run `npm test` from the repo root)
  - `server/src/app.ts`: wires the santa router in and serves the santa build
- **Endpoints** (the paths are fixed by this client):
  - `GET /elf/:elfId` returns the elf, their list, and `santaToObject` (who they're buying
    for) with that person's list.
  - `GET /elfList/:elfId` returns that elf's list.
  - `PUT /elfList/:elfId` replaces that elf's list with the request body.
- **Data** lives under the server's `DATA_DIR` (git-ignored):
  - `<DATA_DIR>/elves/elves.json`: the people and their assignments
  - `<DATA_DIR>/elves/<elfid>.json`: one wish list per person (file name lowercased)
  - `<DATA_DIR>/santa-client/`: copy of this repo's `build/` output, served at `/santa/*`
- **Assignments:** `randomize-santa.js` (in this repo) shuffles `santa-config.json` and writes
  `santaTo` values back into it. The result is copied by hand to
  `<DATA_DIR>/elves/elves.json`; nothing automates that step.

## Already fixed by the home-server rewrite (no action needed)

These existed in the old Express server and are fixed in the deployed rewrite. They're listed
so nobody re-investigates them:

- **Path traversal read/write**: an ID like `..%2F..%2Fpackage` could read or overwrite any
  `.json` file. Elf IDs are now validated against `/^[A-Za-z0-9_-]{1,64}$/` (`isValidElfId`;
  `router.param` returns 400). Writes are only allowed for elves that exist in `elves.json`
  (otherwise 404). The body must be an array.
- **Shared undeclared global `elf`**: concurrent requests could be shown each other's
  assignment. The handler now uses only local variables.
- **Malformed JSON crashing the process**: an unreadable list returns `[]`. A broken
  `elves.json` returns a 500 through the error handler instead of killing the server.

## Remaining problems

| #   | Problem                                                                    | Severity | Where to fix                       |
| --- | -------------------------------------------------------------------------- | -------- | ---------------------------------- |
| 1   | Wish-list links can contain `javascript:` URLs, which run code on the site | High     | home-server + secret-santa         |
| 2   | Guessable elf IDs are the only access control                              | Medium   | home-server + `randomize-santa.js` |
| 3   | `/elf` response leaks `excludes` and other fields                          | Low      | home-server                        |
| 4   | Client bugs (unawaited save, state mutation, missing error handling)       | Low      | secret-santa                       |
| 5   | Repo hygiene and outdated tooling                                          | Low      | secret-santa                       |

---

## 1. Stored XSS through wish-list links (high)

`src/components/santaList.jsx` renders `<a href={item.link} target="_blank">`. The client
checks that a link starts with `http(s)://` when you add it through the form, but the server
saves **any array** sent to `PUT /elfList/:elfId`. `saveList` doesn't look at the items
(`WishList` is typed `unknown[]`), and anyone who knows an elf ID can call it (see #2). An
attacker can store `"link": "javascript:..."`. React 18 doesn't block `javascript:` hrefs, so
the script runs when the giver clicks the link.

This matters beyond santa: the page is on the **same origin** as the rest of the site. The
`/files` page keeps its Microsoft login tokens in `localStorage` (MSAL `cacheLocation:
'localStorage'`), so injected script could steal them and download private files.

### Server fix (`home-server/server`)

- In `santaStore.ts`, replace `type WishList = unknown[]` with a real item type, and add a
  validator that returns null for anything invalid:

  ```ts
  export interface WishListItem {
    id: string;
    link: string;
    notes?: string;
  }

  const MAX_ITEMS = 100;
  const MAX_TEXT = 2000;

  function isHttpUrl(value: string): boolean {
    try {
      return ["http:", "https:"].includes(new URL(value).protocol);
    } catch {
      return false;
    }
  }

  function isWishListItem(item: unknown): item is WishListItem {
    const { id, link, notes } = (item ?? {}) as Record<string, unknown>;
    return (
      typeof id === "string" &&
      id.length > 0 &&
      id.length <= 64 &&
      typeof link === "string" &&
      link.length <= MAX_TEXT &&
      isHttpUrl(link) &&
      (notes === undefined ||
        (typeof notes === "string" && notes.length <= MAX_TEXT))
    );
  }

  /** The list if every item is valid, otherwise null. */
  export function parseWishList(body: unknown): WishListItem[] | null {
    if (!Array.isArray(body) || body.length > MAX_ITEMS) return null;
    return body.every(isWishListItem) ? body : null;
  }
  ```

  Consider moving the limits into `settings` in `server/src/config.ts`, where the other
  limits are centralized (e.g. `settings.santa.maxItems`).

- In `routes/santa.ts`, the `PUT` should call `parseWishList(req.body)` and throw
  `badRequest('Invalid list')` when it returns null, instead of only checking `Array.isArray`.
- **Also filter on read:** in `getList`, drop items that fail `isWishListItem`. A list saved
  before this fix could already hold a bad link, and filtering on read keeps old data from
  ever reaching the client.
- Tests: add cases to `santaStore.test.ts` (accepts a valid list; rejects `javascript:` and
  `data:` links, non-arrays, oversized lists, and items missing `id`/`link`; filters bad
  stored items on read). Add one route test to `server/src/app.test.ts` checking that a bad
  `PUT` returns 400.

### Client fix (`secret-santa/src/components/santaList.jsx`)

- Only render the link as an `<a>` if it parses as http(s); otherwise show it as plain text.
- Add `rel="noopener noreferrer"` to the `target="_blank"` link.
- Optional: React 19 blocks `javascript:` URLs by default (see #5).

### Verify

```sh
curl -i -X PUT -H 'content-type: application/json' \
  -d '[{"id":"x","link":"javascript:alert(1)"}]' 'https://<site>/elfList/<real-elf-id>'   # expect 400
```

## 2. Guessable elf IDs are the only access control (medium)

Whoever knows an elf ID can see who that person is buying for and edit their list. The IDs
are short and guessable: initials or family names such as `dc3`. Anyone in the group who
guesses another person's ID can see that person's assignment.

**Fix:** keep the readable `id` internally, but give each person a random URL token, e.g.
`crypto.randomBytes(16).toString('base64url')`:

- `randomize-santa.js`: generate a new `token` for each person whenever it randomizes
  assignments (so tokens change every year), and print each person's
  `https://<site>/santa/<token>` link so you can send it to them.
- `home-server/server/src/services/santaStore.ts`: look elves up by `token` instead of `id`
  for all three endpoints, and keep storing list files under the internal `id`. Have
  `isValidElfId` (or a new `isValidToken`) accept the token format. Never return `token` or
  `id` for the **other** person in responses (see #3).
- Client: no route change is needed (`santa/:elfId`); only the value in the URL changes.
- Since santa runs once a year, do this before the next round.

## 3. `/elf` returns more data than needed (low)

`getElf` in `santaStore.ts` spreads the whole elf records (`...elf`, `...santaTo`), including
`excludes` (which reveals family relationships), `santaTo`, and any other fields in
`elves.json`. The client only uses `id`, `name` and `list` for the elf, and `name` and
`list` for `santaToObject`. Check `src/pages/elf.jsx` to confirm.

**Fix:** build the response explicitly, as
`{ id, name, list, santaToObject: { name, list } }`. Update the `ElfWithLists` type and the
"returns the elf with both wish lists" test to assert that `excludes`/`santaTo` are absent.
With tokens (#2), the elf's own `id` doesn't need to be returned either.

## 4. Client bugs (`secret-santa/src`)

- `utils.js`, `deleteListItem`: `saveListForElf(elfId, newList)` isn't awaited, so the page
  reloads before the save finishes and can show the deleted item again.
- `pages/elf.jsx`:
  - `useEffect(async () => ...)`: effects must not return a promise. Define an async function
    inside the effect and call it. Also, `getElf` **throws** on failure rather than returning
    null, so the "Hmmm something went wrong" message never appears and the error goes
    unhandled. Catch it and set the message.
  - `const newList = elfList; newList.push(...)` mutates React state. Use
    `[...elfList, newListItem]`.
  - `saveListForElf` has no error handling (`// TODO error checking`). Catch the error and
    call `setErrorMessage`. The server now returns 400 for invalid lists, so show that.
  - `<label for=...>` should be `htmlFor`.
- `components/santaList.jsx`: the "No items yet!" `<li>` has no `key`, and `==` should be
  `===`. Also see #1 for link rendering.
- The list is read, modified and written back as a whole, so two tabs editing at once can
  lose items. That's acceptable for this app; just be aware of it.

After fixing, rebuild and copy `build/*` to `<DATA_DIR>/santa-client/` on the server.

## 5. Repo hygiene and tooling (low)

- `santa-config.json` (real names and assignments) and `randomize-santa.js` are untracked.
  Commit the script, and add `santa-config.json` to `.gitignore` (perhaps with a
  `santa-config.example.json`).
- The working tree has a modified `yarn.lock` **and** an untracked `package-lock.json`. Pick
  one package manager and delete the other lockfile; home-server uses npm.
- Tooling is outdated: Create React App (`react-scripts` 5) is deprecated, and React 18,
  React Router 6 and Bootstrap `5.3.0-alpha1` from a CDN are old. Moving to Vite + React 19 +
  React Router 8 + Bootstrap from npm would match `home-server/web/` and also cover part of #1.
  Keep the build output's assets loadable from the site root, since the server serves
  `santa-client/` at `/` as well as at `/santa/*`.
- **Content-Security-Policy:** `home-server/server/src/app.ts` disables helmet's CSP
  (`contentSecurityPolicy: false`) only because CRA inlines a runtime `<script>` into
  `index.html`. If santa moves to Vite (no inline scripts), turn CSP back on there. That's a
  strong second layer of protection against #1. Check that `/files` login (MSAL redirects to
  login.microsoftonline.com) and `/magic` (Scryfall images and API) still work; they'll need
  `img-src`/`connect-src` entries for `cards.scryfall.io`, `api.scryfall.com` and
  `i.imgur.com`.

## Suggested order

1. Server-side list validation and read filtering (#1) plus response trimming (#3) in
   home-server, with tests. Deploy, then run the curl check.
2. Client link rendering (#1) and bug fixes (#4). Rebuild and copy to `<DATA_DIR>/santa-client/`.
3. Before next year's round: random URL tokens (#2) and repo cleanup (#5). Then, optionally,
   the Vite upgrade and turning CSP back on.
