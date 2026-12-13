import { useEffect, useMemo, useState } from "react";
import { Film, Heart, Search, Star, X } from "lucide-react";

const API_KEY = "78b24a0d";
const BASE_URL = "https://www.omdbapi.com/";
const FAVORITES_KEY = "assignment10_omdb_favorites_v1";

export default function App() {
  const [query, setQuery] = useState("avengers");
  const [debouncedQuery, setDebouncedQuery] = useState("avengers");
  const [page, setPage] = useState(1);

  const [movies, setMovies] = useState([]);
  const [totalResults, setTotalResults] = useState(0);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  const [selectedMovie, setSelectedMovie] = useState(null);
  const [detailsLoading, setDetailsLoading] = useState(false);
  const [detailsError, setDetailsError] = useState("");

  const [favorites, setFavorites] = useState(() => {
    try {
      const saved = localStorage.getItem(FAVORITES_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch (err) {
      console.error("Failed to read favorites from localStorage:", err);
    }
    return [];
  });

  useEffect(() => {
    try {
      localStorage.setItem(FAVORITES_KEY, JSON.stringify(favorites));
    } catch (err) {
      console.error("Failed to save favorites to localStorage:", err);
    }
  }, [favorites]);

  // Debounce search query (450ms)
  useEffect(() => {
    const timer = setTimeout(() => {
      const trimmed = query.trim();
      setDebouncedQuery(trimmed);
      setPage(1);
    }, 450);

    return () => clearTimeout(timer);
  }, [query]);

  // Fetch movies list from OMDb
  useEffect(() => {
    if (!debouncedQuery) {
      setMovies([]);
      setTotalResults(0);
      setErrorMsg("");
      return;
    }

    const controller = new AbortController();

    async function searchMovies() {
      setLoading(true);
      setErrorMsg("");
      try {
        const url = `${BASE_URL}?apikey=${API_KEY}&s=${encodeURIComponent(
          debouncedQuery
        )}&page=${page}`;
        const res = await fetch(url, { signal: controller.signal });
        if (!res.ok) {
          throw new Error("Network error while fetching movies.");
        }
        const data = await res.json();

        if (data.Response === "True") {
          setMovies(Array.isArray(data.Search) ? data.Search : []);
          setTotalResults(Number(data.totalResults) || 0);
          setErrorMsg("");
        } else {
          setMovies([]);
          setTotalResults(0);
          setErrorMsg(data.Error || "No movies found.");
        }
      } catch (err) {
        if (err.name !== "AbortError") {
          setMovies([]);
          setTotalResults(0);
          setErrorMsg("Unable to fetch movies right now. Please try again.");
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    searchMovies();
    return () => controller.abort();
  }, [debouncedQuery, page]);

  const totalPages = useMemo(() => {
    return Math.max(1, Math.ceil(totalResults / 10));
  }, [totalResults]);

  const favoriteIds = useMemo(() => {
    return new Set(favorites.map((m) => m.imdbID));
  }, [favorites]);

  const openMovieDetails = async (imdbID) => {
    setDetailsLoading(true);
    setDetailsError("");
    setSelectedMovie({ imdbID, Title: "Loading details..." });

    try {
      const url = `${BASE_URL}?apikey=${API_KEY}&i=${encodeURIComponent(
        imdbID
      )}&plot=full`;
      const res = await fetch(url);
      if (!res.ok) {
        throw new Error("Failed to load movie details.");
      }
      const data = await res.json();
      if (data.Response === "True") {
        setSelectedMovie(data);
      } else {
        setDetailsError(data.Error || "Movie details unavailable.");
      }
    } catch {
      setDetailsError("Could not fetch movie details. Please try again.");
    } finally {
      setDetailsLoading(false);
    }
  };

  const toggleFavorite = (movie) => {
    if (!movie?.imdbID) return;
    setFavorites((prev) => {
      const exists = prev.some((item) => item.imdbID === movie.imdbID);
      if (exists) {
        return prev.filter((item) => item.imdbID !== movie.imdbID);
      }
      const minimalItem = {
        imdbID: movie.imdbID,
        Title: movie.Title,
        Year: movie.Year,
        Poster: movie.Poster,
        Type: movie.Type,
      };
      return [minimalItem, ...prev];
    });
  };

  return (
    <div className="app-container">
      {/* Header */}
      <header className="header">
        <div>
          <h1 style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <Film size={28} /> Movie Search App
          </h1>
          <p>Search movies via OMDb API, view ratings & details, paginate & save favorites</p>
        </div>
      </header>

      {/* Search Bar */}
      <div className="controls-bar">
        <div style={{ position: "relative", flex: 1, minWidth: 240 }}>
          <input
            type="text"
            className="search-input"
            style={{ width: "100%", paddingLeft: 38 }}
            placeholder="Search movies (e.g., Inception, Avengers, Interstellar)..."
            aria-label="Search movies"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
          <Search
            size={17}
            style={{
              position: "absolute",
              left: 12,
              top: "50%",
              transform: "translateY(-50%)",
              color: "#94a3b8",
              pointerEvents: "none",
            }}
          />
        </div>

        {query && (
          <button
            type="button"
            className="btn"
            onClick={() => {
              setQuery("");
              setDebouncedQuery("");
              setPage(1);
            }}
          >
            <X size={16} /> Clear
          </button>
        )}
      </div>

      {/* Favorites Section */}
      <section className="fav-section" aria-label="Favorite Movies">
        <div className="fav-header">
          <span style={{ display: "flex", alignItems: "center", gap: 7 }}>
            <Heart size={17} color="#f59e0b" fill="#f59e0b" /> Favorites ({favorites.length})
          </span>
          {favorites.length > 0 && (
            <span style={{ fontSize: "0.8rem", color: "#94a3b8", fontWeight: 400 }}>
              Click a favorite to view details
            </span>
          )}
        </div>

        {favorites.length === 0 ? (
          <p style={{ fontSize: "0.86rem", color: "#94a3b8" }}>
            No favorite movies yet. Click &ldquo;Favorite&rdquo; on any movie card to save it here.
          </p>
        ) : (
          <div className="fav-chips">
            {favorites.map((fav) => (
              <button
                key={fav.imdbID}
                type="button"
                className="fav-chip"
                onClick={() => openMovieDetails(fav.imdbID)}
                title={`View details for ${fav.Title}`}
              >
                <Star size={13} color="#f59e0b" fill="#f59e0b" />
                <span>
                  {fav.Title} ({fav.Year})
                </span>
              </button>
            ))}
          </div>
        )}
      </section>

      {/* Status Messages */}
      {!debouncedQuery && !loading && (
        <div className="status-box">Type a movie name in the search box above to start searching.</div>
      )}

      {loading && <div className="status-box">Searching movies...</div>}

      {!loading && errorMsg && (
        <div className="status-box error-box">{errorMsg}</div>
      )}

      {/* Movies Grid */}
      {!loading && !errorMsg && movies.length > 0 && (
        <>
          <div className="movies-grid">
            {movies.map((movie) => {
              const isFav = favoriteIds.has(movie.imdbID);
              const hasPoster = movie.Poster && movie.Poster !== "N/A";

              return (
                <article key={movie.imdbID} className="movie-card">
                  {hasPoster ? (
                    <img
                      src={movie.Poster}
                      alt={movie.Title}
                      className="poster-img"
                      onClick={() => openMovieDetails(movie.imdbID)}
                    />
                  ) : (
                    <div
                      className="no-poster"
                      onClick={() => openMovieDetails(movie.imdbID)}
                    >
                      No Poster Available
                    </div>
                  )}

                  <div className="movie-body">
                    <h2
                      className="movie-title"
                      onClick={() => openMovieDetails(movie.imdbID)}
                    >
                      {movie.Title}
                    </h2>
                    <div className="movie-meta">
                      {movie.Year} • {movie.Type?.toUpperCase()}
                    </div>

                    <div className="card-actions">
                      <button
                        type="button"
                        className="btn btn-primary btn-sm"
                        onClick={() => openMovieDetails(movie.imdbID)}
                      >
                        Details
                      </button>

                      <button
                        type="button"
                        className={`btn btn-sm ${isFav ? "btn-fav-active" : ""}`}
                        onClick={() => toggleFavorite(movie)}
                        aria-pressed={isFav}
                      >
                        <Heart
                          size={14}
                          color={isFav ? "#f59e0b" : "currentColor"}
                          fill={isFav ? "#f59e0b" : "none"}
                        />
                        {isFav ? "Saved" : "Favorite"}
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>

          {/* Pagination */}
          <nav className="pagination" aria-label="Pagination">
            <button
              type="button"
              className="btn"
              disabled={page <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
            >
              Previous
            </button>

            <span className="page-info">
              Page <strong>{page}</strong> of <strong>{totalPages}</strong> ({totalResults} results)
            </span>

            <button
              type="button"
              className="btn"
              disabled={page >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            >
              Next
            </button>
          </nav>
        </>
      )}

      {/* Movie Details Modal */}
      {selectedMovie && (
        <div
          className="modal-backdrop"
          role="dialog"
          aria-modal="true"
          onClick={() => setSelectedMovie(null)}
        >
          <div className="modal-card" onClick={(e) => e.stopPropagation()}>
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                marginBottom: 14,
              }}
            >
              <h2 style={{ fontSize: "1.25rem" }}>{selectedMovie.Title}</h2>
              <button
                type="button"
                className="btn"
                style={{ padding: "6px 10px" }}
                onClick={() => setSelectedMovie(null)}
              >
                <X size={16} /> Close
              </button>
            </div>

            {detailsLoading && <div className="status-box">Loading movie details...</div>}

            {!detailsLoading && detailsError && (
              <div className="status-box error-box">{detailsError}</div>
            )}

            {!detailsLoading && !detailsError && selectedMovie.Year && (
              <div className="modal-grid">
                <div>
                  {selectedMovie.Poster && selectedMovie.Poster !== "N/A" ? (
                    <img
                      src={selectedMovie.Poster}
                      alt={selectedMovie.Title}
                      style={{ width: "100%", borderRadius: 10 }}
                    />
                  ) : (
                    <div className="no-poster" style={{ borderRadius: 10 }}>
                      No Poster Available
                    </div>
                  )}

                  <button
                    type="button"
                    className={`btn ${
                      favoriteIds.has(selectedMovie.imdbID) ? "btn-fav-active" : "btn-primary"
                    }`}
                    style={{ width: "100%", marginTop: 10 }}
                    onClick={() => toggleFavorite(selectedMovie)}
                  >
                    <Heart
                      size={15}
                      fill={favoriteIds.has(selectedMovie.imdbID) ? "#f59e0b" : "none"}
                    />
                    {favoriteIds.has(selectedMovie.imdbID)
                      ? "Remove from Favorites"
                      : "Add to Favorites"}
                  </button>
                </div>

                <div>
                  <div className="detail-row">
                    <span className="detail-label">Year: </span>
                    {selectedMovie.Year} | <span className="detail-label">Rated: </span>
                    {selectedMovie.Rated} | <span className="detail-label">Runtime: </span>
                    {selectedMovie.Runtime}
                  </div>
                  <div className="detail-row">
                    <span className="detail-label">Genre: </span>
                    {selectedMovie.Genre}
                  </div>
                  <div className="detail-row">
                    <span className="detail-label">Director: </span>
                    {selectedMovie.Director}
                  </div>
                  <div className="detail-row">
                    <span className="detail-label">Actors: </span>
                    {selectedMovie.Actors}
                  </div>
                  <div className="detail-row">
                    <span className="detail-label">IMDb Rating: </span>
                    <strong style={{ color: "#fcd34d" }}>{selectedMovie.imdbRating}</strong> / 10 (
                    {selectedMovie.imdbVotes} votes)
                  </div>
                  {selectedMovie.Awards && selectedMovie.Awards !== "N/A" && (
                    <div className="detail-row">
                      <span className="detail-label">Awards: </span>
                      {selectedMovie.Awards}
                    </div>
                  )}
                  <div className="detail-row" style={{ marginTop: 10 }}>
                    <span className="detail-label">Plot: </span>
                    <p style={{ marginTop: 4, color: "#e2e8f0" }}>{selectedMovie.Plot}</p>
                  </div>

                  {Array.isArray(selectedMovie.Ratings) && selectedMovie.Ratings.length > 0 && (
                    <div style={{ marginTop: 12 }}>
                      <span className="detail-label">Ratings:</span>
                      <div className="ratings-list">
                        {selectedMovie.Ratings.map((r) => (
                          <span key={r.Source} className="rating-pill">
                            <strong>{r.Source}:</strong> {r.Value}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}