import { useState, useEffect } from "react";
import { toast } from "react-hot-toast";
import { Link } from "react-router-dom";
import API_URL from "../config";
import { readError } from "../api";
import { CATEGORIES, categoryLabel } from "../categories";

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

    // =========================
    // CONTACT MESSAGES STATE
    // =========================
    const [messages, setMessages] = useState([]);
    const [showMessages, setShowMessages] = useState(false);
    const [loadingMessages, setLoadingMessages] = useState(false);

    // =========================
    // UPLOAD STATE
    // =========================
    const [uploading, setUploading] = useState(false);
    const [uploadError, setUploadError] = useState("");
    const [saving, setSaving] = useState(false);

    // =========================
    // DATA STATE
    // =========================
    const [result, setResult] = useState(null);
    const [currentPage, setCurrentPage] = useState(0);
    const [version, setVersion] = useState(0); // raised after a change, to load the list again

    const key = `${currentPage}#${version}`;
    const loading = result?.key !== key;
    const artworks = result?.artworks ?? [];
    const totalPages = result?.totalPages ?? 0;
    const reload = () => setVersion(current => current + 1);

    const requestHeaders = {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`
    };

    // =========================
    // MODAL STATE
    // =========================
    const [showEditor, setShowEditor] = useState(false);
    const [editingArtwork, setEditingArtwork] = useState(null);

    // =========================
    // FORM STATE
    // =========================
    const [title, setTitle] = useState("");
    const [description, setDescription] = useState("");
    const [imageUrl, setImageUrl] = useState("");
    const [category, setCategory] = useState("LANDSCAPE");
    const [featured, setFeatured] = useState(false);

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

    // =========================
    // FETCH OPERATION
    // =========================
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

    // =========================
    // MODE SWITCHERS (CREATE / EDIT)
    // =========================
    const openCreate = () => {
        setEditingArtwork(null);
        setTitle("");
        setDescription("");
        setImageUrl("");
        setCategory("LANDSCAPE");
        setFeatured(false);
        setShowEditor(true);
    };

    const openEdit = (artwork) => {
        setEditingArtwork(artwork);
        setTitle(artwork.title);
        setDescription(artwork.description);
        setImageUrl(artwork.imageUrl);
        setCategory(artwork.category);
        setFeatured(artwork.featured);
        setShowEditor(true);
    };
    // =========================
    // UPLOAD IMAGE OPERATION
    // =========================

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
            toast.success("Image uploaded successfully!");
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

    // =========================
    // SAVE OPERATION (POST / PUT)
    // =========================
    const saveArtwork = async () => {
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
                toast.success("Artwork updated successfully!");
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
                toast.success("New artwork added successfully!");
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

    // =========================
    // DELETE OPERATION
    // =========================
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
            toast.success("Artwork deleted successfully!");
            reload();
        } catch (error) {
            console.error("Error deleting artwork:", error);
            toast.error(error.message || "Failed to delete artwork");
        }
    };

    return (
        <div className="max-w-7xl mx-auto relative">

            {/* HEADER AREA */}
            <div className="max-w-7xl mx-auto flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-10 border-b border-stone-800 pb-6">
                <div>
                    <h1 className="text-4xl font-bold tracking-tight text-white">
                        Admin Dashboard
                    </h1>
                    <p className="text-sm text-stone-400 mt-1">Add, edit and remove artworks, edit the About page, and read contact messages</p>
                </div>

                <div className="flex flex-wrap gap-3">
                    <Link
                        to="/admin/about"
                        className="border border-stone-700 hover:border-stone-500 text-stone-200 hover:text-white font-medium py-2.5 px-5 rounded-lg transition-colors"
                    >
                        About page
                    </Link>

                    <button
                        onClick={openMessages}
                        className="cursor-pointer border border-stone-700 hover:border-stone-500 text-stone-200 hover:text-white font-medium py-2.5 px-5 rounded-lg transition-colors"
                    >
                        Messages
                    </button>

                    <button
                        onClick={openCreate}
                        className="cursor-pointer bg-pink-600 hover:bg-pink-500 text-white font-medium py-2.5 px-5 rounded-lg transition-colors"
                    >
                        Add artwork
                    </button>
                </div>
            </div>

            <div className="max-w-7xl mx-auto">
                {/* =========================
                    THE MODAL / FORM EDITOR
                   ========================= */}
                {showEditor && (
                    <div className="fixed inset-0 z-40 flex items-center justify-center p-4 bg-stone-950/80 backdrop-blur-sm">
                        <div className="bg-stone-900 border border-stone-700 rounded-lg w-full max-w-2xl overflow-hidden">

                            {/* Modal Banner */}
                            <div className="px-6 py-4 border-b border-stone-800">
                                <h3 className="text-xl font-bold text-white">
                                    {editingArtwork ? "Edit artwork" : "Add artwork"}
                                </h3>
                            </div>

                            {/* Form Inputs Grid */}
                            <div className="p-6 grid grid-cols-1 md:grid-cols-2 gap-4 max-h-[70vh] overflow-y-auto">
                                <div className="md:col-span-2">
                                    <label className="block text-xs font-bold text-stone-300 mb-1">Title *</label>
                                    <input
                                        type="text"
                                        value={title}
                                        onChange={(e) => setTitle(e.target.value)}
                                        className="w-full bg-stone-950 border border-stone-700 rounded-lg px-4 py-2 text-white focus:outline-none focus:border-pink-500 transition"
                                        placeholder="Artwork Title"
                                    />
                                </div>

                                <div className="md:col-span-2">
                                    <label className="block text-xs font-bold text-stone-300 mb-1">Description *</label>
                                    <textarea
                                        value={description}
                                        maxLength={1000}
                                        onChange={(e) => setDescription(e.target.value)}
                                        rows="3"
                                        className="w-full bg-stone-950 border border-stone-700 rounded-lg px-4 py-2 text-white focus:outline-none focus:border-pink-500 transition resize-none"
                                        placeholder="Write an insightful narrative for this piece..."
                                    />
                                </div>

                                <div className="md:col-span-2">
                                    <label className="block text-xs font-bold text-stone-300 mb-1">
                                        Upload Image
                                    </label>
                                    <input
                                        type="file"
                                        accept="image/*"
                                        onChange={handleFileUpload}
                                        disabled={uploading}
                                        className="w-full bg-stone-950 border border-stone-700 rounded-lg px-4 py-2 text-white text-sm file:mr-4 file:py-1.5 file:px-3 file:rounded-md file:border-0 file:bg-pink-600 file:text-white file:font-semibold file:cursor-pointer hover:file:bg-pink-500"
                                    />
                                    {uploading && <p className="text-xs text-pink-300 mt-1">Uploading...</p>}
                                    {uploadError && <p className="text-xs text-rose-400 mt-1">{uploadError}</p>}
                                </div>

                                <div className="md:col-span-2">
                                    <label className="block text-xs font-bold text-stone-300 mb-1">Image URL *</label>
                                    <input
                                        type="text"
                                        value={imageUrl}
                                        onChange={(e) => setImageUrl(e.target.value)}
                                        className="w-full bg-stone-950 border border-stone-700 rounded-lg px-4 py-2 text-white focus:outline-none focus:border-pink-500 transition text-sm"
                                        placeholder="https://example.com/image.jpg"
                                    />
                                </div>

                                <div>
                                    <label className="block text-xs font-bold text-stone-300 mb-1">Category</label>
                                    <select
                                        value={category}
                                        onChange={(e) => setCategory(e.target.value)}
                                        className="w-full bg-stone-950 border border-stone-700 rounded-lg px-4 py-2 text-white focus:outline-none focus:border-pink-500 transition"
                                    >
                                        {CATEGORIES.map(({ value, label }) => (
                                            <option key={value} value={value}>{label}</option>
                                        ))}
                                    </select>
                                </div>

                                <div className="flex items-center justify-start bg-stone-950 border border-stone-800 rounded-lg p-3">
                                    <label className="flex items-center gap-2 cursor-pointer text-sm font-semibold text-stone-300">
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

                            {/* Modal Actions Footer */}
                            <div className="bg-stone-950 border-t border-stone-800 px-6 py-4 flex justify-end gap-3">
                                <button
                                    onClick={() => setShowEditor(false)}
                                    className="cursor-pointer bg-stone-800 hover:bg-stone-700 text-stone-300 px-5 py-2.5 rounded-lg font-medium transition"
                                >
                                    Cancel
                                </button>
                                <button
                                    onClick={saveArtwork}
                                    disabled={saving}
                                    className="cursor-pointer bg-pink-600 hover:bg-pink-500 text-white px-6 py-2.5 rounded-lg font-medium transition-colors disabled:opacity-60 disabled:cursor-not-allowed"
                                >
                                    {saving ? "Saving..." : "Save Changes"}
                                </button>
                            </div>

                        </div>
                    </div>
                )}
                {showMessages && (
                    <div className="fixed inset-0 z-40 flex items-center justify-center p-4 bg-stone-950/80 backdrop-blur-sm">
                        <div className="bg-stone-900 border border-stone-700 rounded-lg w-full max-w-2xl overflow-hidden">

                            <div className="px-6 py-4 border-b border-stone-800 flex justify-between items-center">
                                <h3 className="text-xl font-bold text-white">Contact messages</h3>
                                <button
                                    onClick={() => setShowMessages(false)}
                                    className="cursor-pointer text-stone-300 hover:text-white text-2xl leading-none"
                                >
                                    &times;
                                </button>
                            </div>

                            <div className="p-6 max-h-[70vh] overflow-y-auto space-y-4">
                                {loadingMessages ? (
                                    <div className="flex flex-col items-center justify-center py-12">
                                        <div className="w-8 h-8 border-4 border-pink-500 border-t-transparent rounded-full animate-spin mb-3"></div>
                                        <p className="text-stone-400 text-sm">Loading messages...</p>
                                    </div>
                                ) : messages.length === 0 ? (
                                    <p className="text-center text-stone-500 text-sm py-8">No messages yet.</p>
                                ) : (
                                    messages.map((msg, idx) => (
                                        <div key={idx} className="bg-stone-950 border border-stone-800 rounded-lg p-4">
                                            <div className="flex justify-between items-start mb-2">
                                                <div>
                                                    <p className="font-semibold text-stone-200">{msg.name}</p>
                                                    <p className="text-xs text-stone-400">{msg.email}</p>
                                                </div>
                                                {msg.createdAt && (
                                                    <span className="text-[11px] text-stone-500 whitespace-nowrap">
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
                                    className="cursor-pointer bg-stone-800 hover:bg-stone-700 text-stone-300 px-5 py-2.5 rounded-lg font-medium transition"
                                >
                                    Close
                                </button>
                            </div>
                        </div>
                    </div>
                )}

                {/* =========================
                    THE ARTWORKS DATA TABLE
                   ========================= */}
                {loading ? (
                    <div className="flex flex-col items-center justify-center py-20 bg-stone-900 border border-stone-800 rounded-lg">
                        <div className="w-10 h-10 border-4 border-pink-500 border-t-transparent rounded-full animate-spin mb-4"></div>
                        <p className="text-stone-400 font-medium">Loading artworks...</p>
                    </div>
                ) : (
                    <div className="bg-stone-900 border border-stone-800 rounded-lg overflow-hidden">
                        <div className="overflow-x-auto">
                            <table className="w-full text-left border-collapse">
                                <thead>
                                    <tr className="bg-stone-950 border-b border-stone-800 text-stone-400 uppercase text-xs tracking-wider font-bold">
                                        <th className="py-4 px-6">Preview</th>
                                        <th className="py-4 px-6">Title</th>
                                        <th className="py-4 px-6">Category</th>
                                        <th className="py-4 px-6 text-right">Actions</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-stone-800/60">
                                    {artworks.map((artwork) => (
                                        <tr key={artwork.id} className="hover:bg-stone-800/40 transition duration-150">
                                            <td className="py-4 px-6">
                                                <div className="relative group w-14 h-14 rounded-lg overflow-hidden bg-stone-950 border border-stone-800">
                                                    <img
                                                        src={artwork.imageUrl}
                                                        alt={artwork.title}
                                                        className="w-full h-full object-cover group-hover:scale-105 transition duration-200"
                                                        onError={(e) => { e.target.src = "https://via.placeholder.com/80" }}
                                                    />
                                                </div>
                                            </td>
                                            <td className="py-4 px-6 font-semibold text-stone-200 max-w-xs truncate">
                                                {artwork.title}
                                                <div className="flex gap-1.5 mt-1">
                                                    {artwork.featured && (
                                                        <span className="text-[10px] bg-pink-950/60 border border-pink-700/50 text-pink-400 px-2 py-0.5 rounded-full font-bold uppercase tracking-wide">
                                                            ★ Featured
                                                        </span>
                                                    )}
                                                </div>
                                            </td>
                                            <td className="py-4 px-6 text-sm text-stone-400 font-medium">
                                                <span className="text-stone-300">
                                                    {categoryLabel(artwork.category)}
                                                </span>
                                            </td>
                                            <td className="py-4 px-6 text-right space-x-2 whitespace-nowrap">
                                                <button
                                                    onClick={() => openEdit(artwork)}
                                                    className="cursor-pointer border border-stone-700 hover:border-stone-500 text-stone-200 hover:text-white px-3.5 py-1.5 rounded-lg text-sm font-semibold transition"
                                                >
                                                    Edit
                                                </button>
                                                <button
                                                    onClick={() => deleteArtwork(artwork.id)}
                                                    className="cursor-pointer bg-rose-950/40 hover:bg-rose-900/60 text-rose-400 border border-rose-900/40 px-3.5 py-1.5 rounded-lg text-sm font-semibold transition"
                                                >
                                                    Delete
                                                </button>
                                            </td>
                                        </tr>
                                    ))}
                                    {artworks.length === 0 && (
                                        <tr>
                                            <td colSpan="4" className="text-center py-12 text-stone-500 text-sm">
                                                No artworks on this page.
                                            </td>
                                        </tr>
                                    )}
                                </tbody>
                            </table>
                        </div>
                    </div>
                )}

                {/* =========================
                    PAGINATION BAR
                   ========================= */}
                <div className="flex justify-between items-center mt-6 bg-stone-900 border border-stone-800 p-4 rounded-lg">
                    <button
                        disabled={currentPage === 0}
                        onClick={() => setCurrentPage(currentPage - 1)}
                        className="cursor-pointer px-4 py-2 bg-stone-950 border border-stone-800 rounded-lg text-sm font-semibold text-stone-300 disabled:opacity-40 disabled:cursor-not-allowed hover:bg-stone-800 transition"
                    >
                        ← Previous
                    </button>

                    <span className="text-xs font-bold text-stone-400 tracking-wider uppercase">
                        Page <span className="text-pink-300 font-mono text-sm">{currentPage + 1}</span> of <span className="text-stone-200 font-mono text-sm">{totalPages || 1}</span>
                    </span>

                    <button
                        disabled={currentPage >= totalPages - 1}
                        onClick={() => setCurrentPage(currentPage + 1)}
                        className="cursor-pointer px-4 py-2 bg-stone-950 border border-stone-800 rounded-lg text-sm font-semibold text-stone-300 disabled:opacity-40 disabled:cursor-not-allowed hover:bg-stone-800 transition"
                    >
                        Next →
                    </button>
                </div>
            </div>
        </div>
    );
}

export default AdminDashboard;