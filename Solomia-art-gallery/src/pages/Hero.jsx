// The top of the home page: a short welcome beside one chosen artwork
import { useState, useEffect } from "react"
import { Link } from "react-router-dom"
import { motion } from "framer-motion"
import API_URL from "../config"
import { categoryLabel } from "../categories"
import WallLabel from "../WallLabel"

// Asks the server for artworks, and fails clearly if it refuses
const getJson = async (path) => {
    const response = await fetch(`${API_URL}/api/v1/artworks${path}`)
    if (!response.ok) throw new Error(`Request failed (${response.status})`)
    return response.json()
}

// The newest featured piece, or simply the newest piece if none is featured
const loadHeroArtwork = async () => {
    const featured = await getJson("/featured")
    if (featured.length > 0) {
        return featured.reduce((a, b) => (b.createdAt > a.createdAt ? b : a))
    }
    const latest = await getJson("?page=0&size=1")
    return latest.content?.[0] ?? null
}

function Hero() {
    const [artwork, setArtwork] = useState(null)

    useEffect(() => {
        let active = true
        loadHeroArtwork()
            .then(found => active && setArtwork(found))
            .catch(error => console.error("Error loading the featured artwork", error))
        return () => { active = false }
    }, [])

    return (
        <section className="grid items-center gap-10 pb-16 md:grid-cols-2 md:gap-16 md:pb-24">
            {/* The welcome text, which fades in gently */}
            <motion.div
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.4, ease: "easeOut" }}
            >
                <h1 className="text-balance text-4xl font-medium leading-tight tracking-tight text-white sm:text-5xl lg:text-6xl">
                    Paintings, drawings and collages by Solomiia
                </h1>
                <p className="mt-4 max-w-md text-lg leading-relaxed text-stone-400">
                    Have a look around, and get in touch about a commission or a piece you like
                </p>
                <a
                    href="#collection"
                    className="btn-primary mt-8"
                >
                    Browse the collection
                </a>
            </motion.div>

            {/* The chosen artwork. Its space is kept free while loading, so nothing jumps. */}
            <div className="aspect-[4/5] w-full max-w-md md:ml-auto">
                {artwork && (
                    <motion.div
                        className="h-full"
                        initial={{ opacity: 0, scale: 0.97 }}
                        animate={{ opacity: 1, scale: 1 }}
                        transition={{ duration: 0.4, ease: "easeOut" }}
                    >
                        <Link to={`/artwork/${artwork.id}`} className="group flex h-full flex-col">
                            <img
                                src={artwork.imageUrl}
                                alt={artwork.title}
                                className="min-h-0 w-full flex-1 rounded-lg object-cover"
                            />
                            <WallLabel
                                title={artwork.title}
                                detail={`${artwork.featured ? "Featured" : "Latest"} · ${categoryLabel(artwork.category)}`}
                            />
                        </Link>
                    </motion.div>
                )}
            </div>
        </section>
    )
}

export default Hero
