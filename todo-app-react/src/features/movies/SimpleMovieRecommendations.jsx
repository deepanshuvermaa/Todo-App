import React, { useState, useEffect } from 'react';
import Screen from '@/components/Screen';
import SmartMovieService from '@/services/SmartMovieService';

const SimpleMovieRecommendations = () => {
  const [movies, setMovies] = useState([]);
  const [loading, setLoading] = useState(false);
  const [hasSearched, setHasSearched] = useState(false);
  const [filters, setFilters] = useState({
    genre: '',
    year: '',
    language: ''
  });
  const [message, setMessage] = useState('');
  const [favorites, setFavorites] = useState([]);
  const [searchCount, setSearchCount] = useState(0);

  // Language options
  const languages = [
    { value: '', label: 'Select Language' },
    { value: 'english', label: 'English' },
    { value: 'hindi', label: 'Hindi' },
    { value: 'spanish', label: 'Spanish' },
    { value: 'french', label: 'French' },
    { value: 'korean', label: 'Korean' },
    { value: 'japanese', label: 'Japanese' },
    { value: 'chinese', label: 'Chinese' },
    { value: 'german', label: 'German' },
    { value: 'italian', label: 'Italian' },
    { value: 'other', label: 'Other' }
  ];

  // Genre options
  const genres = [
    { value: '', label: 'Select Genre' },
    { value: 'action', label: 'Action' },
    { value: 'comedy', label: 'Comedy' },
    { value: 'drama', label: 'Drama' },
    { value: 'horror', label: 'Horror' },
    { value: 'romance', label: 'Romance' },
    { value: 'sci-fi', label: 'Sci-Fi' },
    { value: 'thriller', label: 'Thriller' },
    { value: 'animation', label: 'Animation' },
    { value: 'adventure', label: 'Adventure' },
    { value: 'fantasy', label: 'Fantasy' },
    { value: 'mystery', label: 'Mystery' },
    { value: 'documentary', label: 'Documentary' }
  ];

  // Year options (decades)
  const years = [
    { value: '', label: 'Select Year Range' },
    { value: '2020', label: '2020s' },
    { value: '2010', label: '2010s' },
    { value: '2000', label: '2000s' },
    { value: '1990', label: '1990s' },
    { value: '1980', label: '1980s' },
    { value: '1970', label: '1970s' }
  ];

  // Load favorites on mount
  useEffect(() => {
    loadFavorites();
  }, []);

  // Don't auto-load recommendations

  const searchMovies = async () => {
    // Check if all filters are selected
    if (!filters.genre || !filters.year || !filters.language) {
      alert('Please select all filters: Genre, Year Range, and Language');
      return;
    }

    setLoading(true);
    setHasSearched(true);

    // Simulate curating delay for better UX
    await new Promise(resolve => setTimeout(resolve, 2000));

    try {
      const result = await SmartMovieService.getRecommendations({
        ...filters,
        limit: 6,
        offset: searchCount * 6 // For getting different results
      });
      if (result.success) {
        setMovies(result.movies.slice(0, 6)); // Ensure only 6 movies
        setMessage('We\'ve curated these recommendations specially for you');
        setSearchCount(prev => prev + 1);
      }
    } catch (error) {
      console.error('Error loading recommendations:', error);
      setMessage('Unable to load recommendations');
    }
    setLoading(false);
  };

  const searchAgain = async () => {
    await searchMovies();
  };

  const loadFavorites = async () => {
    try {
      const favs = await SmartMovieService.getFavorites();
      setFavorites(Array.isArray(favs) ? favs.map((f) => f.movieName) : []);
    } catch {
      setFavorites([]);
    }
  };

  const toggleFavorite = async (movie) => {
    const isFav = favorites.includes(movie.title);

    if (isFav) {
      await SmartMovieService.removeFavorite(movie.title);
      setFavorites(prev => prev.filter(f => f !== movie.title));
    } else {
      await SmartMovieService.saveFavorite(movie);
      setFavorites(prev => [...prev, movie.title]);
    }
  };

  const handleGenreSelect = (genre) => {
    setFilters(prev => ({ ...prev, genre }));
  };

  const handleYearSelect = (year) => {
    setFilters(prev => ({ ...prev, year }));
  };

  const handleLanguageSelect = (language) => {
    setFilters(prev => ({ ...prev, language }));
  };

  return (
    <Screen title="Movies" meta={hasSearched ? message : 'Pick a genre, year, and language.'}>

      <div className="life-toolbar">
        <select className="life-select" aria-label="Genre" value={filters.genre} onChange={(e) => handleGenreSelect(e.target.value)}>
          {genres.map((item) => (
            <option key={item.value || 'genre'} value={item.value}>{item.label}</option>
          ))}
        </select>
        <select className="life-select" aria-label="Year range" value={filters.year} onChange={(e) => handleYearSelect(e.target.value)}>
          {years.map((item) => (
            <option key={item.value || 'year'} value={item.value}>{item.label}</option>
          ))}
        </select>
        <select className="life-select" aria-label="Language" value={filters.language} onChange={(e) => handleLanguageSelect(e.target.value)}>
          {languages.map((item) => (
            <option key={item.value || 'language'} value={item.value}>{item.label}</option>
          ))}
        </select>
        <button type="button" className="lw-btn lw-btn-primary lw-btn-small" disabled={loading} onClick={searchMovies}>
          {loading ? 'Finding…' : 'Find movies'}
        </button>
      </div>

      {loading && <p className="life-quiet">Finding movies…</p>}

      {/* Movies Grid */}
      {!loading && hasSearched && movies.length > 0 && (
        <div>
          {movies.map((movie) => (
            <div key={movie.id} className="life-movie-row">
              <img
                src={movie.poster}
                alt=""
                loading="lazy"
                onError={(e) => {
                  e.target.style.display = 'none';
                }}
              />
              <div>
                <strong>{movie.title}</strong>
                <p className="life-quiet">
                  {[movie.year, movie.runtime, movie.rating ? `${movie.rating}` : null]
                    .filter(Boolean)
                    .join(' · ')}
                </p>
                {movie.overview ? <p className="life-quiet">{movie.overview}</p> : null}
              </div>
              <button
                type="button"
                className="life-text-btn"
                onClick={() => toggleFavorite(movie)}
              >
                {favorites.includes(movie.title) ? 'Saved' : 'Save'}
              </button>
            </div>
          ))}
        </div>
      )}

      {!loading && hasSearched && movies.length > 0 && (
        <div className="flex justify-center pt-2">
          <button type="button" onClick={searchAgain} className="life-text-btn">
            Load more
          </button>
        </div>
      )}

      {!loading && hasSearched && movies.length === 0 && (
        <p className="life-quiet">No movies match those filters.</p>
      )}

      {!loading && !hasSearched && (
        <p className="life-quiet">Choose a genre, year, and language, then find movies.</p>
      )}

      {hasSearched && favorites.length > 0 && (
        <p className="life-quiet">
          {favorites.length} favorite{favorites.length > 1 ? 's' : ''} saved
        </p>
      )}
    </Screen>
  );
};

export default SimpleMovieRecommendations;