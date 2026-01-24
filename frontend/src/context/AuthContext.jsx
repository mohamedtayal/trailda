import { createContext, useContext, useState, useEffect } from 'react';
import { api } from '../services/api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    checkAuth();
  }, []);

  const checkAuth = async () => {
    try {
      const { data } = await api.me();
      setUser(data.user);
      setProfile(data.profile);
    } catch (error) {
      setUser(null);
      setProfile(null);
    } finally {
      setLoading(false);
    }
  };

  const login = async (email, password) => {
    const { data } = await api.login(email, password);
    setUser(data.user);
    if (data.hasProfile) {
      const profileData = await api.getMyProfile();
      setProfile(profileData.data);
    }
    return data;
  };

  const signup = async (email, password) => {
    const { data } = await api.signup(email, password);
    setUser({ id: data.userId, email });
    return data;
  };

  const logout = async () => {
    await api.logout();
    setUser(null);
    setProfile(null);
  };

  const updateProfile = (newProfile) => {
    setProfile(newProfile);
  };

  const value = {
    user,
    profile,
    loading,
    isAuthenticated: !!user,
    hasProfile: !!profile,
    login,
    signup,
    logout,
    updateProfile,
    checkAuth
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within AuthProvider');
  return context;
};
