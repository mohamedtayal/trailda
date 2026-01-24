import { useState, useEffect } from 'react';
import { Heart, X, RefreshCw, MapPin, AlertCircle } from 'lucide-react';
import { api } from '../services/api';

export default function Discovery() {
  const [profiles, setProfiles] = useState([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [matchPopup, setMatchPopup] = useState(null);
  const [swiping, setSwiping] = useState(null);

  useEffect(() => {
    loadProfiles();
  }, []);

  const loadProfiles = async () => {
    setLoading(true);
    setError('');
    try {
      const { data } = await api.getDiscoveryFeed(20);
      setProfiles(data.profiles);
      setCurrentIndex(0);
    } catch (err) {
      setError(err.message || 'Failed to load profiles');
    } finally {
      setLoading(false);
    }
  };

  const handleLike = async () => {
    if (swiping || !profiles[currentIndex]) return;
    setSwiping('like');

    try {
      const { data } = await api.likeUser(profiles[currentIndex].user_id);
      if (data.isMatch) {
        setMatchPopup(profiles[currentIndex]);
      }
      nextProfile();
    } catch (err) {
      setError(err.message || 'Failed to like');
    } finally {
      setSwiping(null);
    }
  };

  const handlePass = async () => {
    if (swiping || !profiles[currentIndex]) return;
    setSwiping('pass');

    try {
      await api.passUser(profiles[currentIndex].user_id);
      nextProfile();
    } catch (err) {
      setError(err.message || 'Failed to pass');
    } finally {
      setSwiping(null);
    }
  };

  const nextProfile = () => {
    if (currentIndex < profiles.length - 1) {
      setCurrentIndex(currentIndex + 1);
    } else {
      loadProfiles();
    }
  };

  const currentProfile = profiles[currentIndex];

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-4 border-primary-500 border-t-transparent"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 p-4">
      <div className="max-w-md mx-auto">
        <h1 className="text-2xl font-bold text-center mb-4">Discover</h1>

        {error && (
          <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg flex items-center gap-2 text-red-700">
            <AlertCircle className="w-5 h-5" />
            <span className="text-sm">{error}</span>
          </div>
        )}

        {!currentProfile ? (
          <div className="card p-8 text-center">
            <div className="text-6xl mb-4">🔍</div>
            <h2 className="text-xl font-semibold mb-2">No more profiles</h2>
            <p className="text-gray-600 mb-4">Check back later for new people</p>
            <button onClick={loadProfiles} className="btn btn-primary">
              <RefreshCw className="w-4 h-4 mr-2" /> Refresh
            </button>
          </div>
        ) : (
          <>
            <div className={`card relative overflow-hidden transition-transform duration-300 ${
              swiping === 'like' ? 'translate-x-full rotate-12' : 
              swiping === 'pass' ? '-translate-x-full -rotate-12' : ''
            }`}>
              {/* Photo */}
              <div className="relative aspect-[3/4]">
                <img
                  src={currentProfile.photos?.[0]?.url || currentProfile.primary_photo || '/placeholder.svg'}
                  alt={currentProfile.name}
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent" />
                
                {/* Info overlay */}
                <div className="absolute bottom-0 left-0 right-0 p-4 text-white">
                  <h2 className="text-2xl font-bold">{currentProfile.name}, {currentProfile.age}</h2>
                  {currentProfile.location && (
                    <p className="flex items-center gap-1 text-white/80">
                      <MapPin className="w-4 h-4" /> {currentProfile.location}
                    </p>
                  )}
                </div>
              </div>

              {/* Bio */}
              {currentProfile.bio && (
                <div className="p-4">
                  <p className="text-gray-700">{currentProfile.bio}</p>
                </div>
              )}
            </div>

            {/* Action buttons */}
            <div className="flex justify-center gap-6 mt-6">
              <button
                onClick={handlePass}
                disabled={swiping}
                className="w-16 h-16 rounded-full bg-white shadow-lg flex items-center justify-center text-gray-400 hover:text-red-500 hover:scale-110 transition-all"
              >
                <X className="w-8 h-8" />
              </button>
              <button
                onClick={handleLike}
                disabled={swiping}
                className="w-16 h-16 rounded-full bg-primary-500 shadow-lg flex items-center justify-center text-white hover:bg-primary-600 hover:scale-110 transition-all"
              >
                <Heart className="w-8 h-8" />
              </button>
            </div>
          </>
        )}

        {/* Match popup */}
        {matchPopup && (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
            <div className="card p-8 text-center max-w-sm w-full animate-bounce-in">
              <div className="text-6xl mb-4">🎉</div>
              <h2 className="text-2xl font-bold text-primary-500 mb-2">It's a Match!</h2>
              <p className="text-gray-600 mb-4">You and {matchPopup.name} liked each other</p>
              <div className="flex gap-3">
                <button onClick={() => setMatchPopup(null)} className="btn btn-secondary flex-1">
                  Keep Swiping
                </button>
                <button
                  onClick={() => {
                    setMatchPopup(null);
                    window.location.href = '/matches';
                  }}
                  className="btn btn-primary flex-1"
                >
                  Send Message
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
