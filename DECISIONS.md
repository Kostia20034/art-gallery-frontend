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

## The gallery filter and page number live in the address
For example `/?category=STILL_LIFE&page=2`.

**Why:** Back returns to the same view, and a filtered view can be shared.

## Builds always use the live API
`VITE_API_URL` only works with `npm run dev`.

**Why:** the old `.env.production` pointed at a different backend. A wrong setting
can no longer break the live site.
