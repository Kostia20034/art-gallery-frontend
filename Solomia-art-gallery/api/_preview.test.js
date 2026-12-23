// @vitest-environment node
// Checks the previews that appear when an artwork link is shared in a chat
import { readFileSync } from "node:fs"
import { expect, test, vi } from "vitest"
import { API_URL, handlePreview, renderPreview } from "./_preview.js"

// The real page, so a changed meta tag in index.html is caught here
const indexHtml = readFileSync(new URL("../index.html", import.meta.url), "utf8")
const billy = { id: 5, title: "Billy", description: "A dog\non a \"sunny\" day <3", imageUrl: "https://img.example.com/billy.jpg" }

// Reads one of the page's hidden preview tags
const meta = (html, key) => html.match(new RegExp(`<meta (?:property|name)="${key}" content="([^"]*)"`))?.[1]
const request = (id) => new Request(`https://gallery.example.com/api/artwork-preview?id=${id}`)

// api(id) answers the artwork request; the page itself comes from readIndex
const preview = (id, api) => {
    const fetchImpl = vi.fn(async (url) => {
        const path = String(url)
        if (!path.startsWith(`${API_URL}/api/v1/artworks/`)) throw new Error(`unexpected ${path}`)
        return api(path.split("/").pop())
    })
    return { fetchImpl, result: handlePreview(request(id), { fetchImpl, readIndex: async () => indexHtml }) }
}

test("an artwork page gets that artwork's title, text and picture", async () => {
    const { result } = preview("5", () => Response.json(billy))
    const response = await result
    const html = await response.text()

    expect(response.status).toBe(200)
    expect(response.headers.get("content-type")).toMatch(/text\/html/)
    expect(html).toContain("<title>Billy · Solomiia's Gallery</title>")
    expect(meta(html, "og:title")).toBe("Billy · Solomiia's Gallery")
    expect(meta(html, "og:description")).toBe("A dog on a &quot;sunny&quot; day &lt;3")
    expect(meta(html, "og:image")).toBe("https://img.example.com/billy.jpg")
    expect(meta(html, "og:url")).toBe("https://gallery.example.com/artwork/5")
    expect(meta(html, "og:image:width")).toBeUndefined()
    // The app still starts as usual
    expect(html).toContain('<script type="module"')
})

test("a long description is shortened", () => {
    const html = renderPreview(indexHtml, { ...billy, description: "word ".repeat(100) }, "https://x.example/artwork/5")
    expect(meta(html, "og:description").length).toBeLessThanOrEqual(200)
    expect(meta(html, "og:description").endsWith("…")).toBe(true)
})

test.each([
    ["the artwork does not exist", "99", () => new Response("ArtWork not found", { status: 404 })],
    ["the API fails", "5", () => new Response(null, { status: 500 })],
    ["the API cannot be reached", "5", () => { throw new TypeError("fetch failed") }],
    ["the address is not an artwork number", "abc", () => Response.json(billy)],
])("the site-wide preview is kept when %s", async (_, id, api) => {
    const { result, fetchImpl } = preview(id, api)
    const response = await result
    expect(response.status).toBe(200)
    expect(await response.text()).toBe(indexHtml)
    if (id === "abc") expect(fetchImpl).not.toHaveBeenCalled()
})

test("a missing page is reported instead of an empty answer", async () => {
    const response = await handlePreview(request("5"), {
        fetchImpl: async () => Response.json(billy),
        readIndex: async () => null,
    })
    expect(response.status).toBe(502)
})
