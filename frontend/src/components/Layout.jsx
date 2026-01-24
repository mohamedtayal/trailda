import { Outlet, NavLink } from 'react-router-dom';
import { Heart, MessageCircle, User, Settings } from 'lucide-react';

export default function Layout() {
  return (
    <div className="min-h-screen bg-gray-50 pb-16 md:pb-0 md:pl-20">
      {/* Mobile bottom nav */}
      <nav className="fixed bottom-0 left-0 right-0 bg-white border-t border-gray-200 md:hidden z-50">
        <div className="flex justify-around py-2">
          <NavItem to="/discover" icon={Heart} label="Discover" />
          <NavItem to="/matches" icon={MessageCircle} label="Matches" />
          <NavItem to="/profile" icon={User} label="Profile" />
          <NavItem to="/settings" icon={Settings} label="Settings" />
        </div>
      </nav>

      {/* Desktop side nav */}
      <nav className="hidden md:flex fixed left-0 top-0 bottom-0 w-20 bg-white border-r border-gray-200 flex-col items-center py-6 z-50">
        <div className="mb-8">
          <Heart className="w-8 h-8 text-primary-500 fill-primary-500" />
        </div>
        <div className="flex flex-col gap-6 flex-1">
          <NavItem to="/discover" icon={Heart} label="Discover" desktop />
          <NavItem to="/matches" icon={MessageCircle} label="Matches" desktop />
          <NavItem to="/profile" icon={User} label="Profile" desktop />
        </div>
        <NavItem to="/settings" icon={Settings} label="Settings" desktop />
      </nav>

      <main className="min-h-screen">
        <Outlet />
      </main>
    </div>
  );
}

function NavItem({ to, icon: Icon, label, desktop }) {
  return (
    <NavLink
      to={to}
      className={({ isActive }) =>
        `flex flex-col items-center gap-1 p-2 rounded-lg transition-colors ${
          isActive
            ? 'text-primary-500'
            : 'text-gray-400 hover:text-gray-600'
        } ${desktop ? 'w-14 h-14 justify-center' : ''}`
      }
    >
      <Icon className={desktop ? 'w-6 h-6' : 'w-6 h-6'} />
      {!desktop && <span className="text-xs">{label}</span>}
    </NavLink>
  );
}
