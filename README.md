# Solomia's Gallery

An online gallery for Solomia's paintings, drawings and collages. Visitors browse
the collection and send messages; the admin manages the artworks.

**[Live site](https://solomia-art-gallery.vercel.app)** ·
**[API docs](https://art-gallery-api-production-683f.up.railway.app/swagger-ui/index.html)** ·
**[Backend code](https://github.com/Kostia20034/art-gallery-api)**

![Gallery page with the featured artwork and the collection](docs/gallery.jpg)

![Artwork page with the "Ask about this piece" button](docs/artwork.jpg)

## Features

- Public gallery with a featured artwork, category filters and the whole collection on one page
- Artwork pages with full-size view and previous/next (links or arrow keys)
- Shared artwork links show that artwork's title and picture in the preview
- Contact form, with an "Ask about this piece" button on every artwork page
- About page that the admin writes and gives a photo from the dashboard
- Admin dashboard: add, edit and delete artworks, upload images, read messages
- Works on phones and respects the "reduce motion" setting
- A simple look: near-black background, greys, and one pink accent for the main button

## Built with

React 19, Vite, React Router, Tailwind CSS and Framer Motion. Tests use Vitest and
Testing Library. The backend is Spring Boot with PostgreSQL, and images are stored
in AWS S3.

## Run it

You need Node.js 22.22+ or 24.15+.

```bash
git clone https://github.com/Kostia20034/art-gallery-frontend.git
cd art-gallery-frontend/Solomia-art-gallery
npm install
npm run dev
```

Open http://localhost:5173. This uses the live API. To use a backend on your own
computer, create `.env.local` with:

```
VITE_API_URL=http://localhost:8080
```

## Check it

```bash
npm test
npm run lint
npm run build
```

The tests use a fake API, so they never touch live data. GitHub runs all three on
every push.

## Pages

| Address | What it shows | Who can open it |
|---|---|---|
| `/` | Gallery, for example `/?category=PORTRAIT` | Everyone |
| `/artwork/:id` | One artwork | Everyone |
| `/about` | About Solomia; hidden from visitors until it has text | Everyone |
| `/contact` | Contact form; `/contact?artwork=5` starts a message about that piece | Visitors |
| `/login` | Admin login, not linked from the site | Everyone |
| `/admin` | Admin dashboard | Admin |
| `/admin/about` | Edit the About page's text and photo | Admin |

## Deployment

Vercel deploys from this repository with `Solomia-art-gallery` as the root directory.
`vercel.json` sends `/artwork/:id` to the function in `api/artwork-preview.js`, which
fills in that artwork's link preview. `npm run dev` does not run it.

Why things are built this way: see [DECISIONS.md](DECISIONS.md).

## License

This project is for portfolio and educational purposes.
