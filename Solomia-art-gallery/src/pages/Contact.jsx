import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import API_URL from "../config";
import { readError } from "../api";

function Contact() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [status, setStatus] = useState("");
  const [sending, setSending] = useState(false);

  // /contact?artwork=5 starts the message about that piece. It is in the
  // address, so a shared link works too. An unknown piece just leaves it blank.
  const [searchParams] = useSearchParams();
  const artworkId = searchParams.get("artwork");
  const [loadedArtwork, setLoadedArtwork] = useState(null);
  const artwork = loadedArtwork && String(loadedArtwork.id) === artworkId ? loadedArtwork : null;

  useEffect(() => {
    if (!/^\d{1,9}$/.test(artworkId || "")) return;
    let active = true;
    fetch(`${API_URL}/api/v1/artworks/${artworkId}`)
      .then((response) => (response.ok ? response.json() : null))
      .then((found) => {
        if (!active || !found?.title) return;
        setLoadedArtwork(found);
        const link = `${window.location.origin}/artwork/${found.id}`;
        // Never replace something the visitor already typed
        setMessage((current) => current || `Hi Solomiia, I'm interested in "${found.title}" (${link}).`);
      })
      .catch((error) => console.error("Error loading the artwork", error));
    return () => { active = false; };
  }, [artworkId]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setStatus("");
    setSending(true);

    const payload = {
      name,
      email,
      message
    };

    try {
      const response = await fetch(`${API_URL}/api/v1/contact`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify(payload)
      });

      if (!response.ok) {
        setStatus(await readError(response, "Something went wrong. Please try again."));
        return;
      }

      setStatus("Your message has been sent.");
      setName("");
      setEmail("");
      setMessage("");
    } catch (error) {
      console.error("Contact form error:", error);
      setStatus("Cannot reach the gallery. Please try again in a moment.");
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="flex items-center justify-center min-h-[70vh] px-4 py-10 bg-transparent">
      <form onSubmit={handleSubmit} className="w-full max-w-xl rounded-lg border border-stone-800 bg-stone-900 p-8">
        <div className="mb-6">
          <h1 className="text-3xl font-bold text-white">Contact the gallery</h1>
          <p className="mt-2 text-sm text-stone-400">Send a message for commissions, questions, or just to say hello.</p>
        </div>

        {artwork && (
          <Link
            to={`/artwork/${artwork.id}`}
            className="mb-6 flex items-center gap-4 rounded-lg border border-stone-800 bg-stone-950 p-3 transition-colors hover:border-stone-600"
          >
            <img src={artwork.imageUrl} alt="" className="h-16 w-16 shrink-0 rounded object-cover" />
            <span>
              <span className="block text-xs uppercase tracking-wide text-stone-500">Asking about</span>
              <span className="block font-semibold text-white">{artwork.title}</span>
            </span>
          </Link>
        )}

        <div className="space-y-4">
          <input
            type="text"
            placeholder="Name"
            aria-label="Name"
            minLength={2}
            maxLength={100}
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
            className="w-full px-4 py-2.5 border border-stone-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-pink-500 text-sm text-stone-100 placeholder:text-stone-400 bg-stone-950"
          />

          <input
            type="email"
            placeholder="you@example.com"
            aria-label="Email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            className="w-full px-4 py-2.5 border border-stone-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-pink-500 text-sm text-stone-100 placeholder:text-stone-400 bg-stone-950"
          />

          <textarea
            placeholder="Message"
            aria-label="Message"
            maxLength={1000}
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            rows="5"
            required
            className="w-full px-4 py-2.5 border border-stone-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-pink-500 text-sm text-stone-100 placeholder:text-stone-400 bg-stone-950 resize-none"
          />
        </div>

        <button
          type="submit"
          disabled={sending}
          className="mt-6 w-full rounded-lg bg-pink-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-pink-500 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {sending ? "Sending..." : "Send message"}
        </button>

        {status && (
          <p role="status" className="mt-4 text-sm text-stone-200">{status}</p>
        )}
      </form>
    </div>
  );
}

export default Contact