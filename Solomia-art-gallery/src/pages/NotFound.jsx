// The friendly "nothing here" page. Other pages reuse it with their own title
// and message, for example "Artwork not found".
import { Link } from "react-router-dom"

function NotFound({
    title = "Page not found",
    message = "The page you are looking for does not exist or was moved."
}) {
    return (
        <div className="flex items-center justify-center min-h-[70vh]">
            <div className="w-full max-w-md rounded-xl border border-stone-800 bg-stone-900 p-8 sm:p-10 text-center">
                <h1 className="text-3xl font-medium text-white">{title}</h1>
                <p className="mt-3 text-stone-300">{message}</p>
                <Link
                    to="/"
                    className="btn-primary mt-6"
                >
                    Back to Gallery
                </Link>
            </div>
        </div>
    )
}

export default NotFound
