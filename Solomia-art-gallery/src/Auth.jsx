import { useState } from "react"
import { motion } from "framer-motion"
import { toast } from "react-hot-toast"
import API_URL from "./config"
import { readError } from "./api"

function Auth({ onLogin }) {
    const [isRegister, setIsRegister] = useState(false)
    const [email, setEmail] = useState("")
    const [password, setPassword] = useState("")
    const [loading, setLoading] = useState(false)

    const handleSubmit = async () => {
        if (!email || !password) {
            toast.error("Please fill in all fields")
            return
        }

        setLoading(true)
        const url = isRegister
            ? `${API_URL}/api/v1/auth/register`
            : `${API_URL}/api/v1/auth/login`

        try {
            const response = await fetch(url, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ email, password })
            })

            if (!response.ok) {
                throw new Error(await readError(response, isRegister
                    ? "Could not create the account. Check your email and use a password of at least 6 characters."
                    : "Invalid email or password"))
            }

            const data = await response.json()

            if (data.token) {
                onLogin(data.token)
                toast.success(isRegister ? "Account created successfully" : "Welcome back")
            } else {
                toast.error("Invalid email or password")
            }
        } catch (error) {
            // fetch throws a TypeError when the server cannot be reached
            toast.error(error instanceof TypeError
                ? "Cannot reach the server. Please try again."
                : error.message)
        } finally {
            setLoading(false)
        }
    }

    return (
        <div className="min-h-[70vh] flex items-center justify-center">
            <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="bg-stone-900 rounded-lg p-8 w-full max-w-md border border-stone-800"
            >
                <div className="text-center mb-8">
                    <div className="w-14 h-14 bg-pink-600 rounded-lg flex items-center justify-center mx-auto mb-4">
                        <span className="text-white font-bold text-2xl">S</span>
                    </div>
                    <h1 className="text-2xl font-bold text-white">Solomia's Gallery</h1>
                    <p className="text-stone-400 text-sm mt-1">
                        {isRegister ? "Create your gallery account" : "Sign in to manage the gallery"}
                    </p>
                </div>

                <div className="space-y-4">
                    <div>
                        <label className="text-sm font-medium text-stone-300 block mb-1.5">Email</label>
                        <input
                            type="email"
                            placeholder="you@example.com"
                            value={email}
                            onChange={e => setEmail(e.target.value)}
                            onKeyDown={e => e.key === "Enter" && handleSubmit()}
                            className="w-full px-4 py-2.5 border border-stone-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-pink-500 text-sm text-stone-100 placeholder:text-stone-500 bg-stone-950"
                        />
                    </div>
                    <div>
                        <label className="text-sm font-medium text-stone-300 block mb-1.5">Password</label>
                        <input
                            type="password"
                            placeholder="••••••••"
                            value={password}
                            onChange={e => setPassword(e.target.value)}
                            onKeyDown={e => e.key === "Enter" && handleSubmit()}
                            className="w-full px-4 py-2.5 border border-stone-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-pink-500 text-sm text-stone-100 placeholder:text-stone-500 bg-stone-950"
                        />
                    </div>
                </div>

                <button
                    onClick={handleSubmit}
                    disabled={loading}
                    className="w-full bg-pink-600 text-white py-2.5 rounded-lg hover:bg-pink-500 transition-colors font-medium mt-6 disabled:opacity-70 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                >
                    {loading ? (
                        <>
                            <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                            Please wait...
                        </>
                    ) : (
                        isRegister ? "Create Account" : "Login"
                    )}
                </button>

                <p
                    onClick={() => setIsRegister(!isRegister)}
                    className="text-center text-sm text-pink-300 cursor-pointer hover:underline mt-4"
                >
                    {isRegister
                        ? "Already have an account? Login"
                        : "Don't have an account? Register"}
                </p>
            </motion.div>
        </div>
    )
}

export default Auth