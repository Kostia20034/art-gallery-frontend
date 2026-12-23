// Automatic checks of the whole site. Each test opens a page the way a person
// would, clicks and types, and checks what appears on screen. The server is
// replaced by a stand-in, so the tests never touch real artworks or messages.
import { afterEach, beforeEach, expect, test, vi } from "vitest"
import { cleanup, render, screen, waitFor } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { toast } from "react-hot-toast"
import App from "./App"

// Two made-up artworks, and short ways to build the server's answers
const cat = { id: 2, title: "Rivers", description: "A cat", imageUrl: "b.jpg", category: "STILL_LIFE", featured: true }
const art = { id: 1, title: "Chaos", description: "Collage", imageUrl: "a.jpg", category: "ABSTRACT", featured: false }
const json = (body, status = 200) => new Response(JSON.stringify(body), { status })
const empty = (status) => new Response(null, { status })
// A made-up login token that is valid for an hour unless told otherwise
const token = (role, secondsLeft = 3600) =>
    `x.${btoa(JSON.stringify({ role, exp: Math.floor(Date.now() / 1000) + secondsLeft }))}.x`

// The whole collection, filtered like the API does
const everyArtwork = (category) => json([art, cat].filter(item => !category || item.category === category))

// answer(method, path) returns the response for anything but the artwork lists;
// list(category) answers the gallery's request for every artwork
const open = (path, answer = () => empty(500), list = everyArtwork) => {
    window.history.pushState({}, "", path)
    vi.stubGlobal("fetch", vi.fn(async (url, options = {}) => {
        const { pathname, searchParams } = new URL(url)
        const method = options.method || "GET"
        if (method === "GET" && pathname === "/api/v1/artworks/all") return list(searchParams.get("category"))
        // The admin list still comes in pages
        if (method === "GET" && pathname === "/api/v1/artworks") return json({ content: [art], totalPages: 1 })
        if (pathname === "/api/v1/artworks/featured") return json([])
        return answer(method, pathname)
    }))
    render(<App />)
}

// Before each test: start clean, and fill in what the test browser lacks
beforeEach(() => {
    localStorage.clear()
    window.scrollTo = () => {}
    Element.prototype.scrollIntoView = vi.fn()
    // jsdom has no dialog methods
    HTMLDialogElement.prototype.showModal = function () { this.open = true }
    HTMLDialogElement.prototype.close = function () { this.open = false }
    vi.spyOn(console, "error").mockImplementation(() => {})
})

// After each test: remove everything, so tests cannot affect each other
afterEach(() => {
    cleanup()
    toast.remove()
    vi.unstubAllGlobals()
    vi.restoreAllMocks()
})

test("visitors see the gallery without logging in", async () => {
    open("/")
    expect(await screen.findByRole("heading", { name: "Chaos" })).toBeTruthy()
    expect(screen.queryByRole("link", { name: /log ?in/i })).toBeNull()
    expect(screen.queryByRole("button", { name: "Logout" })).toBeNull()
})

test("visitors who open /admin are sent to login", async () => {
    open("/admin")
    expect(await screen.findByPlaceholderText("you@example.com")).toBeTruthy()
    expect(window.location.pathname).toBe("/login")
})

test("an expired session counts as logged out", async () => {
    localStorage.setItem("token", token("ROLE_ADMIN", -10))
    open("/")
    expect(await screen.findByRole("link", { name: "Contact" })).toBeTruthy()
    expect(screen.queryByRole("link", { name: "Admin" })).toBeNull()
    expect(screen.queryByRole("button", { name: "Logout" })).toBeNull()
})

// Fills in the login form and presses the button
const signIn = async () => {
    await userEvent.type(screen.getByPlaceholderText("you@example.com"), "a@example.com")
    await userEvent.type(screen.getByPlaceholderText("••••••••"), "secret1")
    await userEvent.click(screen.getByRole("button", { name: "Log in" }))
}

