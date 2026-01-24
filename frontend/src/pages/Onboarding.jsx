import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Heart, Camera, AlertCircle, X } from 'lucide-react';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';

export default function Onboarding() {
  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [photos, setPhotos] = useState([]);
  const [form, setForm] = useState({
    name: '',
    birthdate: '',
    gender: '',
    bio: '',
    looking_for: 'all'
  });
  const { updateProfile } = useAuth();
  const navigate = useNavigate();

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const handlePhotoUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    if (photos.length >= 6) {
      setError('Maximum 6 photos allowed');
      return;
    }

    setLoading(true);
    setError('');

    try {
      const { data } = await api.uploadPhoto(file);
      setPhotos([...photos, data]);
    } catch (err) {
      setError(err.message || 'Failed to upload photo');
    } finally {
      setLoading(false);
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

  const handleSubmit = async () => {
    setError('');
    setLoading(true);

    try {
      const { data } = await api.createProfile(form);
      updateProfile(data);
      navigate('/discover');
    } catch (err) {
      setError(err.message || 'Failed to create profile');
    } finally {
      setLoading(false);
    }
  };

  const canProceed = () => {
    if (step === 1) return form.name && form.birthdate && form.gender;
    if (step === 2) return photos.length > 0;
    return true;
  };

  return (
    <div className="min-h-screen bg-gray-50 py-8 px-4">
      <div className="max-w-md mx-auto">
        <div className="flex justify-center items-center gap-2 mb-8">
          <Heart className="w-8 h-8 text-primary-500 fill-primary-500" />
          <span className="text-2xl font-bold text-gray-900">HeartLink</span>
        </div>

        {/* Progress */}
        <div className="flex gap-2 mb-8">
          {[1, 2, 3].map(s => (
            <div key={s} className={`flex-1 h-1 rounded-full ${s <= step ? 'bg-primary-500' : 'bg-gray-200'}`} />
          ))}
        </div>

        <div className="card p-6">
          {error && (
            <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg flex items-center gap-2 text-red-700">
              <AlertCircle className="w-5 h-5 flex-shrink-0" />
              <span className="text-sm">{error}</span>
            </div>
          )}

          {step === 1 && (
            <div className="space-y-4">
              <h2 className="text-xl font-bold">Tell us about yourself</h2>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Name</label>
                <input
                  type="text"
                  name="name"
                  value={form.name}
                  onChange={handleChange}
                  className="input"
                  placeholder="Your first name"
                  maxLength={50}
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Birthday</label>
                <input
                  type="date"
                  name="birthdate"
                  value={form.birthdate}
                  onChange={handleChange}
                  className="input"
                  max={new Date(Date.now() - 18 * 365.25 * 24 * 60 * 60 * 1000).toISOString().split('T')[0]}
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">I am</label>
                <select name="gender" value={form.gender} onChange={handleChange} className="input">
                  <option value="">Select...</option>
                  <option value="male">Male</option>
                  <option value="female">Female</option>
                  <option value="other">Other</option>
                </select>
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-4">
              <h2 className="text-xl font-bold">Add your photos</h2>
              <p className="text-gray-600 text-sm">Add at least 1 photo to continue</p>

              <div className="grid grid-cols-3 gap-2">
                {photos.map(photo => (
                  <div key={photo.id} className="relative aspect-square">
                    <img src={photo.url} alt="" className="w-full h-full object-cover rounded-lg" />
                    <button
                      onClick={() => removePhoto(photo.id)}
                      className="absolute -top-2 -right-2 bg-red-500 text-white rounded-full p-1"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                ))}
                {photos.length < 6 && (
                  <label className="aspect-square border-2 border-dashed border-gray-300 rounded-lg flex flex-col items-center justify-center cursor-pointer hover:border-primary-500 transition-colors">
                    <Camera className="w-8 h-8 text-gray-400" />
                    <span className="text-xs text-gray-400 mt-1">Add photo</span>
                    <input type="file" accept="image/*" onChange={handlePhotoUpload} className="hidden" />
                  </label>
                )}
              </div>
            </div>
          )}

          {step === 3 && (
            <div className="space-y-4">
              <h2 className="text-xl font-bold">Almost done!</h2>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Bio (optional)</label>
                <textarea
                  name="bio"
                  value={form.bio}
                  onChange={handleChange}
                  className="input min-h-[100px]"
                  placeholder="Tell others about yourself..."
                  maxLength={500}
                />
                <p className="text-xs text-gray-400 mt-1">{form.bio.length}/500</p>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">I'm interested in</label>
                <select name="looking_for" value={form.looking_for} onChange={handleChange} className="input">
                  <option value="all">Everyone</option>
                  <option value="male">Men</option>
                  <option value="female">Women</option>
                  <option value="other">Other</option>
                </select>
              </div>
            </div>
          )}

          <div className="flex gap-3 mt-6">
            {step > 1 && (
              <button onClick={() => setStep(step - 1)} className="btn btn-secondary flex-1">
                Back
              </button>
            )}
            {step < 3 ? (
              <button onClick={() => setStep(step + 1)} disabled={!canProceed()} className="btn btn-primary flex-1">
                Continue
              </button>
            ) : (
              <button onClick={handleSubmit} disabled={loading} className="btn btn-primary flex-1">
                {loading ? 'Creating...' : 'Start Matching'}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
