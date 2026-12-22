import { Navigate, Outlet, Route, Routes } from 'react-router-dom';
import { useAuth } from './auth/AuthContext';
import { ProtectedRoute } from './auth/ProtectedRoute';
import { Navbar } from './components/Navbar';
import { useFinance } from './context/FinanceContext';
import { AuthPage } from './pages/AuthPage';
import { HomePage } from './pages/HomePage';
import { VisualPage } from './pages/VisualPage';

function AuthenticatedLayout() {
  const { dataLoading } = useFinance();

  if (dataLoading) {
    return (
      <div className="min-h-screen w-full bg-[#090E1A] text-slate-100">
        <Navbar />
        <div className="min-h-screen flex items-center justify-center p-6 pt-14">
          <div className="w-full max-w-xs rounded-xl bg-[#0D1424] border border-white/12 p-5 text-center space-y-1.5 shadow-2xl">
            <div className="text-xs font-medium text-emerald-400">FinWise AI</div>
            <div className="text-sm font-medium text-white">
              Syncing your financial observatory...
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen w-full bg-[#090E1A] text-slate-100">
      <Navbar />
      <Outlet />
    </div>
  );
}

function RootRedirect() {
  const { user, loading } = useAuth();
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
  return <Navigate to={user ? '/home' : '/login'} replace />;
}

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<RootRedirect />} />
      <Route path="/login" element={<AuthPage />} />

      <Route element={<ProtectedRoute />}>
        <Route element={<AuthenticatedLayout />}>
          <Route path="/home" element={<HomePage />} />
          <Route path="/visual" element={<VisualPage />} />
        </Route>
      </Route>

      <Route path="*" element={<RootRedirect />} />
    </Routes>
  );
}