test("the login page is for the admin only, with no sign-up", async () => {
    open("/login")
    expect(await screen.findByRole("heading", { name: "Admin login" })).toBeTruthy()
    expect(screen.getByLabelText("Email")).toBeTruthy()
    expect(screen.getByLabelText("Password")).toBeTruthy()
    expect(screen.queryByText(/register|create account|don't have an account/i)).toBeNull()
})

test("a wrong password shows the server's message on the page", async () => {
    open("/login", () => json({ message: "Invalid email or password" }, 401))
    await signIn()
    expect((await screen.findByRole("alert")).textContent).toBe("Invalid email or password")
    // typing again clears it
    await userEvent.type(screen.getByLabelText("Password"), "2")
    expect(screen.queryByRole("alert")).toBeNull()
})

test("an empty login form is stopped before it is sent", async () => {
    open("/login")
    await userEvent.click(await screen.findByRole("button", { name: "Log in" }))
    expect((await screen.findByRole("alert")).textContent).toBe("Enter your email and password.")
    expect(fetch.mock.calls.some(([, options]) => options?.method === "POST")).toBe(false)
})

test("the login button shows it is working and cannot be pressed twice", async () => {
    let reply
    open("/login", () => new Promise(resolve => { reply = resolve }))
    await signIn()
    const button = await screen.findByRole("button", { name: /Signing in/ })
    expect(button.disabled).toBe(true)
    reply(json({ message: "Invalid email or password" }, 401))
    expect(await screen.findByRole("alert")).toBeTruthy()
    expect(screen.getByRole("button", { name: "Log in" }).disabled).toBe(false)
})

test("login explains when the server is down or unreachable", async () => {
    open("/login", () => empty(502))
    await signIn()
    expect((await screen.findByRole("alert")).textContent).toMatch(/server had a problem/)

    cleanup()
    open("/login", () => { throw new TypeError("Failed to fetch") })
    await signIn()
    expect((await screen.findByRole("alert")).textContent).toMatch(/Cannot reach the server/)
})

test("a wrong password shows a clear message even when the reply is empty", async () => {
    open("/login", () => empty(403))
    await signIn()
    expect(await screen.findByText("Invalid email or password")).toBeTruthy()
})

test("an admin lands on the dashboard after login", async () => {
    open("/login", () => json({ token: token("ROLE_ADMIN") }))
    await signIn()
    expect(await screen.findByText("Admin dashboard")).toBeTruthy()
    expect(await screen.findByText("Welcome back")).toBeTruthy()
})

test("a missing artwork shows a not found page", async () => {
    open("/artwork/99999", () => new Response("ArtWork not found", { status: 404 }))
    expect(await screen.findByText("Artwork not found")).toBeTruthy()
})

test("a server failure is not reported as a missing artwork", async () => {
    open("/artwork/1", () => empty(500))
    expect(await screen.findByText("Could not load this artwork")).toBeTruthy()
})

test("an unknown address shows a not found page", async () => {
    open("/nope")
    expect(await screen.findByText("Page not found")).toBeTruthy()
})

test("a refused save shows the reason and keeps the form open", async () => {
    localStorage.setItem("token", token("ROLE_ADMIN"))
    open("/admin", () => json({ message: "Description too long" }, 400))
    await userEvent.click(await screen.findByRole("button", { name: "Edit" }))
    await userEvent.click(screen.getByRole("button", { name: "Save changes" }))
    expect(await screen.findByText("Description too long")).toBeTruthy()
    expect(screen.queryByText("Artwork updated")).toBeNull()
    expect(screen.getByRole("button", { name: "Save changes" })).toBeTruthy()
})

test("an empty description is stopped before it is sent", async () => {
    localStorage.setItem("token", token("ROLE_ADMIN"))
    open("/admin")
    await userEvent.click(await screen.findByRole("button", { name: "Edit" }))
    await userEvent.clear(screen.getByDisplayValue("Collage"))
    await userEvent.click(screen.getByRole("button", { name: "Save changes" }))
    expect(await screen.findByText(/Please fill in Title/)).toBeTruthy()
    expect(fetch.mock.calls.some(([, options]) => options?.method === "PUT")).toBe(false)
})

test("a refused delete is not reported as a success", async () => {
    localStorage.setItem("token", token("ROLE_ADMIN"))
    vi.stubGlobal("confirm", () => true)
    open("/admin", () => empty(403))
    await userEvent.click(await screen.findByRole("button", { name: "Delete" }))
    await waitFor(() => expect(screen.getByText(/server refused the request/)).toBeTruthy())
    expect(screen.queryByText("Artwork deleted")).toBeNull()
})

// A server that knows both artworks
const artworkApi = (method, path) => json(path.endsWith("/2") ? cat : art)

test("the category filter shows matching art and survives Back", async () => {
    open("/", artworkApi)
    await userEvent.click(screen.getByRole("button", { name: "Still Life" }))
    await userEvent.click(await screen.findByRole("heading", { name: "Rivers" }))
    await userEvent.click(await screen.findByRole("link", { name: /Back to Gallery/ }))
    expect(window.location.search).toBe("?category=STILL_LIFE")
    expect(Element.prototype.scrollIntoView).toHaveBeenCalled()
    expect(await screen.findByRole("heading", { name: "Rivers" })).toBeTruthy()
})

test("an empty category offers a way back to everything", async () => {
    open("/?category=ANIMALS", artworkApi)
    await userEvent.click(await screen.findByRole("button", { name: "Show all artworks" }))
    expect(await screen.findByRole("heading", { name: "Chaos" })).toBeTruthy()
})

test("a gallery that fails to load can be retried", async () => {
    let calls = 0
    open("/?category=STILL_LIFE", undefined, (category) => (++calls === 1 ? empty(500) : everyArtwork(category)))
    await userEvent.click(await screen.findByRole("button", { name: "Try again" }))
    expect(await screen.findByRole("heading", { name: "Rivers" })).toBeTruthy()
})

test("only featured pieces are labelled as featured", async () => {
    open("/artwork/1", artworkApi)
    await screen.findByRole("heading", { name: "Chaos" })
    expect(screen.queryByText("Featured artwork")).toBeNull()
    await userEvent.click(await screen.findByRole("link", { name: "Next: Rivers" }))
    expect(await screen.findByText("Featured artwork")).toBeTruthy()
})

test("arrow keys move between artworks, except while zoomed in", async () => {
    open("/artwork/1", artworkApi)
    await screen.findByRole("link", { name: "Next: Rivers" })
    await userEvent.click(await screen.findByRole("button", { name: "View Chaos full size" }))
    await userEvent.keyboard("{ArrowRight}")
    expect(window.location.pathname).toBe("/artwork/1")
    await userEvent.click(screen.getByRole("button", { name: "Close" }))
    await userEvent.keyboard("{ArrowRight}")
    expect(await screen.findByRole("heading", { name: "Rivers" })).toBeTruthy()
})

test("the gallery shows every artwork at once, with no pages", async () => {
    open("/")
    expect(await screen.findByRole("heading", { name: "Chaos" })).toBeTruthy()
    expect(screen.getByRole("heading", { name: "Rivers" })).toBeTruthy()
    expect(screen.queryByRole("button", { name: /Next/ })).toBeNull()
    expect(fetch.mock.calls.some(([url]) => url.includes("/artworks/all?") || url.includes("/category/"))).toBe(false)
})

test("gallery pictures load only when they come near the screen", async () => {
    open("/")
    await screen.findByRole("heading", { name: "Chaos" })
    const pictures = document.querySelectorAll("#collection img")
    expect(pictures.length).toBe(2)
    pictures.forEach(picture => expect(picture.getAttribute("loading")).toBe("lazy"))
})

test("an old link with a page number still opens the filtered gallery", async () => {
    open("/?category=STILL_LIFE&page=2")
    expect(await screen.findByRole("heading", { name: "Rivers" })).toBeTruthy()
    expect(screen.queryByRole("heading", { name: "Chaos" })).toBeNull()
    await waitFor(() => expect(window.location.search).toBe("?category=STILL_LIFE"))
})

test("an artwork page names the piece in the browser tab", async () => {
    open("/artwork/1", artworkApi)
    await screen.findByRole("heading", { name: "Chaos" })
    expect(document.title).toBe("Chaos · Solomiia's Gallery")
    await userEvent.click(screen.getByRole("link", { name: /Back to Gallery/ }))
    await screen.findByRole("heading", { name: "Collection" })
    expect(document.title).toBe("Solomiia's Gallery")
})

test("a missing artwork says so in the browser tab", async () => {
    open("/artwork/99999", () => new Response("ArtWork not found", { status: 404 }))
    await screen.findByText("Artwork not found")
    expect(document.title).toBe("Artwork not found · Solomiia's Gallery")
})

// Fills in the contact form and presses the button
const sendMessage = async () => {
    await userEvent.type(screen.getByLabelText("Name"), "Mina")
    await userEvent.type(screen.getByPlaceholderText("you@example.com"), "mina@example.com")
    await userEvent.type(screen.getByLabelText("Message"), "Hello")
    await userEvent.click(screen.getByRole("button", { name: "Send message" }))
}

test("the contact form confirms a sent message and clears itself", async () => {
    open("/contact", () => json({}, 201))
    await sendMessage()
    expect(await screen.findByText("Your message has been sent.")).toBeTruthy()
    expect(screen.getByLabelText("Message").value).toBe("")
})

test("the contact form explains a refusal and keeps the text", async () => {
    open("/contact", () => json({ message: "Invalid email format" }, 400))
    await sendMessage()
    expect(await screen.findByText("Invalid email format")).toBeTruthy()
    expect(screen.getByLabelText("Message").value).toBe("Hello")
})

test("visitors can ask about a piece with the message already started", async () => {
    open("/artwork/1", artworkApi)
    await userEvent.click(await screen.findByRole("link", { name: "Ask about this piece" }))
    expect(window.location.pathname + window.location.search).toBe("/contact?artwork=1")
    await waitFor(() => expect(screen.getByLabelText("Message").value)
        .toBe(`Hi Solomiia, I'm interested in "Chaos" (${window.location.origin}/artwork/1).`))
    expect(screen.getByText("Asking about")).toBeTruthy()
})

test("a shared contact link starts the message about that piece", async () => {
    open("/contact?artwork=2", artworkApi)
    await waitFor(() => expect(screen.getByLabelText("Message").value).toContain('"Rivers"'))
})

test("a stray space in a saved title stays out of the message", async () => {
    open("/contact?artwork=5", () => json({ ...art, id: 5, title: "Billie " }))
    await waitFor(() => expect(screen.getByLabelText("Message").value).toContain('"Billie" ('))
})

test("a contact link to a missing piece leaves the message empty", async () => {
    open("/contact?artwork=99999", () => new Response("ArtWork not found", { status: 404 }))
    await screen.findByRole("heading", { name: "Contact the gallery" })
    await waitFor(() => expect(fetch.mock.calls.some(([url]) => url.endsWith("/artworks/99999"))).toBe(true))
    expect(screen.getByLabelText("Message").value).toBe("")
    expect(screen.queryByText("Asking about")).toBeNull()
})

test("the admin does not get the ask button", async () => {
    localStorage.setItem("token", token("ROLE_ADMIN"))
    open("/artwork/1", artworkApi)
    await screen.findByRole("heading", { name: "Chaos" })
    expect(screen.queryByRole("link", { name: "Ask about this piece" })).toBeNull()
})

test("the admin list loads again after a save", async () => {
    localStorage.setItem("token", token("ROLE_ADMIN"))
    open("/admin", () => json(art))
    const lists = () => fetch.mock.calls.filter(([url, options]) => !options && url.includes("size=10")).length
    await userEvent.click(await screen.findByRole("button", { name: "Edit" }))
    const before = lists()
    await userEvent.click(screen.getByRole("button", { name: "Save changes" }))
    expect(await screen.findByText("Artwork updated")).toBeTruthy()
    await waitFor(() => expect(lists()).toBe(before + 1))
})

// About page: answers GET /api/v1/about with the saved page, and keeps what
// the admin saves or uploads, like the API does
const aboutApi = (saved = { text: "", photoUrl: "" }) => (method, path) => {
    if (path === "/api/v1/about" && method === "GET") return json(saved)
    if (path === "/api/v1/about" && method === "PUT") {
        const body = JSON.parse(fetch.mock.calls.at(-1)[1].body)
        saved = { text: body.text.trim(), photoUrl: body.photoUrl }
        return json(saved)
    }
    if (path === "/api/v1/images/upload") return json({ url: "https://example.com/me.jpg" })
    return empty(500)
}

// Every time the page was saved
const aboutSaves = () => fetch.mock.calls.filter(([, options]) => options?.method === "PUT")

test("visitors get no About page until it has text", async () => {
    open("/about", aboutApi())
    expect(await screen.findByRole("heading", { name: "Page not found" })).toBeTruthy()
    expect(screen.queryByRole("link", { name: "About" })).toBeNull()
})

test("the navbar links to the about page once it has text", async () => {
    open("/", aboutApi({ text: "I paint every day.\n\nI live by the sea.", photoUrl: "https://example.com/me.jpg" }))
    await userEvent.click(await screen.findByRole("link", { name: "About" }))
    expect(await screen.findByRole("heading", { name: "About me" })).toBeTruthy()
    expect(screen.getByText("I live by the sea.")).toBeTruthy()
    expect(screen.getByAltText("Solomiia").getAttribute("src")).toBe("https://example.com/me.jpg")
    expect(screen.getByRole("link", { name: "Get in touch" })).toBeTruthy()
    expect(window.location.pathname).toBe("/about")
    expect(document.title).toBe("About · Solomiia's Gallery")
})

test("only the admin can open the About editor", async () => {
    open("/admin/about", aboutApi())
    expect(await screen.findByRole("heading", { name: "Admin login" })).toBeTruthy()
    expect(window.location.pathname).toBe("/login")
})

test("the admin writes the About page, adds a photo and visitors' page shows it", async () => {
    localStorage.setItem("token", token("ROLE_ADMIN"))
    open("/admin", aboutApi())
    await userEvent.click(await screen.findByRole("link", { name: "About page" }))

    await userEvent.type(await screen.findByLabelText("Text"), "I paint every day.{Enter}{Enter}I live by the sea.")
    const photo = new File(["x"], "me.jpg", { type: "image/jpeg" })
    await userEvent.upload(screen.getByLabelText("Upload a photo"), photo)
    expect(await screen.findByText("Photo uploaded. Press Save to show it on the page.")).toBeTruthy()

    await userEvent.click(screen.getByRole("button", { name: "Save" }))
    expect(await screen.findByText("About page saved.")).toBeTruthy()
    expect(JSON.parse(aboutSaves()[0][1].body)).toEqual({
        text: "I paint every day.\n\nI live by the sea.",
        photoUrl: "https://example.com/me.jpg",
    })
    expect(screen.getByText("No unsaved changes.")).toBeTruthy()

    await userEvent.click(screen.getByRole("link", { name: "View the page" }))
    expect(await screen.findByText("I live by the sea.")).toBeTruthy()
    expect(screen.getByRole("note").textContent).toBe("This is what visitors see.")
})

test("the admin sees an empty About page with a way to fill it in", async () => {
    localStorage.setItem("token", token("ROLE_ADMIN"))
    open("/about", aboutApi())
    expect(await screen.findByText("This page has no text yet, so visitors cannot see it.")).toBeTruthy()
    expect(screen.getByRole("link", { name: "Edit the About page" }).getAttribute("href")).toBe("/admin/about")
})

test("a refused About save explains why and keeps the text", async () => {
    localStorage.setItem("token", token("ROLE_ADMIN"))
    open("/admin/about", (method, path) =>
        method === "PUT" ? json({ message: "Text must be 5000 characters or fewer" }, 400) : aboutApi()(method, path))
    await userEvent.type(await screen.findByLabelText("Text"), "Hello")
    await userEvent.click(screen.getByRole("button", { name: "Save" }))
    expect((await screen.findByRole("alert")).textContent).toBe("Text must be 5000 characters or fewer")
    expect(screen.getByLabelText("Text").value).toBe("Hello")
})

test("a photo that is not an image is refused before upload", async () => {
    localStorage.setItem("token", token("ROLE_ADMIN"))
    open("/admin/about", aboutApi())
    const notAPicture = new File(["x"], "notes.pdf", { type: "application/pdf" })
    await userEvent.upload(await screen.findByLabelText("Upload a photo"), notAPicture, { applyAccept: false })
    expect((await screen.findByRole("alert")).textContent).toBe("Only image files are allowed.")
    expect(fetch.mock.calls.some(([url]) => url.includes("/images/upload"))).toBe(false)
})

test("the admin can remove the About photo", async () => {
    localStorage.setItem("token", token("ROLE_ADMIN"))
    open("/admin/about", aboutApi({ text: "Hi", photoUrl: "https://example.com/me.jpg" }))
    await userEvent.click(await screen.findByRole("button", { name: "Remove photo" }))
    expect(screen.getByText("No photo")).toBeTruthy()
    await userEvent.click(screen.getByRole("button", { name: "Save" }))
    await screen.findByText("About page saved.")
    expect(JSON.parse(aboutSaves()[0][1].body).photoUrl).toBe("")
})
