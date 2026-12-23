// The "About me" page: the artist's own words and photo, written by the admin
import { useEffect } from "react"
import { Link } from "react-router-dom"
import { aboutParagraphs } from "../api"
import NotFound from "./NotFound"

const SITE_TITLE = "Solomiia's Gallery"

// page is undefined while loading, null if it failed, else { text, photoUrl }
function About({ page, isAdmin }) {
    // Show "About" in the browser tab, and put the normal title back when leaving
    useEffect(() => {
        document.title = `About · ${SITE_TITLE}`
        return () => { document.title = SITE_TITLE }
    }, [])

    if (page === undefined) return <p className="py-20 text-center text-stone-400">Loading…</p>
    if (page === null) {
        return <NotFound title="Cannot load this page" message="The gallery is not answering. Please try again in a moment." />
    }

    const paragraphs = aboutParagraphs(page.text)
    // Visitors never see an empty About page; the admin sees what to do
    if (paragraphs.length === 0 && !isAdmin) return <NotFound />

    return (
        <article className="mx-auto max-w-6xl py-6 md:py-12">
            {/* A note only the admin sees */}
            {isAdmin && (
                <div className="mb-8 flex flex-wrap items-center justify-between gap-4 rounded-lg border border-stone-700 bg-stone-900 p-4 text-sm text-stone-300">
                    <p role="note">
                        {paragraphs.length === 0
                            ? "This page has no text yet, so visitors cannot see it."
                            : "This is what visitors see."}
                    </p>
                    <Link to="/admin/about" className="font-medium text-white underline underline-offset-4 hover:text-pink-300">
                        Edit the About page
                    </Link>
                </div>
            )}

            <div className={page.photoUrl ? "grid gap-10 md:grid-cols-[2fr_3fr] md:gap-16" : ""}>
                {page.photoUrl && (
                    <img
                        src={page.photoUrl}
                        alt="Solomiia"
                        className="aspect-[4/5] w-full max-w-sm rounded-lg object-cover"
                    />
                )}

                <div className="max-w-prose">
                    <h1 className="text-4xl font-medium tracking-tight text-white sm:text-5xl">About me</h1>

                    <div className="mt-6 space-y-4 text-lg leading-relaxed text-stone-300">
                        {paragraphs.map((paragraph, index) => (
                            <p key={index} className="whitespace-pre-line">{paragraph}</p>
                        ))}
                    </div>

                    {/* The admin has no contact page */}
                    {!isAdmin && (
                        <Link
                            to="/contact"
                            className="btn-primary mt-8"
                        >
                            Get in touch
                        </Link>
                    )}
                </div>
            </div>
        </article>
    )
}

export default About
