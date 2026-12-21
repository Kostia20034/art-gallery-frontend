import { useEffect } from "react"
import { Link } from "react-router-dom"
import { aboutParagraphs } from "../api"
import NotFound from "./NotFound"

const SITE_TITLE = "Solomia's Gallery"

// page is undefined while loading, null if it failed, else { text, photoUrl }
function About({ page, isAdmin }) {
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
        <article className="mx-auto max-w-5xl py-6 md:py-12">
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
                        alt="Solomia"
                        className="aspect-[4/5] w-full max-w-sm rounded-lg object-cover"
                    />
                )}

                <div className="max-w-prose">
                    <h1 className="text-4xl font-bold tracking-tight text-white sm:text-5xl">About Solomia</h1>

                    <div className="mt-6 space-y-4 text-lg leading-relaxed text-stone-300">
                        {paragraphs.map((paragraph, index) => (
                            <p key={index} className="whitespace-pre-line">{paragraph}</p>
                        ))}
                    </div>

                    {/* The admin has no contact page */}
                    {!isAdmin && (
                        <Link
                            to="/contact"
                            className="mt-8 inline-block rounded-lg bg-pink-600 px-6 py-3 font-medium text-white transition-colors hover:bg-pink-500"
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
