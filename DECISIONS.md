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
The bright gradient is gone from every page. The look stays simple: stone greys
for everything, and pink only for the one main button on a page ("Ask about this
piece", "Send message", "Log in") and for hover highlights. New features follow
the same rule instead of adding colours, cards or decoration.

**Why:** it competed with the paintings. On a neutral background the art is the
most colourful thing on screen, and the single pink button shows at a glance
what to do next.

## Quiet interface: plain name, medium weight, shared controls
The logo is the name alone, without an emoji. Headings use medium weight, labels
use normal sentence case, and only a few line icons are drawn (`src/icons.jsx`).
Buttons and fields come from `.btn-primary`, `.btn-secondary` and `.field` in
`src/index.css`. The navbar has the same width as the pages.

**Why:** bold type, capitals and emoji competed with the art, and buttons had
several sizes. One shared set keeps new pages the same.

## Pictures in the collection are shown whole, with a wall label
Every picture fits inside the same 4:5 space without cropping and stands on the
same line as its neighbours, so a wide piece leaves space above it. The title and
a quiet line under it (`src/WallLabel.jsx`) look the same in the hero, the
collection and the contact form. The hero picture may still be cropped slightly.

**Why:** cropping hid almost half of the wide drawing "Tied Cloth", and people
came to see the whole work.

## The gallery filter lives in the address
For example `/?category=STILL_LIFE`.

**Why:** Back returns to the same view, and a filtered view can be shared.

## The whole collection is on one page
The gallery shows every artwork in one grid, from `GET /api/v1/artworks/all`.
Old links with `?page=2` still open the gallery; the page number is dropped.
Grid pictures load only when they come near the screen (`loading="lazy"`).

**Why:** the collection is small (9 works now, under 20 planned), so pages hid
most of it behind a click.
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

## Artwork links get their own preview from a Vercel function
`/artwork/:id` goes through `api/artwork-preview.js`. It loads the artwork from
the API and returns the normal `index.html` with that artwork's title,
description and picture in the `og:` tags. If the API is slow (over 2.5 s) or
down, or the artwork does not exist, the site-wide preview is sent unchanged.
Answers are cached on Vercel's CDN for 5 minutes. The browser tab title is set
in React.

**Why:** link-preview crawlers do not run JavaScript, so tags set in React never
reach them. One small function is the simplest fix that works on Vercel. Unlike
a build-time snapshot, it never goes stale when an artwork is edited.

## "Ask about this piece" passes the artwork in the address
The button opens `/contact?artwork=5`. The form loads that piece, shows it above
the fields and starts the message: `Hi Solomiia, I'm interested in "Billy" (link).`
It never replaces text the visitor already typed. The admin does not see the
button, as the admin has no contact page.

**Why:** the address works when the link is shared or opened in a new tab, and
an unknown or deleted piece simply leaves a blank form.

## The admin edits the About page from the dashboard
"About page" on the dashboard opens `/admin/about`: one text box (an empty line
starts a new paragraph) and a photo upload, saved with `PUT /api/v1/about`.
The site loads the page once at start. Visitors get the About link and page only
once it has text; until then `/about` is "Page not found". The admin always sees
the link, and the page shows a note with "Edit the About page".

**Why:** Solomiia changes her bio herself, with no code change or redeploy. This
replaces the first version, which kept the text in `src/about.js`. A separate
editor page keeps the already long dashboard file from growing further.

## The site lives at www.solomiia-art.me
`solomiia-art.me` redirects there, so links and share previews use the `www`
address. The old `solomia-art-gallery.vercel.app` stays in Vercel. The code folder
keeps its old name, `Solomia-art-gallery`.

**Why:** the artist spells her name Solomiia, and links with the old address
were already shared. Visitors never see the folder name, and renaming it would
also need a change to Vercel's Root Directory setting.
