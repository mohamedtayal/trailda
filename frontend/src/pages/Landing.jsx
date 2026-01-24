import { Link } from 'react-router-dom';
import { Heart, Shield, MessageCircle, Users } from 'lucide-react';

export default function Landing() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-primary-500 to-primary-700">
      <div className="container mx-auto px-4 py-8">
        {/* Header */}
        <header className="flex justify-between items-center mb-16">
          <div className="flex items-center gap-2">
            <Heart className="w-8 h-8 text-white fill-white" />
            <span className="text-2xl font-bold text-white">HeartLink</span>
          </div>
          <div className="flex gap-4">
            <Link to="/login" className="text-white hover:text-primary-100 font-medium">
              Log in
            </Link>
            <Link to="/signup" className="btn bg-white text-primary-600 hover:bg-primary-50">
              Sign up
            </Link>
          </div>
        </header>

        {/* Hero */}
        <div className="text-center text-white max-w-3xl mx-auto mb-20">
          <h1 className="text-4xl md:text-6xl font-bold mb-6">
            Find Your Perfect Match
          </h1>
          <p className="text-xl md:text-2xl text-primary-100 mb-8">
            Connect with people who share your interests and values. Start your journey to meaningful relationships today.
          </p>
          <Link to="/signup" className="btn bg-white text-primary-600 hover:bg-primary-50 text-lg px-8 py-3">
            Get Started Free
          </Link>
        </div>

        {/* Features */}
        <div className="grid md:grid-cols-3 gap-8 max-w-5xl mx-auto">
          <FeatureCard
            icon={Users}
            title="Smart Matching"
            description="Our algorithm finds compatible matches based on your preferences and interests."
          />
          <FeatureCard
            icon={MessageCircle}
            title="Real-time Chat"
            description="Connect instantly with your matches through our secure messaging system."
          />
          <FeatureCard
            icon={Shield}
            title="Safe & Secure"
            description="Your privacy matters. Block, report, and control who can contact you."
          />
        </div>
      </div>
    </div>
  );
}

function FeatureCard({ icon: Icon, title, description }) {
  return (
    <div className="bg-white/10 backdrop-blur-sm rounded-xl p-6 text-white">
      <Icon className="w-12 h-12 mb-4" />
      <h3 className="text-xl font-semibold mb-2">{title}</h3>
      <p className="text-primary-100">{description}</p>
    </div>
  );
}
