import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import axios from "axios";

function Home() {
  const [movies, setMovies] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    fetchMovies();
  }, []);

  const fetchMovies = async () => {
    try {
      setLoading(true);
      const response = await axios.get("/api/movies");
      setMovies(response.data);
      setLoading(false);
    } catch (error) {
      console.error("Error fetching movies:", error);
      setError("Failed to load movies");
      setLoading(false);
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
      <div className="movies-section">
        <p>{error}</p>
      </div>
    );
  }

  return (
    <div>
      <div className="hero">
        <div className="hero-content">
          <h1>Unlimited Movies, TV Shows & More</h1>
          <p>Watch anywhere. Cancel anytime.</p>
          <Link to="/login" className="btn btn-primary">
            Get Started
          </Link>
        </div>
      </div>

      <div className="movies-section">
        <h2>Popular Movies</h2>
        <div className="movies-grid">
          {movies.map((movie) => (
            <Link
              to={`/movie/${movie.id}`}
              key={movie.id}
              className="movie-card"
            >
              <img
                src={
                  movie.thumbnail
                    ? movie.thumbnail
                    : "https://via.placeholder.com/250x350"
                }
                alt={movie.title}
                className="movie-thumbnail"
              />
              <div className="movie-info">
                <h3>{movie.title}</h3>
                <div className="movie-meta">
                  <span>{movie.release_year}</span>
                  <span>{movie.duration}</span>
                  <span>⭐ {movie.rating}</span>
                </div>
              </div>
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}

export default Home;
