import { useEffect } from "react"
import { Link } from "react-router-dom"
import { aboutIsReady } from "../about"

const SITE_TITLE = "Solomia's Gallery"

function About({ content, isAdmin }) {
    const { heading, photo, photoAlt, paragraphs, links } = content
    const ready = aboutIsReady(content)

    useEffect(() => {
        document.title = `About · ${SITE_TITLE}`
        return () => { document.title = SITE_TITLE }
    }, [])

    return (
        <article className="mx-auto max-w-5xl py-6 md:py-12">
            {!ready && (
                <p role="note" className="mb-8 rounded-lg border border-stone-700 bg-stone-900 p-4 text-sm text-stone-300">
                    Draft: this page has no text yet, so the live site hides it. Add
                    Solomia's words to <code>src/about.js</code>.
                </p>
            )}

            <div className={photo ? "grid gap-10 md:grid-cols-[2fr_3fr] md:gap-16" : ""}>
                {photo && (
                    <img
                        src={photo}
                        alt={photoAlt}
                        className="aspect-[4/5] w-full max-w-sm rounded-lg object-cover"
                    />
                )}

                <div className="max-w-prose">
                    <h1 className="text-4xl font-bold tracking-tight text-white sm:text-5xl">{heading}</h1>

                    <div className="mt-6 space-y-4 text-lg leading-relaxed text-stone-300">
                        {paragraphs.map((paragraph, index) => <p key={index}>{paragraph}</p>)}
                    </div>

                    {links.length > 0 && (
                        <ul className="mt-6 flex flex-wrap gap-x-6 gap-y-2">
                            {links.map(link => (
                                <li key={link.url}>
                                    <a
                                        href={link.url}
                                        target="_blank"
                                        rel="noreferrer"
                                        className="text-stone-300 underline underline-offset-4 transition-colors hover:text-pink-300"
                                    >
                                        {link.label}
                                    </a>
                                </li>
                            ))}
                        </ul>
                    )}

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
