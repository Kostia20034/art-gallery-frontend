import { Link } from "react-router-dom"

function NotFound({
    title = "Page not found",
    message = "The page you are looking for does not exist or was moved."
}) {
    return (
        <div className="flex items-center justify-center min-h-[70vh] px-4">
            <div className="w-full max-w-md rounded-lg border border-stone-800 bg-stone-900 p-10 text-center">
                <h1 className="text-3xl font-bold text-white">{title}</h1>
                <p className="mt-3 text-stone-300">{message}</p>
                <Link
                    to="/"
                    className="mt-6 inline-block rounded-lg bg-pink-600 px-6 py-2.5 font-medium text-white transition-colors hover:bg-pink-500"
                >
                    Back to Gallery
                </Link>
            </div>
        </div>
    )
}

export default NotFound
