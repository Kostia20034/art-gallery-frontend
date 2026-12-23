// The admin's page for writing the About text and choosing a photo
import { useState } from "react"
import { Link } from "react-router-dom"
import { toast } from "react-hot-toast"
import API_URL from "../config"
import { readError, uploadImage } from "../api"

const MAX_TEXT = 5000

// The admin's form for the About page. page is the saved page, or undefined
// while it loads; onSaved receives the page after a successful save.
function AboutEditor({ page, token, onSaved }) {
    if (page === undefined) return <p className="py-20 text-center text-stone-400">Loading…</p>
    if (page === null) {
        return <p role="alert" className="py-20 text-center text-stone-300">Cannot load the About page. Reload to try again.</p>
    }
    // A fresh form for each saved version, so it starts from what is saved
    return <AboutForm key={`${page.text}#${page.photoUrl}`} page={page} token={token} onSaved={onSaved} />
}

// The form itself. Nothing is changed for visitors until Save is pressed.
function AboutForm({ page, token, onSaved }) {
    const [text, setText] = useState(page.text)
    const [photoUrl, setPhotoUrl] = useState(page.photoUrl)
    const [uploading, setUploading] = useState(false)
    const [saving, setSaving] = useState(false)
    const [status, setStatus] = useState({ kind: "", message: "" })

    // Save can only be pressed when something is different from the saved version
    const changed = text !== page.text || photoUrl !== page.photoUrl

    // Runs when a photo is chosen: uploads it and shows it in the form
    const handlePhoto = async (event) => {
        const file = event.target.files[0]
        event.target.value = "" // lets the same file be picked again
        if (!file) return
        setUploading(true)
        setStatus({ kind: "", message: "" })
        try {
            setPhotoUrl(await uploadImage(file, token))
            setStatus({ kind: "info", message: "Photo uploaded. Press Save to show it on the page." })
        } catch (error) {
            setStatus({ kind: "error", message: error.message })
        } finally {
            setUploading(false)
        }
    }

    // Runs when Save is pressed: sends the text and photo address to the server
    const handleSubmit = async (event) => {
        event.preventDefault()
        setSaving(true)
        setStatus({ kind: "", message: "" })
        try {
            const response = await fetch(`${API_URL}/api/v1/about`, {
                method: "PUT",
                headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
                body: JSON.stringify({ text, photoUrl }),
            })
            if (!response.ok) {
                const fallback = response.status === 401 || response.status === 403
                    ? "The server refused the save. Try logging in again."
                    : `Saving failed (error ${response.status}). Please try again.`
                setStatus({ kind: "error", message: await readError(response, fallback) })
                return
            }
            toast.success("About page saved.")
            onSaved(await response.json())
        } catch {
            setStatus({ kind: "error", message: "Cannot reach the gallery. Your text is still here; try again." })
        } finally {
            setSaving(false)
        }
    }

    return (
        <form onSubmit={handleSubmit} className="mx-auto max-w-3xl py-6">
            <div className="mb-8 flex flex-wrap items-end justify-between gap-4 border-b border-stone-800 pb-6">
                <div>
                    <h1 className="text-4xl font-medium tracking-tight text-white">Edit the About page</h1>
                    <p className="mt-1 text-sm text-stone-400">Visitors see the page once it has some text.</p>
                </div>
                <div className="flex gap-4 text-sm">
                    <Link to="/about" className="text-stone-300 underline underline-offset-4 hover:text-white">View the page</Link>
                    <Link to="/admin" className="text-stone-300 underline underline-offset-4 hover:text-white">Back to dashboard</Link>
                </div>
            </div>

            <label htmlFor="about-text" className="block text-sm font-medium text-stone-200">Text</label>
            <p className="mt-1 mb-2 text-xs text-stone-400">Leave an empty line between paragraphs.</p>
            <textarea
                id="about-text"
                value={text}
                maxLength={MAX_TEXT}
                onChange={(event) => setText(event.target.value)}
                rows={12}
                placeholder="Who you are, what you make, and what inspires you…"
                className="field resize-y"
            />
            <p className="mt-1 text-right text-xs text-stone-400">{text.length} / {MAX_TEXT}</p>

            <p className="mt-6 text-sm font-medium text-stone-200">Photo</p>
            <div className="mt-2 flex flex-wrap items-start gap-6">
                {photoUrl ? (
                    <img src={photoUrl} alt="About page photo" className="h-40 w-32 rounded-lg object-cover" />
                ) : (
                    <div className="flex h-40 w-32 items-center justify-center rounded-lg border border-dashed border-stone-700 text-xs text-stone-400">No photo</div>
                )}
                <div className="space-y-3">
                    <label className="block">
                        <span className="sr-only">Upload a photo</span>
                        <input
                            type="file"
                            accept="image/*"
                            aria-label="Upload a photo"
                            onChange={handlePhoto}
                            disabled={uploading || saving}
                            className="text-sm text-stone-300 file:mr-4 file:cursor-pointer file:rounded-md file:border-0 file:bg-stone-800 file:px-3 file:py-1.5 file:font-medium file:text-white hover:file:bg-stone-700"
                        />
                    </label>
                    {uploading && <p className="text-xs text-stone-300">Uploading…</p>}
                    {photoUrl && (
                        <button
                            type="button"
                            onClick={() => setPhotoUrl("")}
                            className="text-sm text-stone-300 underline underline-offset-4 hover:text-white"
                        >
                            Remove photo
                        </button>
                    )}
                    <p className="text-xs text-stone-400">JPEG, PNG, WebP or GIF, up to 10 MB.</p>
                </div>
            </div>

            <div className="mt-8 flex flex-wrap items-center gap-4">
                <button
                    type="submit"
                    disabled={saving || uploading || !changed}
                    className="btn-primary"
                >
                    {saving ? "Saving…" : "Save"}
                </button>
                {!changed && !status.message && <p className="text-sm text-stone-400">No unsaved changes.</p>}
                {status.message && (
                    <p role={status.kind === "error" ? "alert" : "status"} className={`text-sm ${status.kind === "error" ? "text-rose-400" : "text-stone-200"}`}>
                        {status.message}
                    </p>
                )}
            </div>
        </form>
    )
}

export default AboutEditor
