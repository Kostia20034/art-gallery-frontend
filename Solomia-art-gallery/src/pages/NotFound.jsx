import { Link } from "react-router-dom"

function NotFound({
    title = "Page not found",
    message = "The page you are looking for does not exist or was moved."
}) {
    return (
        <div className="flex items-center justify-center min-h-[70vh] px-4">
            <div className="w-full max-w-md rounded-3xl border border-purple-900/50 bg-slate-900/80 p-10 text-center shadow-2xl">
                <h1 className="text-3xl font-bold text-white">{title}</h1>
                <p className="mt-3 text-slate-300">{message}</p>
                <Link
                    to="/"
                    className="mt-6 inline-block rounded-xl bg-purple-700 px-6 py-2.5 font-medium text-white transition-colors hover:bg-purple-600"
                >
                    Back to Gallery
                </Link>
            </div>
        </div>
    )
}

export default NotFound
