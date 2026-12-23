import { Link } from "react-router-dom"

// The menu at the top of every page. It shows only the links that make sense for
// the person looking: Contact for visitors, Admin and Logout for the admin.
function Navbar({ isAdmin, isLoggedIn, onLogout, showAbout }) {
    return (
        <nav className="border-b border-stone-800 bg-stone-950 px-6 py-3 md:px-10">
            {/* Same width as the pages, so the logo lines up with the content */}
            <div className="mx-auto flex min-h-10 max-w-6xl flex-wrap items-center justify-between gap-x-6 gap-y-3">
                {/* Logo */}
                <Link to="/" className="text-lg font-medium text-white hover:text-pink-300 transition-colors">
                    Solomiia's Gallery
                </Link>

                {/* Links */}
                <div className="flex items-center gap-6">
                    <Link
                        to="/"
                        className="text-stone-300 hover:text-white transition-colors font-medium"
                    >
                        Gallery
                    </Link>

                    {showAbout && (
                        <Link
                            to="/about"
                            className="text-stone-300 hover:text-white transition-colors font-medium"
                        >
                            About
                        </Link>
                    )}

                    {isAdmin && (
                        <Link
                            to="/admin"
                            className="text-stone-300 hover:text-white transition-colors font-medium"
                        >
                            Admin
                        </Link>
                    )}
                    {!isAdmin && (
                        <Link
                            to="/contact"
                            className="text-stone-300 hover:text-white transition-colors font-medium"
                        >
                            Contact
                        </Link>
                    )}

                    {/* No login link: visitors need no account, and the admin goes to /login directly */}
                    {isLoggedIn && (
                        <button
                            onClick={onLogout}
                            className="cursor-pointer font-medium text-stone-300 transition-colors hover:text-white"
                        >
                            Logout
                        </button>
                    )}
                </div>
            </div>
        </nav>
    )
}

export default Navbar
