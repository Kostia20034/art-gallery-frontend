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
                className="bg-white/95 backdrop-blur-xl rounded-3xl shadow-2xl p-8 w-full max-w-md border border-white/30"
            >
                <div className="text-center mb-8">
                    <div className="w-14 h-14 bg-gradient-to-br from-indigo-600 to-purple-600 rounded-2xl flex items-center justify-center mx-auto mb-4 shadow-lg">
                        <span className="text-white font-bold text-2xl">A</span>
                    </div>
                    <h1 className="text-2xl font-bold text-slate-900">Art Gallery Portal</h1>
                    <p className="text-slate-500 text-sm mt-1">
                        {isRegister ? "Create your gallery account" : "Sign in to manage the gallery"}
                    </p>
                </div>

                <div className="space-y-4">
                    <div>
                        <label className="text-sm font-medium text-slate-700 block mb-1.5">Email</label>
                        <input
                            type="email"
                            placeholder="you@example.com"
                            value={email}
                            onChange={e => setEmail(e.target.value)}
                            onKeyDown={e => e.key === "Enter" && handleSubmit()}
                            className="w-full px-4 py-2.5 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500 text-sm text-slate-900 placeholder:text-slate-400 bg-white"
                        />
                    </div>
                    <div>
                        <label className="text-sm font-medium text-slate-700 block mb-1.5">Password</label>
                        <input
                            type="password"
                            placeholder="••••••••"
                            value={password}
                            onChange={e => setPassword(e.target.value)}
                            onKeyDown={e => e.key === "Enter" && handleSubmit()}
                            className="w-full px-4 py-2.5 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500 text-sm text-slate-900 placeholder:text-slate-400 bg-white"
                        />
                    </div>
                </div>

                <button
                    onClick={handleSubmit}
                    disabled={loading}
                    className="w-full bg-gradient-to-r from-indigo-600 to-purple-600 text-white py-2.5 rounded-xl hover:from-indigo-500 hover:to-purple-500 transition-colors font-medium mt-6 disabled:opacity-70 disabled:cursor-not-allowed flex items-center justify-center gap-2"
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
                    className="text-center text-sm text-indigo-600 cursor-pointer hover:underline mt-4"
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