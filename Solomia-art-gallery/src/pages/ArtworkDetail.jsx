// The page of a single artwork: a large picture, its story, a full-size view and
// links to the previous and next piece
import { useState, useEffect, useRef } from "react"
import { Link, useLocation, useNavigate, useParams } from "react-router-dom"
import { motion } from "framer-motion"
import API_URL from "../config"
import { categoryLabel } from "../categories"
import { ArrowLeft, ArrowRight } from "../icons"
import NotFound from "./NotFound"

const SITE_TITLE = "Solomiia's Gallery"

function ArtworkDetail({ isAdmin = false }) {
    const { id } = useParams()
    const navigate = useNavigate()
    const { state } = useLocation()
    const [result, setResult] = useState(null)
    const [collection, setCollection] = useState([])
    const zoomRef = useRef(null)

    // Load the artwork whose number is in the address, e.g. /artwork/5
    useEffect(() => {
        let active = true
        const loadArtwork = async () => {
            try {
                const response = await fetch(`${API_URL}/api/v1/artworks/${id}`)
                const artwork = response.ok ? await response.json() : null
                if (active) setResult({ id, artwork, failed: response.status >= 500 })
            } catch (error) {
                console.error("Error loading artwork", error)
                if (active) setResult({ id, artwork: null, failed: true })
            }
        }

        window.scrollTo(0, 0)
        loadArtwork()
        return () => { active = false }
    }, [id])

    // Used only for previous/next, in the same order as the gallery. Without it
    // the page still works, just without those links.
    useEffect(() => {
        let active = true
        fetch(`${API_URL}/api/v1/artworks/all`)
            .then(response => (response.ok ? response.json() : []))
            .then(data => active && setCollection(Array.isArray(data) ? data : []))
            .catch(error => console.error("Error loading the collection", error))
        return () => { active = false }
    }, [])

    const index = collection.findIndex(item => String(item.id) === id)
    const previous = index > 0 ? collection[index - 1] : null
    const next = index >= 0 ? collection[index + 1] : null

    // The left and right arrow keys also move between artworks, except in the
    // full-size view or as part of a browser shortcut such as Alt+Left
    useEffect(() => {
        const onKeyDown = (event) => {
            if (zoomRef.current?.open || event.altKey || event.ctrlKey || event.metaKey) return
            const target = { ArrowLeft: previous, ArrowRight: next }[event.key]
            if (target) navigate(`/artwork/${target.id}`, { state })
        }
        window.addEventListener("keydown", onKeyDown)
        return () => window.removeEventListener("keydown", onKeyDown)
    }, [previous, next, navigate, state])

    // The tab shows the piece, e.g. "Billy · Solomiia's Gallery". Link previews
    // get the same title from api/artwork-preview.js, since crawlers skip this code.
    const loaded = result?.id === id
    const pageTitle = !loaded || result.failed ? SITE_TITLE
        : result.artwork ? `${result.artwork.title} · ${SITE_TITLE}`
        : `Artwork not found · ${SITE_TITLE}`
    useEffect(() => { document.title = pageTitle }, [pageTitle])
    useEffect(() => () => { document.title = SITE_TITLE }, [])

    // Still loading: show grey shapes where the picture and title will appear
    if (!loaded) return (
        <div role="status" aria-label="Loading artwork" className="mx-auto grid max-w-6xl animate-pulse grid-cols-1 gap-10 pt-12 lg:grid-cols-2">
            <div className="h-[70vh] rounded-lg bg-stone-800" />
            <div className="h-10 w-1/2 rounded bg-stone-800" />
        </div>
    )

    const { artwork, failed } = result

    if (failed) return (
        <NotFound
            title="Could not load this artwork"
            message="The gallery server did not respond. Please try again in a moment."
        />
    )

    if (!artwork) return (
        <NotFound
            title="Artwork not found"
            message="This piece does not exist or is no longer in the collection."
        />
    )

    return (
        <div className="mx-auto max-w-6xl">
            <Link to={state?.from || "/"} state={{ toCollection: true }} className="mb-6 inline-flex items-center gap-2 text-stone-400 transition-colors hover:text-white">
                <ArrowLeft /> Back to Gallery
            </Link>

            <motion.div
                key={artwork.id}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.4, ease: "easeOut" }}
                className="grid grid-cols-1 items-center gap-10 lg:grid-cols-2"
            >
                {/* The picture; clicking it opens the full-size view */}
                <button
                    onClick={() => zoomRef.current.showModal()}
                    aria-label={`View ${artwork.title} full size`}
                    className="mx-auto cursor-zoom-in"
                >
                    <img src={artwork.imageUrl} alt={artwork.title} className="max-h-[75vh] rounded-lg" />
                </button>

                {/* Title, category and description */}
                <div>
                    {artwork.featured && <p className="mb-2 text-stone-400">Featured artwork</p>}
                    <h1 className="text-4xl font-medium tracking-tight text-white">{artwork.title}</h1>
                    <Link
                        to={`/?category=${artwork.category}`}
                        state={{ toCollection: true }}
                        className="mt-2 inline-block text-stone-400 underline-offset-4 transition-colors hover:text-white hover:underline"
                    >
                        {categoryLabel(artwork.category)}
                    </Link>
                    <p className="mt-6 max-w-prose whitespace-pre-line text-lg leading-relaxed text-stone-300">
                        {artwork.description || "No description available for this piece yet."}
                    </p>
                    {/* The admin has no contact page, so no button either */}
                    {!isAdmin && (
                        <Link
                            to={`/contact?artwork=${artwork.id}`}
                            className="btn-primary mt-8"
                        >
                            Ask about this piece
                        </Link>
                    )}
                </div>
            </motion.div>

            {/* Previous and next piece */}
            <nav aria-label="More artworks" className="mt-12 flex justify-between gap-6 border-t border-stone-800 pt-6 text-stone-300">
                {previous
                    ? <Link to={`/artwork/${previous.id}`} state={state} aria-label={`Previous: ${previous.title}`} className="inline-flex items-center gap-2 transition-colors hover:text-white"><ArrowLeft /> {previous.title}</Link>
                    : <span />}
                {next && <Link to={`/artwork/${next.id}`} state={state} aria-label={`Next: ${next.title}`} className="inline-flex items-center gap-2 text-right transition-colors hover:text-white">{next.title} <ArrowRight /></Link>}
            </nav>

            {/* Native dialog: Escape and keyboard focus work without extra code */}
            <dialog
                ref={zoomRef}
                aria-label={artwork.title}
                onClick={() => zoomRef.current.close()}
                className="m-0 h-full max-h-none w-full max-w-none cursor-zoom-out bg-black/95 p-4 backdrop:bg-black"
            >
                <img src={artwork.imageUrl} alt={artwork.title} className="h-full w-full object-contain" />
                <button className="btn absolute right-4 top-4 bg-stone-900 text-white hover:bg-stone-700">
                    Close
                </button>
            </dialog>
        </div>
    )
}

export default ArtworkDetail
