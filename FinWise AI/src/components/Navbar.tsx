import { useState } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { Box, Home, LogOut, Menu, X } from 'lucide-react';
import { soundEngine } from '../audio/soundEngine';
import { useAuth } from '../auth/AuthContext';

export function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleLogout = async () => {
    soundEngine.playUiClick();
    setMobileOpen(false);
    await logout();
    navigate('/login', { replace: true });
  };

  const navLinkClass = ({ isActive }: { isActive: boolean }) =>
    `inline-flex items-center gap-2 px-3.5 py-1.5 rounded-lg text-sm font-medium whitespace-nowrap shrink-0 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 ${
      isActive
        ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-400/40'
        : 'text-slate-300 border border-transparent hover:text-white hover:bg-white/6'
    }`;

  return (
    <header className="fixed top-0 inset-x-0 z-30 h-14 bg-[#090E1A]/92 backdrop-blur-md border-b border-white/10">
      <div className="h-full px-4 sm:px-6 flex items-center justify-between gap-4">
        {/* Left: Brand Logo */}
        <NavLink
          to="/home"
          onClick={() => {
            soundEngine.playUiClick();
            setMobileOpen(false);
          }}
          className="inline-flex items-center gap-2.5 font-display text-lg font-semibold tracking-tight text-white whitespace-nowrap shrink-0 hover:text-emerald-300 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 rounded-lg"
        >
          <span className="w-7 h-7 rounded-lg bg-emerald-400/15 border border-emerald-400/40 flex items-center justify-center text-emerald-400 text-xs font-bold">
            F
          </span>
          <span>FinWise AI</span>
        </NavLink>

        {/* Center: Exactly two main nav options */}
        <nav aria-label="Main navigation" className="hidden sm:flex items-center gap-2">
          <NavLink to="/home" className={navLinkClass} onClick={() => soundEngine.playUiClick()}>
            <Home className="w-4 h-4" />
            <span>Home</span>
          </NavLink>
          <NavLink to="/visual" className={navLinkClass} onClick={() => soundEngine.playUiClick()}>
            <Box className="w-4 h-4" />
            <span>Visual</span>
          </NavLink>
        </nav>

        {/* Right: Logout */}
        <div className="hidden sm:flex items-center gap-3 shrink-0">
          {user && (
            <span className="hidden lg:inline text-xs text-slate-400 max-w-[160px] truncate">
              {user.displayName}
            </span>
          )}
          <button
            type="button"
            onClick={handleLogout}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg bg-white/6 hover:bg-rose-500/15 text-slate-200 hover:text-rose-200 border border-white/10 hover:border-rose-400/40 whitespace-nowrap shrink-0 cursor-pointer transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Logout</span>
          </button>
        </div>

        {/* Mobile menu button */}
        <button
          type="button"
          onClick={() => setMobileOpen((prev) => !prev)}
          aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
          aria-expanded={mobileOpen}
          className="sm:hidden p-2 rounded-lg text-slate-300 hover:text-white hover:bg-white/8 cursor-pointer"
        >
          {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>
      </div>

      {/* Mobile Dropdown */}
      {mobileOpen && (
        <div className="sm:hidden px-4 pb-4 pt-2 bg-[#0D1424] border-b border-white/12 shadow-2xl space-y-2">
          <NavLink
            to="/home"
            onClick={() => {
              soundEngine.playUiClick();
              setMobileOpen(false);
            }}
            className={({ isActive }) =>
              `w-full flex items-center gap-2 px-3 py-2.5 rounded-lg text-sm font-medium ${
                isActive
                  ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-400/40'
                  : 'text-slate-200 hover:bg-white/6 border border-transparent'
              }`
            }
          >
            <Home className="w-4 h-4" />
            <span>Home</span>
          </NavLink>
          <NavLink
            to="/visual"
            onClick={() => {
              soundEngine.playUiClick();
              setMobileOpen(false);
            }}
            className={({ isActive }) =>
              `w-full flex items-center gap-2 px-3 py-2.5 rounded-lg text-sm font-medium ${
                isActive
                  ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-400/40'
                  : 'text-slate-200 hover:bg-white/6 border border-transparent'
              }`
            }
          >
            <Box className="w-4 h-4" />
            <span>Visual</span>
          </NavLink>
          <div className="pt-2 border-t border-white/10 flex items-center justify-between gap-2">
            <span className="text-xs text-slate-400 truncate">
              {user?.displayName || user?.email}
            </span>
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-lg bg-white/6 hover:bg-rose-500/15 text-slate-200 hover:text-rose-200 border border-white/10 cursor-pointer shrink-0"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Logout</span>
            </button>
          </div>
        </div>
      )}
    </header>
  );
}
