// The address of the server (API) the site gets its artworks from
const LIVE_API = "https://art-gallery-api-production-683f.up.railway.app"

// To use a backend on your own computer, put this in .env.local:
//   VITE_API_URL=http://localhost:8080
// It only applies to "npm run dev". Builds always use the live API.
const API_URL = (import.meta.env.DEV && import.meta.env.VITE_API_URL) || LIVE_API

export default API_URL
