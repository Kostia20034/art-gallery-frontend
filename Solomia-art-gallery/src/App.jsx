import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom"; // Router components for navigation
import { useState } from "react"; // hook for managing state in functional components
import { MotionConfig } from "framer-motion";
import { Toaster } from "react-hot-toast";
import Gallery from "./pages/Gallery";
import ArtworkDetail from "./pages/ArtworkDetail";
import AdminDashboard from "./pages/AdminDashboard";
import Auth from "./Auth";
import Contact from "./pages/Contact";
import NotFound from "./pages/NotFound";
import About from "./pages/About";
import about, { aboutIsReady } from "./about";
import Navbar from "./Navbar";

// Returns the token's payload, or null if it is missing, broken or expired
const readToken = (token) => {
    if (!token) return null;
    try {
        // JWTs use base64url, which atob does not accept as is
        const base64 = token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/");
        const payload = JSON.parse(atob(base64));
        return payload.exp * 1000 > Date.now() ? payload : null;
    } catch {
        return null;
    }
};

const loadToken = () => {
    const saved = localStorage.getItem("token");
    return readToken(saved) ? saved : null;
};

// The About page goes live once it has text; "npm run dev" always shows it
const showAbout = aboutIsReady(about) || import.meta.env.DEV;

function App() {
    const [token, setToken] = useState(loadToken);
    const isLoggedIn = Boolean(token);
    const isAdmin = readToken(token)?.role === "ROLE_ADMIN";

    const handleLogin = (newToken) => {
        localStorage.setItem("token", newToken);
        setToken(newToken);
    };

    const handleLogout = () => {
        localStorage.removeItem("token");
        setToken(null);
    };

    const backgroundClass = "min-h-screen w-full bg-stone-950 text-stone-100 font-sans antialiased selection:bg-pink-500/30";

    return (
        // "user" turns movement off for people who ask their system for less motion
        <MotionConfig reducedMotion="user">
        <BrowserRouter>
            <div className={backgroundClass}>
                <Toaster
                    position="top-right"
                    toastOptions={{ style: { background: "#292524", color: "#fafaf9" } }}
                />

                <Navbar isAdmin={isAdmin} isLoggedIn={isLoggedIn} onLogout={handleLogout} showAbout={showAbout} />
                
                <main className="p-6 md:p-10">
                    <Routes>
                        <Route path="/" element={<Gallery />} />
                        <Route path="/artwork/:id" element={<ArtworkDetail isAdmin={isAdmin} />} />
                        {showAbout && (
                            <Route path="/about" element={<About content={about} isAdmin={isAdmin} />} />
                        )}
                        <Route path="/contact" element={
                            !isAdmin ? <Contact /> : <Navigate to="/" />
                        } />
                        <Route path="/admin" element={
                            isAdmin
                                ? <AdminDashboard token={token} />
                                : <Navigate to={isLoggedIn ? "/" : "/login"} replace />
                        } />
                        <Route path="/login" element={
                            isLoggedIn
                                ? <Navigate to={isAdmin ? "/admin" : "/"} replace />
                                : <Auth onLogin={handleLogin} />
                        } />

                        <Route path="*" element={<NotFound />} />
                    </Routes>
                </main>

            </div>
        </BrowserRouter>
        </MotionConfig>
    );
}

export default App;