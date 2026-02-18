import { useState, useEffect } from "react";
import { useParams, Link } from "react-router-dom";
import axios from "axios";

function MoviePlayer() {
  const { id } = useParams();
  const [movie, setMovie] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    fetchMovie();
  }, [id]);

  const fetchMovie = async () => {
    try {
      setLoading(true);
      const response = await axios.get(`/api/movies/${id}`);
      setMovie(response.data);
      setLoading(false);
    } catch (error) {
      console.error("Error fetching movie:", error);
      setError("Failed to load movie");
      setLoading(false);
    }
  };

  const handleDownload = () => {
    if (movie && movie.video_url) {
      const link = document.createElement("a");
      link.href = movie.video_url;
      link.download = movie.title;
      link.target = "_blank";
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    }
  };

  if (loading) {
    return (
      <div className="loading">
        <div className="spinner"></div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="movie-player-page">
        <p>{error}</p>
        <Link to="/" className="btn btn-primary">
          Back to Home
        </Link>
      </div>
    );
  }

  if (!movie) {
    return (
      <div className="movie-player-page">
        <p>Movie not found</p>
        <Link to="/" className="btn btn-primary">
          Back to Home
        </Link>
      </div>
    );
  }

  return (
    <div className="movie-player-page">
      <div className="video-container">
        <video
          controls
          autoPlay={false}
          controlsList="nodownload"
          onContextMenu={(e) => e.preventDefault()}
        >
          <source src={movie.video_url} type="video/mp4" />
          Your browser does not support the video tag.
        </video>
      </div>

      <div className="movie-details">
        <h1>{movie.title}</h1>
        <div className="meta">
          <span>{movie.release_year}</span>
          <span>{movie.duration}</span>
          <span>{movie.genre}</span>
          <span>⭐ {movie.rating}</span>
        </div>
        <p className="description">{movie.description}</p>

        <button
          onClick={handleDownload}
          className="btn btn-primary download-btn"
        >
          Download Movie
        </button>
      </div>
    </div>
  );
}

export default MoviePlayer;
