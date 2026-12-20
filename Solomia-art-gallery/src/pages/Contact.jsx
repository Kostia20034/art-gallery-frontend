import { useState } from "react";
import API_URL from "../config";
import { readError } from "../api";

function Contact() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [status, setStatus] = useState("");
  const [sending, setSending] = useState(false);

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