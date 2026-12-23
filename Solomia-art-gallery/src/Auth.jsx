import { useState } from "react"
import { motion } from "framer-motion"
import { toast } from "react-hot-toast"
import API_URL from "./config"
import { readError } from "./api"

// Admin login. There is no sign-up: visitors need no account, and this page is
// reached by going to /login directly.
function Auth({ onLogin }) {
    const [email, setEmail] = useState("")
    const [password, setPassword] = useState("")
    const [loading, setLoading] = useState(false)
    const [error, setError] = useState("")

    // Runs when "Log in" is pressed: sends the email and password to the server and
    // either logs the admin in or explains what went wrong
    const handleSubmit = async (event) => {
        event.preventDefault()
        if (!email.trim() || !password) {
            setError("Enter your email and password.")
            return
        }

        setError("")
        setLoading(true)
        try {
            const response = await fetch(`${API_URL}/api/v1/auth/login`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ email: email.trim(), password })
            })

            if (response.status >= 500) {
                setError("The gallery server had a problem. Please try again in a moment.")
                return
            }
            if (!response.ok) {
                setError(await readError(response, "Invalid email or password"))
                return
            }

            const data = await response.json().catch(() => null)
            if (!data?.token) {
                setError("The server sent an unexpected answer. Please try again.")
                return
            }
            onLogin(data.token)
            toast.success("Welcome back")
        } catch {
            // fetch throws when the server cannot be reached
            setError("Cannot reach the server. Check your connection and try again.")
        } finally {
            setLoading(false)
        }
    }

    // Typing again clears an old error
    const edit = (setter) => (event) => {
        setter(event.target.value)
        if (error) setError("")
    }

    return (
        <div className="min-h-[70vh] flex items-center justify-center">
            <motion.form
                onSubmit={handleSubmit}
                noValidate
                aria-labelledby="login-title"
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                className="bg-stone-900 rounded-xl p-6 sm:p-8 w-full max-w-md border border-stone-800"
            >
                <div className="mb-6">
                    <h1 id="login-title" className="text-3xl font-medium text-white">Admin login</h1>
                    <p className="text-stone-400 text-sm mt-2">Sign in to manage Solomiia's gallery</p>
                </div>

                <div className="space-y-4">
                    <div>
                        <label htmlFor="login-email" className="text-sm font-medium text-stone-300 block mb-2">Email</label>
                        <input
                            id="login-email"
                            type="email"
                            autoComplete="username"
                            autoFocus
                            placeholder="you@example.com"
                            value={email}
                            onChange={edit(setEmail)}
                            aria-invalid={Boolean(error)}
                            aria-describedby={error ? "login-error" : undefined}
                            className="field"
                        />
                    </div>
                    <div>
                        <label htmlFor="login-password" className="text-sm font-medium text-stone-300 block mb-2">Password</label>
                        <input
                            id="login-password"
                            type="password"
                            autoComplete="current-password"
                            placeholder="••••••••"
                            value={password}
                            onChange={edit(setPassword)}
                            aria-invalid={Boolean(error)}
                            aria-describedby={error ? "login-error" : undefined}
                            className="field"
                        />
                    </div>
                </div>

                {error && (
                    <p id="login-error" role="alert" className="mt-4 rounded-lg border border-pink-500/40 bg-pink-500/10 px-4 py-2.5 text-sm text-pink-200">
                        {error}
                    </p>
                )}

                {/* While waiting, the button shows a spinner and cannot be pressed again */}
                <button
                    type="submit"
                    disabled={loading}
                    className="btn-primary mt-6 w-full gap-2"
                >
                    {loading ? (
                        <>
                            <span aria-hidden="true" className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                            Signing in…
                        </>
                    ) : (
                        "Log in"
                    )}
                </button>
            </motion.form>
        </div>
    )
}

export default Auth
