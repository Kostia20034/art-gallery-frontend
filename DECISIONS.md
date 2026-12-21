# Decisions

## The gallery is public, login is only for managing it
Visitors can browse artworks and use the contact form without an account.
Opening `/admin` while logged out leads to `/login`.

**Why:** most portfolio visitors leave at a login wall, and the API already
served artworks publicly.

## Frontend tests use Vitest and Testing Library
Run them with `npm test`. The API is faked, so they never touch live data.

**Why:** Vitest reuses the existing Vite setup, so it needs almost no config.

## Near-black background with one pink accent
The bright gradient is gone from every page.

**Why:** it competed with the paintings. On a neutral background the art is the
most colourful thing on screen.

## The gallery filter lives in the address
For example `/?category=STILL_LIFE`.

**Why:** Back returns to the same view, and a filtered view can be shared.

## The whole collection is on one page
The gallery shows every artwork in one grid, from `GET /api/v1/artworks/all`.
Old links with `?page=2` still open the gallery; the page number is dropped.
Grid pictures load only when they come near the screen (`loading="lazy"`).

**Why:** with about 18 works, pages hid most of the collection behind a click.
Lazy pictures keep the first load small even though every piece is listed.

## Builds always use the live API
`VITE_API_URL` only works with `npm run dev`.

**Why:** the old `.env.production` pointed at a different backend. A wrong setting
can no longer break the live site.

## No visitor accounts; the login page is for the admin
The login page has no sign-up, and the navbar has no Login link. The admin opens
`/login` directly. Login errors show on the page, under the fields, and the
button says "Signing in…" while it waits.

**Why:** visitors browse and write without an account, so the link and the
sign-up only led to accounts that could do nothing. The API no longer accepts
sign-ups either.
