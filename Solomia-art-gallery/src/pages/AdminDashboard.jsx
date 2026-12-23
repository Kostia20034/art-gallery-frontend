// The admin's control room: add, edit and delete artworks, upload pictures and
// read messages from visitors. Only the admin can open it (see App.jsx).
import { useState, useEffect } from "react";
import { toast } from "react-hot-toast";
import { Link } from "react-router-dom";
import API_URL from "../config";
import { readError } from "../api";
import { CATEGORIES, categoryLabel } from "../categories";
import { ArrowLeft, ArrowRight, Close } from "../icons";

// fetch only throws when the network fails, so a refused request has to be
// turned into an error here or it would be reported as a success.
const ensureOk = async (response, action) => {
    if (response.ok) return response;
    const fallback = response.status === 401 || response.status === 403
        ? `${action}: the server refused the request. Try logging in again.`
        : `${action} (error ${response.status})`;
    throw new Error(await readError(response, fallback));
};

function AdminDashboard({ token }) {
    // The first part of this file is what the page remembers while it is open

    // Messages from visitors
    const [messages, setMessages] = useState([]);
    const [showMessages, setShowMessages] = useState(false);
    const [loadingMessages, setLoadingMessages] = useState(false);

    // Is a picture being uploaded, or an artwork being saved?
    const [uploading, setUploading] = useState(false);
    const [uploadError, setUploadError] = useState("");
    const [saving, setSaving] = useState(false);

    // The list of artworks, shown one page at a time
    const [result, setResult] = useState(null);
    const [currentPage, setCurrentPage] = useState(0);
    const [version, setVersion] = useState(0); // raised after a change, to load the list again

    // The list is loading until the answer for this page and version has arrived
    const key = `${currentPage}#${version}`;
    const loading = result?.key !== key;
    const artworks = result?.artworks ?? [];
    const totalPages = result?.totalPages ?? 0;
    const reload = () => setVersion(current => current + 1);

    // Sent with every admin request: the token proves who is asking
    const requestHeaders = {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`
    };

    // Is the add/edit window open, and for which artwork? None means a new one.
    const [showEditor, setShowEditor] = useState(false);
    const [editingArtwork, setEditingArtwork] = useState(null);

    // What is typed in the add/edit window
    const [title, setTitle] = useState("");
    const [description, setDescription] = useState("");
    const [imageUrl, setImageUrl] = useState("");
    const [category, setCategory] = useState("LANDSCAPE");
    const [featured, setFeatured] = useState(false);

    // Loads the messages from the contact form
    const fetchMessages = async () => {
        try {
            setLoadingMessages(true);
            const response = await fetch(`${API_URL}/api/v1/contact`, {
                headers: requestHeaders
            });
            await ensureOk(response, "Failed to load messages");
            const data = await response.json();
            setMessages(data || []);
        } catch (error) {
            console.error("Error fetching messages:", error);
            toast.error(error.message || "Failed to load messages");
        } finally {
            setLoadingMessages(false);
        }
    };

    const openMessages = () => {
        setShowMessages(true);
        fetchMessages();
    };

    // Loads the current page of artworks, and again after every change
    useEffect(() => {
        let active = true;
        const fetchArtworks = async () => {
            try {
                const response = await fetch(
                    `${API_URL}/api/v1/artworks?page=${currentPage}&size=10`
                );
                await ensureOk(response, "Failed to load artworks");
                const data = await response.json();
                if (active) setResult({ key, artworks: data.content || [], totalPages: data.totalPages || 0 });
            } catch (error) {
                console.error("Error fetching artworks:", error);
                if (active) {
                    setResult({ key, artworks: [], totalPages: 0 });
                    toast.error(error.message || "Failed to load artworks");
                }
            }
        };

        fetchArtworks();
        return () => { active = false; };
    }, [currentPage, key]);

    // "Add artwork" opens the window with empty fields...
    const openCreate = () => {
        setEditingArtwork(null);
        setTitle("");
        setDescription("");
        setImageUrl("");
        setCategory("LANDSCAPE");
        setFeatured(false);
        setShowEditor(true);
    };

    // ...and "Edit" opens it filled in with that artwork's details
    const openEdit = (artwork) => {
        setEditingArtwork(artwork);
        setTitle(artwork.title);
        setDescription(artwork.description);
        setImageUrl(artwork.imageUrl);
        setCategory(artwork.category);
        setFeatured(artwork.featured);
        setShowEditor(true);
    };

    // Runs when a picture is chosen: checks it, uploads it, and fills in its address
    const handleFileUpload = async (e) => {
        const file = e.target.files[0];
        if (!file) return;

        const allowedTypes = ["image/jpeg", "image/png", "image/webp", "image/gif"];
        if (!allowedTypes.includes(file.type)) {
            const message = "Only image files are allowed.";
            setUploadError(message);
            toast.error(message);
            return;
        }

        if (file.size > 10 * 1024 * 1024) {
            const message = "Image must be 10MB or smaller.";
            setUploadError(message);
            toast.error(message);
            return;
        }

        setUploading(true);
        setUploadError("");
        const formData = new FormData();
        formData.append("file", file);

        // Give up after 20 seconds instead of waiting forever
        const controller = new AbortController();
        const timeoutId = window.setTimeout(() => controller.abort(), 20000);

        try {
            const response = await fetch(`${API_URL}/api/v1/images/upload`, {
                method: "POST",
                headers: {
                    Authorization: `Bearer ${token}` // no Content-Type here, browser sets it for FormData
                },
                body: formData,
                signal: controller.signal
            });

            const data = await response.json().catch(() => ({}));
            if (!response.ok) {
                const message = data.error || data.message || "Upload failed";
                setUploadError(message);
                throw new Error(message);
            }

            setImageUrl(data.url);
            setUploadError("");
            toast.success("Image uploaded");
        } catch (error) {
            console.error("Error uploading image:", error);
            const message = error.name === "AbortError"
                ? "Upload timed out. Please try again."
                : error.message || "Failed to upload image";
            setUploadError(message);
            toast.error(message);
        } finally {
            window.clearTimeout(timeoutId);
            setUploading(false);
        }
    };

    // Runs when "Save changes" is pressed
    const saveArtwork = async () => {
        // Catch missing fields here, before anything is sent
        if (title.trim().length < 2 || !description.trim() || !imageUrl.trim()) {
            toast.error("Please fill in Title (at least 2 characters), Description and Image URL");
            return;
        }

        const artworkData = {
            title,
            description,
            imageUrl,
            category,
            featured
        };

        setSaving(true);

        try {
            // PUT changes an existing artwork, POST adds a new one
            if (editingArtwork) {
                const response = await fetch(
                    `${API_URL}/api/v1/artworks/${editingArtwork.id}`,
                    {
                        method: "PUT",
                        headers: requestHeaders,
                        body: JSON.stringify(artworkData)
                    }
                );
                await ensureOk(response, "Failed to save artwork");
                toast.success("Artwork updated");
            } else {
                const response = await fetch(
                    `${API_URL}/api/v1/artworks`,
                    {
                        method: "POST",
                        headers: requestHeaders,
                        body: JSON.stringify(artworkData)
                    }
                );
                await ensureOk(response, "Failed to save artwork");
                toast.success("Artwork added");
            }

            setShowEditor(false);
            setEditingArtwork(null);
            reload();
        } catch (error) {
            console.error("Error saving artwork:", error);
            toast.error(error.message || "Failed to save artwork");
        } finally {
            setSaving(false);
        }
    };

    // Runs when "Delete" is pressed; asks first, because it cannot be undone
    const deleteArtwork = async (id) => {
        if (!window.confirm("Are you sure you want to delete this artwork?")) {
            return;
        }

        try {
            const response = await fetch(
                `${API_URL}/api/v1/artworks/${id}`,
                {
                    method: "DELETE",
                    headers: requestHeaders
                }
            );
            await ensureOk(response, "Failed to delete artwork");
            toast.success("Artwork deleted");
            reload();
        } catch (error) {
            console.error("Error deleting artwork:", error);
            toast.error(error.message || "Failed to delete artwork");
        }
    };

    return (
        <div className="max-w-6xl mx-auto relative">

            {/* Page title and the main buttons */}
            <div className="max-w-6xl mx-auto flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-10 border-b border-stone-800 pb-6">
                <div>
                    <h1 className="text-4xl font-medium tracking-tight text-white">
                        Admin dashboard
                    </h1>
                    <p className="text-sm text-stone-400 mt-1">Add, edit and remove artworks, edit the About page, and read contact messages</p>
                </div>

                <div className="flex flex-wrap gap-3">
                    <Link
                        to="/admin/about"
                        className="btn-secondary"
                    >
                        About page
                    </Link>

                    <button
                        onClick={openMessages}
                        className="btn-secondary"
                    >
                        Messages
                    </button>

                    <button
                        onClick={openCreate}
                        className="btn-primary"
                    >
                        Add artwork
                    </button>
                </div>
            </div>

            <div className="max-w-6xl mx-auto">
                {/* The add/edit window, on top of the page */}
                {showEditor && (
                    <div className="fixed inset-0 z-40 flex items-center justify-center p-4 bg-stone-950/80">
                        <div className="bg-stone-900 border border-stone-700 rounded-xl w-full max-w-2xl overflow-hidden">

                            {/* Window title */}
                            <div className="px-6 py-4 border-b border-stone-800">
                                <h3 className="text-xl font-medium text-white">
                                    {editingArtwork ? "Edit artwork" : "Add artwork"}
                                </h3>
                            </div>

                            {/* The fields to fill in */}
                            <div className="p-6 grid grid-cols-1 md:grid-cols-2 gap-4 max-h-[70vh] overflow-y-auto">
                                <div className="md:col-span-2">
                                    <label className="block text-sm font-medium text-stone-300 mb-2">Title *</label>
                                    <input
                                        type="text"
                                        value={title}
                                        onChange={(e) => setTitle(e.target.value)}
                                        className="field"
                                        placeholder="Pink Static"
                                    />
                                </div>

                                <div className="md:col-span-2">
                                    <label className="block text-sm font-medium text-stone-300 mb-2">Description *</label>
                                    <textarea
                                        value={description}
                                        maxLength={1000}
                                        onChange={(e) => setDescription(e.target.value)}
                                        rows="3"
                                        className="field resize-none"
                                        placeholder="What it shows, how it was made"
                                    />
                                </div>

                                <div className="md:col-span-2">
                                    <label className="block text-sm font-medium text-stone-300 mb-2">
                                        Upload image
                                    </label>
                                    <input
                                        type="file"
                                        accept="image/*"
                                        onChange={handleFileUpload}
                                        disabled={uploading}
                                        className="w-full bg-stone-950 border border-stone-700 rounded-lg px-4 py-2 text-white text-sm file:mr-4 file:py-1.5 file:px-3 file:rounded-md file:border-0 file:bg-stone-800 file:text-white file:font-medium file:cursor-pointer hover:file:bg-pink-500"
                                    />
                                    {uploading && <p className="text-sm text-stone-300 mt-2">Uploading…</p>}
                                    {uploadError && <p className="text-sm text-rose-400 mt-2">{uploadError}</p>}
                                </div>

                                <div className="md:col-span-2">
                                    <label className="block text-sm font-medium text-stone-300 mb-2">Image URL *</label>
                                    <input
                                        type="text"
                                        value={imageUrl}
                                        onChange={(e) => setImageUrl(e.target.value)}
                                        className="field"
                                        placeholder="https://example.com/image.jpg"
                                    />
                                </div>

                                <div>
                                    <label className="block text-sm font-medium text-stone-300 mb-2">Category</label>
                                    <select
                                        value={category}
                                        onChange={(e) => setCategory(e.target.value)}
                                        className="field"
                                    >
                                        {CATEGORIES.map(({ value, label }) => (
                                            <option key={value} value={value}>{label}</option>
                                        ))}
                                    </select>
                                </div>

                                <div className="flex items-center justify-start bg-stone-950 border border-stone-800 rounded-lg p-3">
                                    <label className="flex items-center gap-2 cursor-pointer text-sm font-medium text-stone-300">
                                        <input
                                            type="checkbox"
                                            checked={featured}
                                            onChange={(e) => setFeatured(e.target.checked)}
                                            className="w-4 h-4 rounded text-pink-600 focus:ring-pink-500 bg-stone-900 border-stone-700 accent-pink-500"
                                        />
                                        Featured on the gallery
                                    </label>
                                </div>
                            </div>

                            {/* Cancel and Save */}
                            <div className="bg-stone-950 border-t border-stone-800 px-6 py-4 flex justify-end gap-3">
                                <button
                                    onClick={() => setShowEditor(false)}
                                    className="btn-secondary"
                                >
                                    Cancel
                                </button>
                                <button
                                    onClick={saveArtwork}
                                    disabled={saving}
                                    className="btn-primary"
                                >
                                    {saving ? "Saving…" : "Save changes"}
                                </button>
                            </div>

                        </div>
                    </div>
                )}

                {/* The messages window */}
                {showMessages && (
                    <div className="fixed inset-0 z-40 flex items-center justify-center p-4 bg-stone-950/80">
                        <div className="bg-stone-900 border border-stone-700 rounded-xl w-full max-w-2xl overflow-hidden">

                            <div className="px-6 py-4 border-b border-stone-800 flex justify-between items-center">
                                <h3 className="text-xl font-medium text-white">Contact messages</h3>
                                <button
                                    onClick={() => setShowMessages(false)}
                                    aria-label="Close messages"
                                    className="cursor-pointer p-1 text-stone-400 transition-colors hover:text-white"
                                >
                                    <Close />
                                </button>
                            </div>

                            <div className="p-6 max-h-[70vh] overflow-y-auto space-y-4">
                                {loadingMessages ? (
                                    <div className="flex flex-col items-center justify-center py-12">
                                        <div className="w-8 h-8 border-2 border-stone-400 border-t-transparent rounded-full animate-spin mb-3"></div>
                                        <p className="text-stone-400 text-sm">Loading messages…</p>
                                    </div>
                                ) : messages.length === 0 ? (
                                    <p className="text-center text-stone-400 text-sm py-8">No messages yet.</p>
                                ) : (
                                    messages.map((msg, idx) => (
                                        <div key={idx} className="bg-stone-950 border border-stone-800 rounded-lg p-4">
                                            <div className="flex justify-between items-start mb-2">
                                                <div>
                                                    <p className="font-medium text-stone-200">{msg.name}</p>
                                                    <p className="text-xs text-stone-400">{msg.email}</p>
                                                </div>
                                                {msg.createdAt && (
                                                    <span className="text-xs text-stone-400 whitespace-nowrap">
                                                        {new Date(msg.createdAt).toLocaleString()}
                                                    </span>
                                                )}
                                            </div>
                                            <p className="text-sm text-stone-300 whitespace-pre-wrap">{msg.message}</p>
                                        </div>
                                    ))
                                )}
                            </div>

                            <div className="bg-stone-950 border-t border-stone-800 px-6 py-4 flex justify-end">
                                <button
                                    onClick={() => setShowMessages(false)}
                                    className="btn-secondary"
                                >
                                    Close
                                </button>
                            </div>
                        </div>
                    </div>
                )}

                {/* The table of artworks */}
                {loading ? (
                    <div className="flex flex-col items-center justify-center py-20 bg-stone-900 border border-stone-800 rounded-xl">
                        <div className="w-10 h-10 border-2 border-stone-400 border-t-transparent rounded-full animate-spin mb-4"></div>
                        <p className="text-stone-400 font-medium">Loading artworks…</p>
                    </div>
                ) : (
                    <div className="bg-stone-900 border border-stone-800 rounded-xl overflow-hidden">
                        <div className="overflow-x-auto">
                            <table className="w-full text-left border-collapse">
                                <thead>
                                    <tr className="bg-stone-950 border-b border-stone-800 text-stone-400 text-sm">
                                        <th className="py-3 px-6 font-medium">Preview</th>
                                        <th className="py-3 px-6 font-medium">Title</th>
                                        <th className="py-3 px-6 font-medium">Category</th>
                                        <th className="py-3 px-6 text-right font-medium">Actions</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-stone-800/60">
                                    {artworks.map((artwork) => (
                                        <tr key={artwork.id} className="transition-colors hover:bg-stone-800/40">
                                            <td className="py-4 px-6">
                                                <div className="w-14 h-14 rounded-lg overflow-hidden bg-stone-950 border border-stone-800">
                                                    <img
                                                        src={artwork.imageUrl}
                                                        alt={artwork.title}
                                                        className="h-full w-full object-cover"
                                                        // A broken picture leaves the dark box empty
                                                        onError={(e) => { e.currentTarget.style.visibility = "hidden" }}
                                                    />
                                                </div>
                                            </td>
                                            <td className="py-4 px-6 font-medium text-stone-200 max-w-xs truncate">
                                                {artwork.title}
                                                {artwork.featured && (
                                                    <span className="mt-1 block text-sm font-normal text-stone-400">Featured</span>
                                                )}
                                            </td>
                                            <td className="py-4 px-6 text-sm text-stone-400 font-medium">
                                                <span className="text-stone-300">
                                                    {categoryLabel(artwork.category)}
                                                </span>
                                            </td>
                                            <td className="py-4 px-6 text-right space-x-2 whitespace-nowrap">
                                                <button
                                                    onClick={() => openEdit(artwork)}
                                                    className="btn-secondary !h-9 !px-4 text-sm"
                                                >
                                                    Edit
                                                </button>
                                                <button
                                                    onClick={() => deleteArtwork(artwork.id)}
                                                    className="btn !h-9 border border-stone-700 !px-4 text-sm text-rose-400 hover:border-rose-400"
                                                >
                                                    Delete
                                                </button>
                                            </td>
                                        </tr>
                                    ))}
                                    {artworks.length === 0 && (
                                        <tr>
                                            <td colSpan="4" className="text-center py-12 text-stone-400 text-sm">
                                                No artworks on this page.
                                            </td>
                                        </tr>
                                    )}
                                </tbody>
                            </table>
                        </div>
                    </div>
                )}

                {/* Previous and next page of the table */}
                <div className="flex justify-between items-center mt-6">
                    <button
                        disabled={currentPage === 0}
                        onClick={() => setCurrentPage(currentPage - 1)}
                        className="btn-secondary gap-2 text-sm"
                    >
                        <ArrowLeft /> Previous
                    </button>

                    <span className="text-sm tabular-nums text-stone-400">
                        Page {currentPage + 1} of {totalPages || 1}
                    </span>

                    <button
                        disabled={currentPage >= totalPages - 1}
                        onClick={() => setCurrentPage(currentPage + 1)}
                        className="btn-secondary gap-2 text-sm"
                    >
                        Next <ArrowRight />
                    </button>
                </div>
            </div>
        </div>
    );
}

export default AdminDashboard;
