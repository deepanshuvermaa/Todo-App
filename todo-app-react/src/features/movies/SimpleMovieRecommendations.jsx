import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import SmartMovieService from '@/services/SmartMovieService';
import { Film, Star, Heart, Search, RefreshCw } from 'lucide-react';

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

  const loadRecommendations = async () => {
    setLoading(true);
    try {
      const result = await SmartMovieService.getRecommendations(filters);
      if (result.success) {
        setMovies(result.movies);
        setMessage(result.message);
      }
    } catch (error) {
      console.error('Error loading recommendations:', error);
      setMessage('Unable to load recommendations');
    }
    setLoading(false);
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
    <div className="movie-recommendations max-w-[1440px] mx-auto space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold tracking-tight text-gray-900 dark:text-white">Movie Recommendations</h1>
        <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
          {hasSearched ? message : "Select your preferences and we'll curate movies for you"}
        </p>
      </div>

      {/* Filter Section */}
      <div className="p-6 life-panel">
        <h3 className="text-base font-semibold text-gray-900 dark:text-white mb-4">Select Preferences</h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400 mb-2">Genre</label>
            <select
              value={filters.genre}
              onChange={(e) => handleGenreSelect(e.target.value)}
              className="input-field"
            >
              {genres.map(genre => (
                <option key={genre.value} value={genre.value}>{genre.label}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400 mb-2">Year Range</label>
            <select
              value={filters.year}
              onChange={(e) => handleYearSelect(e.target.value)}
              className="input-field"
            >
              {years.map(year => (
                <option key={year.value} value={year.value}>{year.label}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400 mb-2">Language</label>
            <select
              value={filters.language}
              onChange={(e) => handleLanguageSelect(e.target.value)}
              className="input-field"
            >
              {languages.map(lang => (
                <option key={lang.value} value={lang.value}>{lang.label}</option>
              ))}
            </select>
          </div>
        </div>

        <div className="mt-5 flex justify-start">
          <button
            onClick={searchMovies}
            disabled={loading}
            className="btn-primary px-6 py-2.5 inline-flex items-center gap-2 disabled:opacity-50"
          >
            <Search size={16} />
            <span>{loading ? 'Curating...' : 'Find Movies'}</span>
          </button>
        </div>
      </div>

      {/* Loading State */}
      {loading && (
        <div className="flex flex-col items-center justify-center py-12">
          <div className="animate-spin rounded-full h-12 w-12 border-2 border-indigo-600 border-t-transparent" />
          <p className="mt-4 text-sm font-medium text-gray-600 dark:text-gray-400">
            Curating recommendations...
          </p>
        </div>
      )}

      {/* Movies Grid */}
      {!loading && hasSearched && movies.length > 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {movies.map((movie, index) => (
            <motion.div
              key={movie.id}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.04 }}
              className="life-panel overflow-hidden group cursor-pointer"
            >
              <div className="relative aspect-[2/3] bg-gray-200 dark:bg-[#1A1A1D]">
                <img
                  src={movie.poster}
                  alt={movie.title}
                  className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                  loading="lazy"
                  onError={(e) => {
                    e.target.style.display = 'none';
                  }}
                />

                <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/40 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-200 flex flex-col items-center justify-end p-4">
                  <div className="w-full">
                    <p className="text-white text-xs mb-3 line-clamp-3">{movie.overview}</p>
                    <button
                      onClick={() => toggleFavorite(movie)}
                      className="w-full py-2 bg-white/15 backdrop-blur-xs rounded-lg flex items-center justify-center gap-2 hover:bg-white/25 transition text-white text-xs font-semibold"
                    >
                      <Heart size={14} className={favorites.includes(movie.title) ? 'fill-rose-500 text-rose-500' : 'text-white'} />
                      <span>{favorites.includes(movie.title) ? 'Favorited' : 'Add to Favorites'}</span>
                    </button>
                  </div>
                </div>

                <div className="absolute top-3 right-3 bg-black/75 backdrop-blur-xs text-white px-2.5 py-1 rounded-full font-semibold text-xs flex items-center gap-1">
                  <Star size={12} className="fill-amber-400 text-amber-400" />
                  <span>{movie.rating}</span>
                </div>
              </div>

              <div className="p-4">
                <h4 className="font-semibold text-base mb-2 line-clamp-2 text-gray-900 dark:text-white leading-snug">
                  {movie.title}
                </h4>
                <div className="flex items-center gap-2 text-xs mb-2">
                  <span className="px-2 py-0.5 bg-indigo-50 dark:bg-indigo-500/15 text-indigo-700 dark:text-indigo-300 rounded-md font-medium">
                    {movie.year}
                  </span>
                  <span className="px-2 py-0.5 bg-gray-100 dark:bg-white/[0.06] text-gray-600 dark:text-gray-300 rounded-md font-medium">
                    {movie.runtime}
                  </span>
                </div>
                {Array.isArray(movie.genres) && movie.genres.length > 0 && (
                  <div className="flex flex-wrap gap-1">
                    {movie.genres.slice(0, 2).map((genre, idx) => (
                      <span key={idx} className="text-xs px-2 py-0.5 bg-gray-100 dark:bg-white/[0.06] text-gray-600 dark:text-gray-300 rounded-md">
                        {genre.trim()}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            </motion.div>
          ))}
        </div>
      )}

      {!loading && hasSearched && movies.length > 0 && (
        <div className="flex justify-center pt-2">
          <button
            onClick={searchAgain}
            className="btn-secondary inline-flex items-center gap-2"
          >
            <RefreshCw size={15} />
            <span>Load More Recommendations</span>
          </button>
        </div>
      )}

      {!loading && hasSearched && movies.length === 0 && (
        <div className="life-panel p-12 text-center">
          <Film size={32} className="mx-auto text-gray-400 mb-3" />
          <p className="text-base font-medium text-gray-700 dark:text-gray-300">No movies found matching your criteria</p>
          <p className="text-sm text-gray-500 mt-1">Try adjusting your filters and searching again.</p>
        </div>
      )}

      {!loading && !hasSearched && (
        <div className="life-panel p-12 text-center">
          <Film size={32} className="mx-auto text-gray-400 mb-3" />
          <p className="text-base font-medium text-gray-700 dark:text-gray-300">Select your preferences above</p>
          <p className="text-sm text-gray-500 mt-1">Choose Genre, Year Range, and Language to generate curated picks.</p>
        </div>
      )}

      {hasSearched && favorites.length > 0 && (
        <div className="p-4 life-panel flex items-center gap-2 text-sm font-medium text-gray-700 dark:text-gray-200">
          <Heart size={15} className="fill-rose-500 text-rose-500" />
          <span>You have {favorites.length} favorite movie{favorites.length > 1 ? 's' : ''} saved</span>
        </div>
      )}
    </div>
  );
};

export default SimpleMovieRecommendations;