import { useState, useEffect, useRef } from "react"
import { Link, useLocation, useSearchParams } from "react-router-dom"
import { motion } from "framer-motion"
import API_URL from "../config"
import { CATEGORIES, categoryLabel } from "../categories"
import Hero from "./Hero"

const PLACEHOLDERS = 6 // grey boxes shown while the collection loads
const FILTERS = [{ value: "", label: "All" }, ...CATEGORIES]

function Gallery() {
    // The filter lives in the address, so Back and shared links keep it
    const [searchParams, setSearchParams] = useSearchParams()
    const { search, state } = useLocation()
    const collectionRef = useRef(null)
    const [result, setResult] = useState(null)
    const [attempt, setAttempt] = useState(0)

    const requested = searchParams.get("category")
    const category = CATEGORIES.some(({ value }) => value === requested) ? requested : ""
    const url = `${API_URL}/api/v1/artworks/all${category ? `?category=${category}` : ""}`
    const key = `${url}#${attempt}`

    // The gallery used to have pages. Old links with ?page=2 still work; the
    // leftover number is just dropped from the address.
    const hasOldPage = searchParams.has("page")
    useEffect(() => {
        if (!hasOldPage) return
        setSearchParams(params => {
            params.delete("page")
            return params
        }, { replace: true, preventScrollReset: true })
    }, [hasOldPage, setSearchParams])

    useEffect(() => {
        let active = true // ignore a slow answer once another filter is picked
        const loadArtworks = async () => {
            try {
                const response = await fetch(url)
                if (!response.ok) throw new Error(`Request failed (${response.status})`)
                const data = await response.json()
                if (active) setResult({ key, artworks: Array.isArray(data) ? data : [] })
            } catch (error) {
                console.error("Error loading artworks", error)
                if (active) setResult({ key, failed: true })
            }
        }

        loadArtworks()
        return () => { active = false }
    }, [url, key])

    // Coming back from an artwork: skip the intro and land on the collection
    const toCollection = state?.toCollection
    useEffect(() => {
        if (toCollection) collectionRef.current.scrollIntoView({ behavior: "instant" })
    }, [toCollection])

    const loading = result?.key !== key

    const show = (nextCategory) => {
        setSearchParams(nextCategory ? { category: nextCategory } : {}, { preventScrollReset: true })
    }

    const buttonClass = "rounded-lg border border-stone-700 px-5 py-2 text-stone-200 transition-colors hover:border-stone-500 hover:text-white disabled:cursor-not-allowed disabled:opacity-40"

    return (
        <div className="mx-auto max-w-6xl">
            <Hero />

            <section ref={collectionRef} id="collection" className="min-h-screen scroll-mt-6">
                <h2 className="text-3xl font-bold tracking-tight text-white">Collection</h2>

                <div role="group" aria-label="Filter by category" className="mb-8 mt-5 flex flex-wrap gap-2">
                    {FILTERS.map(({ value, label }) => (
                        <button
                            key={label}
                            aria-pressed={category === value}
                            onClick={() => show(value)}
                            className={`rounded-full border px-4 py-1.5 text-sm font-medium transition-colors ${category === value
                                ? "border-white bg-white text-stone-950"
                                : "border-stone-700 text-stone-300 hover:border-stone-500 hover:text-white"
                                }`}
                        >
                            {label}
                        </button>
                    ))}
                </div>

                {loading ? (
                    <div role="status" aria-label="Loading the collection" className="grid grid-cols-1 gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
                        {Array.from({ length: PLACEHOLDERS }, (_, index) => (
                            <div key={index} className="animate-pulse">
                                <div className="aspect-[4/5] rounded-lg bg-stone-800" />
                                <div className="mt-4 h-5 w-1/2 rounded bg-stone-800" />
                                <div className="mt-2 h-4 w-1/4 rounded bg-stone-800" />
                            </div>
                        ))}
                    </div>
                ) : result.failed ? (
                    <div className="rounded-lg border border-stone-800 bg-stone-900 p-10 text-center">
                        <p className="text-lg font-semibold text-white">The collection could not be loaded.</p>
                        <button onClick={() => setAttempt(attempt + 1)} className={`mt-5 ${buttonClass}`}>
                            Try again
                        </button>
                    </div>
                ) : result.artworks.length === 0 ? (
                    <div className="rounded-lg border border-stone-800 bg-stone-900 p-10 text-center">
                        <p className="text-lg font-semibold text-white">
                            {category ? `No ${categoryLabel(category)} pieces here yet.` : "No artworks here yet."}
                        </p>
                        {category && (
                            <button onClick={() => show("")} className={`mt-5 ${buttonClass}`}>
                                Show all artworks
                            </button>
                        )}
                    </div>
                ) : (
                    <ul className="grid grid-cols-1 gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
                        {result.artworks.map((artwork, index) => (
                            <motion.li
                                key={artwork.id}
                                initial={{ opacity: 0, y: 20 }}
                                animate={{ opacity: 1, y: 0 }}
                                transition={{ duration: 0.4, delay: Math.min(index, 8) * 0.06 }}
                            >
                                <Link to={`/artwork/${artwork.id}`} state={{ from: `/${search}` }} className="group block">
                                    <div className="aspect-[4/5] overflow-hidden rounded-lg bg-stone-900">
                                        <img
                                            src={artwork.imageUrl}
                                            alt=""
                                            loading="lazy"
                                            decoding="async"
                                            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                                        />
                                    </div>
                                    <h3 className="mt-4 text-lg font-semibold text-white transition-colors group-hover:text-pink-300">
                                        {artwork.title}
                                    </h3>
                                    <p className="text-sm text-stone-400">{categoryLabel(artwork.category)}</p>
                                </Link>
                            </motion.li>
                        ))}
                    </ul>
                )}
            </section>
        </div>
    )
}

export default Gallery
