// Small helpers shared by several pages, mostly for talking to the server
import API_URL from "./config"

// Turns a failed response into a message we can show. The body may be empty or
// not JSON (Spring Security sends an empty 403), so never assume it parses.
export async function readError(response, fallback) {
    const data = await response.json().catch(() => null)
    return data?.message || data?.error || fallback
}

const IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp", "image/gif"]

// Uploads a picture and returns its address. Throws an Error with a message to show.
export async function uploadImage(file, token) {
    if (!IMAGE_TYPES.includes(file.type)) throw new Error("Only image files are allowed.")
    if (file.size > 10 * 1024 * 1024) throw new Error("Image must be 10MB or smaller.")

    const formData = new FormData()
    formData.append("file", file)

    // Give up after 20 seconds instead of waiting forever
    const controller = new AbortController()
    const timeoutId = window.setTimeout(() => controller.abort(), 20000)
    try {
        const response = await fetch(`${API_URL}/api/v1/images/upload`, {
            method: "POST",
            headers: { Authorization: `Bearer ${token}` }, // the browser sets Content-Type for FormData
            body: formData,
            signal: controller.signal,
        })
        if (!response.ok) throw new Error(await readError(response, "Upload failed. Please try again."))
        return (await response.json()).url
    } catch (error) {
        if (error.name === "AbortError") throw new Error("Upload timed out. Please try again.", { cause: error })
        if (error instanceof TypeError) throw new Error("Cannot reach the gallery. Please try again.", { cause: error })
        throw error
    } finally {
        window.clearTimeout(timeoutId)
    }
}

// The About page's text is split into paragraphs at blank lines
export const aboutParagraphs = (text = "") =>
    text.split(/\n\s*\n/).map(paragraph => paragraph.trim()).filter(Boolean)
