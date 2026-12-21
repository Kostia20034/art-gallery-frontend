// Everything the About page says. Edit this file to change it; no other code
// needs to change.
//
// Until "paragraphs" has some text, the About page and its navbar link stay
// hidden on the live site. With "npm run dev" the page always shows, with a
// note saying what is still missing.
const about = {
    heading: "About Solomia",

    // A photo of Solomia or of her at work. Put the file in the "public" folder,
    // for example public/solomia.jpg, and write "/solomia.jpg" here.
    // Leave it "" for a page without a photo.
    photo: "",
    photoAlt: "Solomia in her studio",

    // One string per paragraph, in Solomia's own words.
    paragraphs: [],

    // Optional links shown under the text, for example
    // { label: "Instagram", url: "https://instagram.com/..." }
    links: [],
}

// The page is ready to go live once it has some text
export const aboutIsReady = (content) =>
    content.paragraphs.some(paragraph => paragraph.trim() !== "")

export default about
