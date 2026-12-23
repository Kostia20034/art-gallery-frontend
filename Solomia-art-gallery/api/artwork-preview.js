// Gives shared artwork links a preview with that artwork's title and picture.
// The work is done in _preview.js.
import { handlePreview } from "./_preview.js"

// vercel.json sends /artwork/:id here, as /api/artwork-preview?id=:id
export function GET(request) {
    return handlePreview(request)
}

// Some apps first ask only whether the page exists; answer them the same way
export const HEAD = GET
