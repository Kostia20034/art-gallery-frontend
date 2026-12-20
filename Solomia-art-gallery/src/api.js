// Turns a failed response into a message we can show. The body may be empty or
// not JSON (Spring Security sends an empty 403), so never assume it parses.
export async function readError(response, fallback) {
    const data = await response.json().catch(() => null)
    return data?.message || data?.error || fallback
}
