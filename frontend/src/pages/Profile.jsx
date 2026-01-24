import { useState, useEffect } from 'react';
import { Camera, X, AlertCircle, Check } from 'lucide-react';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';

export default function Profile() {
  const { profile: authProfile, updateProfile } = useAuth();
  const [profile, setProfile] = useState(null);
  const [photos, setPhotos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [form, setForm] = useState({
    name: '',
    bio: '',
    looking_for: 'all',
    location: ''
  });

  useEffect(() => {
    loadProfile();
  }, []);

  const loadProfile = async () => {
    try {
      const { data } = await api.getMyProfile();
      setProfile(data);
      setPhotos(data.photos || []);
      setForm({
        name: data.name || '',
        bio: data.bio || '',
        looking_for: data.looking_for || 'all',
        location: data.location || ''
      });
    } catch (err) {
      setError(err.message || 'Failed to load profile');
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const handleSave = async () => {
    setSaving(true);
    setError('');
    setSuccess('');

    try {
      const { data } = await api.updateProfile(form);
      setProfile(data);
      updateProfile(data);
      setSuccess('Profile updated!');
      setTimeout(() => setSuccess(''), 3000);
    } catch (err) {
      setError(err.message || 'Failed to update profile');
    } finally {
      setSaving(false);
    }
  };

  const handlePhotoUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    if (photos.length >= 6) {
      setError('Maximum 6 photos allowed');
      return;
    }

    try {
      const { data } = await api.uploadPhoto(file);
      setPhotos([...photos, data]);
    } catch (err) {
      setError(err.message || 'Failed to upload photo');
    }
  };

  const removePhoto = async (photoId) => {
    try {
      await api.deletePhoto(photoId);
      setPhotos(photos.filter(p => p.id !== photoId));
    } catch (err) {
      setError(err.message || 'Failed to remove photo');
    }
  };

  const setPrimary = async (photoId) => {
    try {
      await api.setPrimaryPhoto(photoId);
      setPhotos(photos.map(p => ({ ...p, is_primary: p.id === photoId ? 1 : 0 })));
    } catch (err) {
      setError(err.message || 'Failed to set primary photo');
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
      <div className="max-w-md mx-auto">
        <h1 className="text-2xl font-bold mb-6">Edit Profile</h1>

        {error && (
          <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg flex items-center gap-2 text-red-700">
            <AlertCircle className="w-5 h-5" />
            <span className="text-sm">{error}</span>
          </div>
        )}

        {success && (
          <div className="mb-4 p-3 bg-green-50 border border-green-200 rounded-lg flex items-center gap-2 text-green-700">
            <Check className="w-5 h-5" />
            <span className="text-sm">{success}</span>
          </div>
        )}

        <div className="card p-6 space-y-6">
          {/* Photos */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Photos</label>
            <div className="grid grid-cols-3 gap-2">
              {photos.map(photo => (
                <div key={photo.id} className="relative aspect-square group">
                  <img src={photo.url} alt="" className="w-full h-full object-cover rounded-lg" />
                  {photo.is_primary ? (
                    <span className="absolute top-1 left-1 bg-primary-500 text-white text-xs px-2 py-0.5 rounded">
                      Main
                    </span>
                  ) : (
                    <button
                      onClick={() => setPrimary(photo.id)}
                      className="absolute top-1 left-1 bg-black/50 text-white text-xs px-2 py-0.5 rounded opacity-0 group-hover:opacity-100 transition-opacity"
                    >
                      Set main
                    </button>
                  )}
                  <button
                    onClick={() => removePhoto(photo.id)}
                    className="absolute -top-2 -right-2 bg-red-500 text-white rounded-full p-1 opacity-0 group-hover:opacity-100 transition-opacity"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              ))}
              {photos.length < 6 && (
                <label className="aspect-square border-2 border-dashed border-gray-300 rounded-lg flex flex-col items-center justify-center cursor-pointer hover:border-primary-500 transition-colors">
                  <Camera className="w-8 h-8 text-gray-400" />
                  <span className="text-xs text-gray-400 mt-1">Add</span>
                  <input type="file" accept="image/*" onChange={handlePhotoUpload} className="hidden" />
                </label>
              )}
            </div>
          </div>

          {/* Name */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Name</label>
            <input
              type="text"
              name="name"
              value={form.name}
              onChange={handleChange}
              className="input"
              maxLength={50}
            />
          </div>

          {/* Bio */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Bio</label>
            <textarea
              name="bio"
              value={form.bio}
              onChange={handleChange}
              className="input min-h-[100px]"
              maxLength={500}
            />
            <p className="text-xs text-gray-400 mt-1">{form.bio.length}/500</p>
          </div>

          {/* Location */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Location</label>
            <input
              type="text"
              name="location"
              value={form.location}
              onChange={handleChange}
              className="input"
              placeholder="City, State"
            />
          </div>

          {/* Looking for */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Interested in</label>
            <select name="looking_for" value={form.looking_for} onChange={handleChange} className="input">
              <option value="all">Everyone</option>
              <option value="male">Men</option>
              <option value="female">Women</option>
              <option value="other">Other</option>
            </select>
          </div>

          <button onClick={handleSave} disabled={saving} className="btn btn-primary w-full">
            {saving ? 'Saving...' : 'Save Changes'}
          </button>
        </div>
      </div>
    </div>
  );
}
