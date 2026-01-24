import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { LogOut, Shield, Ban, AlertCircle, ChevronRight, Trash2 } from 'lucide-react';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';

export default function Settings() {
  const { logout, user } = useAuth();
  const navigate = useNavigate();
  const [blockedUsers, setBlockedUsers] = useState([]);
  const [showBlocked, setShowBlocked] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleLogout = async () => {
    await logout();
    navigate('/');
  };

  const loadBlockedUsers = async () => {
    setLoading(true);
    try {
      const { data } = await api.getBlockedUsers();
      setBlockedUsers(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleUnblock = async (userId) => {
    try {
      await api.unblockUser(userId);
      setBlockedUsers(blockedUsers.filter(u => u.user_id !== userId));
    } catch (err) {
      setError(err.message);
    }
  };

  useEffect(() => {
    if (showBlocked) {
      loadBlockedUsers();
    }
  }, [showBlocked]);

  return (
    <div className="min-h-screen bg-gray-50 p-4">
      <div className="max-w-md mx-auto">
        <h1 className="text-2xl font-bold mb-6">Settings</h1>

        {error && (
          <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg flex items-center gap-2 text-red-700">
            <AlertCircle className="w-5 h-5" />
            <span className="text-sm">{error}</span>
          </div>
        )}

        <div className="card divide-y">
          {/* Account section */}
          <div className="p-4">
            <h2 className="text-sm font-medium text-gray-500 mb-3">Account</h2>
            <p className="text-gray-700">{user?.email}</p>
          </div>

          {/* Privacy section */}
          <div className="p-4">
            <h2 className="text-sm font-medium text-gray-500 mb-3">Privacy & Safety</h2>
            
            <button
              onClick={() => setShowBlocked(!showBlocked)}
              className="w-full flex items-center justify-between py-2 text-left"
            >
              <div className="flex items-center gap-3">
                <Ban className="w-5 h-5 text-gray-400" />
                <span>Blocked Users</span>
              </div>
              <ChevronRight className={`w-5 h-5 text-gray-400 transition-transform ${showBlocked ? 'rotate-90' : ''}`} />
            </button>

            {showBlocked && (
              <div className="mt-2 ml-8 space-y-2">
                {loading ? (
                  <p className="text-gray-500 text-sm">Loading...</p>
                ) : blockedUsers.length === 0 ? (
                  <p className="text-gray-500 text-sm">No blocked users</p>
                ) : (
                  blockedUsers.map(blocked => (
                    <div key={blocked.user_id} className="flex items-center justify-between py-2">
                      <div className="flex items-center gap-2">
                        <img
                          src={blocked.photo || '/placeholder.svg'}
                          alt={blocked.name}
                          className="w-8 h-8 rounded-full object-cover"
                        />
                        <span className="text-sm">{blocked.name}</span>
                      </div>
                      <button
                        onClick={() => handleUnblock(blocked.user_id)}
                        className="text-primary-500 text-sm hover:text-primary-600"
                      >
                        Unblock
                      </button>
                    </div>
                  ))
                )}
              </div>
            )}
          </div>

          {/* Safety tips */}
          <div className="p-4">
            <div className="flex items-start gap-3">
              <Shield className="w-5 h-5 text-primary-500 flex-shrink-0 mt-0.5" />
              <div>
                <h3 className="font-medium">Safety Tips</h3>
                <ul className="text-sm text-gray-600 mt-2 space-y-1">
                  <li>• Never share personal financial information</li>
                  <li>• Meet in public places for first dates</li>
                  <li>• Tell a friend where you're going</li>
                  <li>• Report suspicious behavior</li>
                </ul>
              </div>
            </div>
          </div>

          {/* Logout */}
          <div className="p-4">
            <button
              onClick={handleLogout}
              className="w-full flex items-center gap-3 py-2 text-red-600 hover:text-red-700"
            >
              <LogOut className="w-5 h-5" />
              <span>Log out</span>
            </button>
          </div>
        </div>

        <p className="text-center text-gray-400 text-sm mt-8">
          HeartLink v1.0.0
        </p>
      </div>
    </div>
  );
}
