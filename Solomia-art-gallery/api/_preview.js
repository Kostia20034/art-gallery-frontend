// Link previews for artwork pages. Preview crawlers (iMessage, Slack, LinkedIn,
// Instagram) do not run JavaScript, so they only see the HTML we send. For
// /artwork/:id we send the normal index.html with that artwork's title, text and
// picture in the meta tags. Anything going wrong falls back to the site-wide
// preview, unchanged. Files starting with "_" are not turned into functions.

import { readFile } from "node:fs/promises"
import { join } from "node:path"

// Same API as the site: builds always use the live one (see src/config.js)
export const API_URL = "https://art-gallery-api-production-683f.up.railway.app"
const SITE_NAME = "Solomiia's Gallery"
const API_TIMEOUT_MS = 2500

// Makes text safe to put inside a web page, so a title cannot break the page
const escapeHtml = (text) => String(text)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")

// Cuts a long description to fit a preview
const shorten = (text, limit = 200) => {
    const clean = String(text || "").replace(/\s+/g, " ").trim()
    return clean.length <= limit ? clean : `${clean.slice(0, limit - 1).trimEnd()}…`
}

// Finds one of the page's hidden preview tags, and fills in a new value
const metaPattern = (key) =>
    new RegExp(`(<meta\\s+(?:property|name)="${key}"\\s+content=")[^"]*(")`)

const setMeta = (html, key, value) => html.replace(metaPattern(key), `$1${escapeHtml(value)}$2`)

// Returns index.html with the artwork's preview, or null if a tag is missing
export function renderPreview(html, artwork, pageUrl) {
    const title = `${artwork.title} · ${SITE_NAME}`
    const description = shorten(artwork.description) || `An artwork by Solomiia.`
    const image = new URL(artwork.imageUrl, pageUrl).href

    for (const key of ["og:title", "og:description", "og:image", "og:url", "description"]) {
        if (!metaPattern(key).test(html)) return null
    }

    let page = html.replace(/<title>[^<]*<\/title>/, `<title>${escapeHtml(title)}</title>`)
    page = setMeta(page, "description", description)
    page = setMeta(page, "og:type", "article")
    page = setMeta(page, "og:url", pageUrl)
    page = setMeta(page, "og:title", title)
    page = setMeta(page, "og:description", description)
    page = setMeta(page, "og:image", image)
    page = setMeta(page, "og:image:alt", artwork.title)
    // The site picture's size does not fit an artwork; crawlers measure it themselves
    page = page.replace(/\s*<meta property="og:image:(?:width|height)" content="[^"]*" \/>/g, "")
    return page
}

// Sends the page, and says how long copies of it may be kept
const htmlResponse = (body, cacheSeconds) => new Response(body, {
    headers: {
        "Content-Type": "text/html; charset=utf-8",
        // Cached by Vercel's CDN per address, so most visits skip the API call
        "Cache-Control": `public, max-age=0, s-maxage=${cacheSeconds}, stale-while-revalidate=86400`,
    },
})

// Gets the artwork from the server; any problem simply means "no artwork"
async function loadArtwork(id, fetchImpl) {
    if (!/^\d{1,9}$/.test(id || "")) return null
    try {
        const response = await fetchImpl(`${API_URL}/api/v1/artworks/${id}`, {
            signal: AbortSignal.timeout(API_TIMEOUT_MS),
        })
        if (!response.ok) return null
        const artwork = await response.json()
        return artwork?.title && artwork?.imageUrl ? artwork : null
    } catch {
        return null
    }
}

// The built index.html: vercel.json bundles dist/index.html with the function.
// If that copy is missing, ask the site for it (static files come before rewrites).
async function loadIndex(origin, fetchImpl) {
    try {
        return await readFile(join(process.cwd(), "dist", "index.html"), "utf8")
    } catch {
        const response = await fetchImpl(new URL("/index.html", origin)).catch(() => null)
        return response?.ok ? response.text() : null
    }
}

// The whole job: load the page and the artwork together, then combine them
export async function handlePreview(request, { fetchImpl = fetch, readIndex = loadIndex } = {}) {
    const url = new URL(request.url)
    const id = url.searchParams.get("id")
    const pageUrl = `${url.origin}/artwork/${id}`

    const [html, artwork] = await Promise.all([
        readIndex(url.origin, fetchImpl),
        loadArtwork(id, fetchImpl),
    ])
    if (!html) {
        return new Response("The gallery could not be loaded. Please try again.", { status: 502 })
    }

    const page = artwork && renderPreview(html, artwork, pageUrl)
    return page ? htmlResponse(page, 300) : htmlResponse(html, 60)
}
