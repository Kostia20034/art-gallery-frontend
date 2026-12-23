// The contact page: visitors send the artist a message without an account
import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import API_URL from "../config";
import { readError } from "../api";
import { categoryLabel } from "../categories";
import WallLabel from "../WallLabel";

function Contact() {
  // What the visitor has typed, and what to tell them after sending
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
        setMessage((current) => current || `Hi Solomiia, I'm interested in "${found.title.trim()}" (${link}).`);
      })
      .catch((error) => console.error("Error loading the artwork", error));
    return () => { active = false; };
  }, [artworkId]);

  // Runs when "Send message" is pressed. The form is emptied only if the message
  // arrived; otherwise the text stays, so nothing has to be typed again.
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
    <div className="flex items-center justify-center min-h-[70vh] py-4">
      <form onSubmit={handleSubmit} className="w-full max-w-xl rounded-xl border border-stone-800 bg-stone-900 p-6 sm:p-8">
        <div className="mb-6">
          <h1 className="text-3xl font-medium text-white">Contact the gallery</h1>
          <p className="mt-2 text-sm text-stone-400">Send a message for commissions, questions, or just to say hello</p>
        </div>

        {/* The piece the visitor is asking about, if they came from an artwork page */}
        {artwork && (
          <Link
            to={`/artwork/${artwork.id}`}
            className="group mb-6 flex items-center gap-4 rounded-lg border border-stone-800 bg-stone-950 p-3 transition-colors hover:border-stone-600"
          >
            <img src={artwork.imageUrl} alt="" className="h-20 w-16 shrink-0 rounded object-cover" />
            <span>
              <span className="block text-sm text-stone-400">Asking about</span>
              <WallLabel title={artwork.title} detail={categoryLabel(artwork.category)} className="mt-1" />
            </span>
          </Link>
        )}

        <div className="space-y-4">
          <div>
            <label htmlFor="contact-name" className="mb-2 block text-sm font-medium text-stone-300">Name</label>
            <input
              id="contact-name"
              type="text"
              autoComplete="name"
              minLength={2}
              maxLength={100}
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
              className="field"
            />
          </div>

          <div>
            <label htmlFor="contact-email" className="mb-2 block text-sm font-medium text-stone-300">Email</label>
            <input
              id="contact-email"
              type="email"
              autoComplete="email"
              placeholder="you@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              className="field"
            />
          </div>

          <div>
            <label htmlFor="contact-message" className="mb-2 block text-sm font-medium text-stone-300">Message</label>
            <textarea
              id="contact-message"
              maxLength={1000}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              rows="5"
              required
              className="field resize-none"
            />
          </div>
        </div>

        <button
          type="submit"
          disabled={sending}
          className="btn-primary mt-6 w-full"
        >
          {sending ? "Sending…" : "Send message"}
        </button>

        {status && (
          <p role="status" className="mt-4 text-sm text-stone-200">{status}</p>
        )}
      </form>
    </div>
  );
}

export default Contact
