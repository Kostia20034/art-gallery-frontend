# Decisions

## The gallery is public, login is only for managing it
Visitors can browse artworks and use the contact form without an account.
Opening `/admin` while logged out leads to `/login`.

**Why:** most portfolio visitors leave at a login wall, and the API already
served artworks publicly.

## Frontend tests use Vitest and Testing Library
Run them with `npm test`. The API is faked, so they never touch live data.

**Why:** Vitest reuses the existing Vite setup, so it needs almost no config.
