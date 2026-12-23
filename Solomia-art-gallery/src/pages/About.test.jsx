// Checks how the About text is split into paragraphs
import { expect, test } from "vitest"
import { aboutParagraphs } from "../api"

test("About text splits into paragraphs at blank lines", () => {
    expect(aboutParagraphs("One\n\nTwo\n  \nThree")).toEqual(["One", "Two", "Three"])
    expect(aboutParagraphs("Line one\nstill one")).toEqual(["Line one\nstill one"])
})

test("About text with only spaces has no paragraphs", () => {
    expect(aboutParagraphs("  \n\n ")).toEqual([])
    expect(aboutParagraphs(undefined)).toEqual([])
})
