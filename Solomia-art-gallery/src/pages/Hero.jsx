import { useState, useEffect } from "react"
import { Link } from "react-router-dom"
import { motion } from "framer-motion"
import API_URL from "../config"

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
            <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }}>
                <h1 className="text-balance text-4xl font-bold leading-tight tracking-tight text-white sm:text-5xl lg:text-6xl">
                    Paintings, drawings and collages by Solomiia
                </h1>
                <p className="mt-5 max-w-md text-lg leading-relaxed text-stone-400">
                    Have a look around, and get in touch about a commission or a piece you like.
                </p>
                <a
                    href="#collection"
                    className="mt-8 inline-block rounded-lg bg-pink-600 px-6 py-3 font-medium text-white transition-colors hover:bg-pink-500"
                >
                    Browse the collection
                </a>
            </motion.div>

            <div className="aspect-[4/5] w-full max-w-md md:ml-auto">
                {artwork && (
                    <motion.div
                        className="h-full"
                        initial={{ opacity: 0, scale: 0.97 }}
                        animate={{ opacity: 1, scale: 1 }}
                        transition={{ duration: 0.7 }}
                    >
                        <Link to={`/artwork/${artwork.id}`} className="group flex h-full flex-col">
                            <img
                                src={artwork.imageUrl}
                                alt={artwork.title}
                                className="min-h-0 w-full flex-1 rounded-lg object-cover"
                            />
                            <span className="mt-3 text-sm text-stone-400 transition-colors group-hover:text-white">
                                {artwork.featured ? "Featured" : "Latest"}: {artwork.title}
                            </span>
                        </Link>
                    </motion.div>
                )}
            </div>
        </section>
    )
}

export default Hero
