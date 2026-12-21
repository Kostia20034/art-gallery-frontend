import { handlePreview } from "./_preview.js"

// vercel.json sends /artwork/:id here, as /api/artwork-preview?id=:id
export function GET(request) {
    return handlePreview(request)
}

export const HEAD = GET
