import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from './AuthContext';

export function ProtectedRoute() {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="min-h-screen w-full flex items-center justify-center p-6 bg-[#090E1A] text-slate-100">
        <div className="w-full max-w-xs rounded-xl bg-[#0D1424] border border-white/12 p-5 text-center space-y-1.5 shadow-2xl">
          <div className="text-xs font-medium text-emerald-400">FinWise AI</div>
          <div className="text-sm font-medium text-white">
            Checking authentication session...
          </div>
        </div>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  }

  return <Outlet />;
}
