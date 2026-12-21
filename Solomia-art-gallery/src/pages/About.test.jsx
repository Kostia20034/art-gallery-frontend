import { afterEach, expect, test } from "vitest"
import { cleanup, render, screen } from "@testing-library/react"
import { MemoryRouter } from "react-router-dom"
import About from "./About"
import { aboutIsReady } from "../about"

const filled = {
    heading: "About Solomia",
    photo: "/solomia.jpg",
    photoAlt: "Solomia in her studio",
    paragraphs: ["I paint every day.", "I live by the sea."],
    links: [{ label: "Instagram", url: "https://instagram.com/example" }],
}
const empty = { ...filled, photo: "", paragraphs: [], links: [] }

const show = (content, isAdmin = false) =>
    render(<MemoryRouter><About content={content} isAdmin={isAdmin} /></MemoryRouter>)

afterEach(cleanup)

test("the about page shows the text, photo, links and a way to get in touch", () => {
    show(filled)
    expect(screen.getByRole("heading", { name: "About Solomia" })).toBeTruthy()
    expect(screen.getByText("I live by the sea.")).toBeTruthy()
    expect(screen.getByAltText("Solomia in her studio")).toBeTruthy()
    expect(screen.getByRole("link", { name: "Instagram" }).getAttribute("href")).toBe("https://instagram.com/example")
    expect(screen.getByRole("link", { name: "Get in touch" }).getAttribute("href")).toBe("/contact")
    expect(screen.queryByRole("note")).toBeNull()
    expect(document.title).toBe("About · Solomia's Gallery")
})

test("an about page without text says it is a draft", () => {
    show(empty)
    expect(screen.getByRole("note").textContent).toMatch(/src\/about\.js/)
    expect(screen.queryByRole("img")).toBeNull()
})

test("the admin gets no contact button on the about page", () => {
    show(filled, true)
    expect(screen.queryByRole("link", { name: "Get in touch" })).toBeNull()
})

test("the about page only counts as ready once it has real text", () => {
    expect(aboutIsReady(empty)).toBe(false)
    expect(aboutIsReady({ ...empty, paragraphs: ["  "] })).toBe(false)
    expect(aboutIsReady(filled)).toBe(true)
})
