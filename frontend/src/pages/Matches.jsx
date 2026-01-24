import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { MessageCircle, Heart, AlertCircle } from 'lucide-react';
import { api } from '../services/api';

export default function Matches() {
  const [matches, setMatches] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    loadMatches();
  }, []);

  const loadMatches = async () => {
    try {
      const { data } = await api.getMatches();
      setMatches(data);
    } catch (err) {
      setError(err.message || 'Failed to load matches');
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-4 border-primary-500 border-t-transparent"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 p-4">
      <div className="max-w-2xl mx-auto">
        <h1 className="text-2xl font-bold mb-6">Matches</h1>

        {error && (
          <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg flex items-center gap-2 text-red-700">
            <AlertCircle className="w-5 h-5" />
            <span className="text-sm">{error}</span>
          </div>
        )}

        {matches.length === 0 ? (
          <div className="card p-8 text-center">
            <Heart className="w-16 h-16 text-gray-300 mx-auto mb-4" />
            <h2 className="text-xl font-semibold mb-2">No matches yet</h2>
            <p className="text-gray-600 mb-4">Keep swiping to find your match!</p>
            <Link to="/discover" className="btn btn-primary">
              Start Discovering
            </Link>
          </div>
        ) : (
          <div className="space-y-3">
            {matches.map(match => (
              <Link
                key={match.matchId}
                to={`/chat/${match.matchId}`}
                className="card flex items-center gap-4 p-4 hover:shadow-md transition-shadow"
              >
                <div className="relative">
                  <img
                    src={match.profile.primaryPhoto || '/placeholder.svg'}
                    alt={match.profile.name}
                    className="w-16 h-16 rounded-full object-cover"
                  />
                  {match.unreadCount > 0 && (
                    <span className="absolute -top-1 -right-1 bg-primary-500 text-white text-xs w-5 h-5 rounded-full flex items-center justify-center">
                      {match.unreadCount}
                    </span>
                  )}
                </div>

                <div className="flex-1 min-w-0">
                  <h3 className="font-semibold">{match.profile.name}, {match.profile.age}</h3>
                  {match.lastMessage ? (
                    <p className="text-gray-600 text-sm truncate">
                      {match.lastMessage.content}
                    </p>
                  ) : (
                    <p className="text-primary-500 text-sm">New match! Say hi 👋</p>
                  )}
                </div>

                <MessageCircle className="w-5 h-5 text-gray-400" />
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
