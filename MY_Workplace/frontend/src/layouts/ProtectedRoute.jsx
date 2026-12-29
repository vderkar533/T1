import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import Loader from '../components/Loader/Loader';

function ProtectedRoute() {
  const { initializing, isAuthenticated } = useAuth();
  const location = useLocation();
  const token =
    localStorage.getItem('token') ||
    localStorage.getItem('accessToken') ||
    localStorage.getItem('hr_token');
  if (initializing) return <Loader />;
  return isAuthenticated || token ? <Outlet /> : <Navigate to="/login" replace state={{ from: location }} />;
}

export default ProtectedRoute;
