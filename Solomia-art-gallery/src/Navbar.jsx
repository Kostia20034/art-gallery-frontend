import { Link } from "react-router-dom"

function Navbar({ isAdmin, isLoggedIn, onLogout, showAbout }) {
    return (
        <nav className="border-b border-stone-800 bg-stone-950 px-4 sm:px-6 py-4 flex flex-wrap justify-between items-center gap-x-6 gap-y-3">
            
            {/* Logo */}
            <Link to="/" className="text-2xl font-bold text-white tracking-wide hover:text-pink-300 transition-colors">
                🎨 Solomiia's Gallery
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
                        className="bg-pink-600 hover:bg-pink-500 text-white px-4 py-2 rounded-lg transition-colors font-medium"
                    >
                        Logout
                    </button>
                )}
            </div>
        </nav>
    )
}

export default Navbar