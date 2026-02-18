import { useState, useEffect } from "react";
import { useNavigate, Link } from "react-router-dom";
import axios from "axios";

function Admin() {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [message, setMessage] = useState({ type: "", text: "" });
  const navigate = useNavigate();

  const [formData, setFormData] = useState({
    title: "",
    description: "",
    duration: "",
    genre: "",
    release_year: "",
    rating: "",
    video: null,
    thumbnail: null,
  });

  useEffect(() => {
    checkUser();
  }, []);

  const checkUser = async () => {
    try {
      const response = await axios.get("/api/auth/user", {
        withCredentials: true,
      });
      if (!response.data.user) {
        navigate("/login");
      } else if (!response.data.user.is_admin) {
        navigate("/");
      } else {
        setUser(response.data.user);
      }
      setLoading(false);
    } catch (error) {
      console.error("Error checking user:", error);
      navigate("/login");
    }
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleFileChange = (e) => {
    const { name, files } = e.target;
    setFormData((prev) => ({ ...prev, [name]: files[0] }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setUploading(true);
    setMessage({ type: "", text: "" });

    try {
      const data = new FormData();
      data.append("title", formData.title);
      data.append("description", formData.description);
      data.append("duration", formData.duration);
      data.append("genre", formData.genre);
      data.append("release_year", formData.release_year);
      data.append("rating", formData.rating);
      if (formData.video) {
        data.append("video", formData.video);
      }
      if (formData.thumbnail) {
        data.append("thumbnail", formData.thumbnail);
      }

      const response = await axios.post("/api/movies", data, {
        headers: {
          "Content-Type": "multipart/form-data",
        },
        withCredentials: true,
      });

      setMessage({ type: "success", text: "Movie uploaded successfully!" });
      setFormData({
        title: "",
        description: "",
        duration: "",
        genre: "",
        release_year: "",
        rating: "",
        video: null,
        thumbnail: null,
      });

      // Reset file inputs
      document.getElementById("video").value = "";
      document.getElementById("thumbnail").value = "";
    } catch (error) {
      console.error("Error uploading movie:", error);
      setMessage({
        type: "error",
        text: error.response?.data?.error || "Failed to upload movie",
      });
    } finally {
      setUploading(false);
    }
  };

  if (loading) {
    return (
      <div className="loading">
        <div className="spinner"></div>
      </div>
    );
  }

  return (
    <div className="admin-page">
      <h1>Admin Dashboard - Upload Movie</h1>

      {message.text && (
        <div
          className={`message ${message.type}`}
          style={{
            padding: "15px",
            marginBottom: "20px",
            borderRadius: "4px",
            backgroundColor: message.type === "success" ? "#4CAF50" : "#f44336",
            color: "white",
          }}
        >
          {message.text}
        </div>
      )}

      <form onSubmit={handleSubmit} className="admin-form">
        <div className="form-group">
          <label htmlFor="title">Movie Title *</label>
          <input
            type="text"
            id="title"
            name="title"
            value={formData.title}
            onChange={handleChange}
            required
          />
        </div>

        <div className="form-group">
          <label htmlFor="description">Description</label>
          <textarea
            id="description"
            name="description"
            value={formData.description}
            onChange={handleChange}
          ></textarea>
        </div>

        <div className="form-group">
          <label htmlFor="duration">Duration (e.g., 2h 30m)</label>
          <input
            type="text"
            id="duration"
            name="duration"
            value={formData.duration}
            onChange={handleChange}
          />
        </div>

        <div className="form-group">
          <label htmlFor="genre">Genre</label>
          <select
            id="genre"
            name="genre"
            value={formData.genre}
            onChange={handleChange}
          >
            <option value="">Select Genre</option>
            <option value="Action">Action</option>
            <option value="Comedy">Comedy</option>
            <option value="Drama">Drama</option>
            <option value="Horror">Horror</option>
            <option value="Sci-Fi">Sci-Fi</option>
            <option value="Thriller">Thriller</option>
            <option value="Romance">Romance</option>
            <option value="Animation">Animation</option>
          </select>
        </div>

        <div className="form-group">
          <label htmlFor="release_year">Release Year</label>
          <input
            type="number"
            id="release_year"
            name="release_year"
            value={formData.release_year}
            onChange={handleChange}
            min="1900"
            max="2030"
          />
        </div>

        <div className="form-group">
          <label htmlFor="rating">Rating (0-10)</label>
          <input
            type="number"
            id="rating"
            name="rating"
            value={formData.rating}
            onChange={handleChange}
            min="0"
            max="10"
            step="0.1"
          />
        </div>

        <div className="form-group">
          <label>Thumbnail Image *</label>
          <label className="file-input-wrapper">
            <input
              type="file"
              id="thumbnail"
              name="thumbnail"
              accept="image/*"
              onChange={handleFileChange}
              required
            />
            <span>
              {formData.thumbnail
                ? formData.thumbnail.name
                : "Click to upload thumbnail"}
            </span>
          </label>
        </div>

        <div className="form-group">
          <label>Video File *</label>
          <label className="file-input-wrapper">
            <input
              type="file"
              id="video"
              name="video"
              accept="video/*"
              onChange={handleFileChange}
              required
            />
            <span>
              {formData.video ? formData.video.name : "Click to upload video"}
            </span>
          </label>
        </div>

        <button
          type="submit"
          className="btn btn-primary"
          disabled={uploading}
          style={{ width: "100%" }}
        >
          {uploading ? "Uploading..." : "Upload Movie"}
        </button>
      </form>
    </div>
  );
}

export default Admin;
