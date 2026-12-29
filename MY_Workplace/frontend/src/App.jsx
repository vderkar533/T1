import { lazy, Suspense, useEffect, useState } from 'react';
import { Navigate, Route, Routes, useLocation, useNavigate } from 'react-router-dom';
import AppLayout from './layouts/AppLayout';
import ProtectedRoute from './layouts/ProtectedRoute';
import RoleRoute from './layouts/RoleRoute';
import Loader from './components/Loader/Loader';

const Login = lazy(() => import('./pages/Login/Login'));
const Dashboard = lazy(() => import('./pages/Dashboard/Dashboard'));
const CreateTicket = lazy(() => import('./pages/Tickets/CreateTicket/CreateTicket'));
const MyTickets = lazy(() => import('./pages/Tickets/MyTickets/MyTickets'));
const TicketDetails = lazy(() => import('./pages/Tickets/TicketDetails/TicketDetails'));
const EditTicket = lazy(() => import('./pages/Tickets/EditTicket/EditTicket'));
const AssignedTickets = lazy(() => import('./pages/HRExecutive/AssignedTickets/AssignedTickets'));
const UpdateTicket = lazy(() => import('./pages/HRExecutive/UpdateTicket/UpdateTicket'));
const AllTickets = lazy(() => import('./pages/HRManager/AllTickets/AllTickets'));
const Escalations = lazy(() => import('./pages/HRManager/Escalations/Escalations'));
const Categories = lazy(() => import('./pages/Admin/Categories/Categories'));
const SubCategories = lazy(() => import('./pages/Admin/SubCategories/SubCategories'));
const Workflow = lazy(() => import('./pages/Admin/Workflow/Workflow'));
const FAQAdmin = lazy(() => import('./pages/Admin/FAQ/FAQ'));
const Users = lazy(() => import('./pages/Admin/Users/Users'));
const Reports = lazy(() => import('./pages/Admin/Reports/Reports'));
const Settings = lazy(() => import('./pages/Admin/Settings/Settings'));
const EmployeeMaster = lazy(() => import('./pages/Admin/EmployeeMaster/EmployeeMaster'));
const SuperAdmin = lazy(() => import('./pages/Admin/SuperAdmin/SuperAdmin'));
const KnowledgeBase = lazy(() => import('./pages/KnowledgeBase/KnowledgeBase'));

function PortalSsoHandler({ children }) {
  const location = useLocation();
  const navigate = useNavigate();
  const [checking, setChecking] = useState(true);

  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const portalToken = params.get('token');

    if (!portalToken) {
      setChecking(false);
      return;
    }

    async function loginWithPortalSso() {
      try {
        const configuredApiBaseUrl =
          import.meta.env.VITE_API_BASE_URL ||
          import.meta.env.VITE_API_URL ||
          'http://45.114.143.183:3003/api';
        const apiBaseUrl = configuredApiBaseUrl.replace(/\/api\/?$/, '').replace(/\/+$/, '');

        const response = await fetch(`${apiBaseUrl}/api/auth/sso-login`, {
          method: 'GET',
          headers: {
            Authorization: `Bearer ${portalToken}`
          }
        });

        const result = await response.json();

        if (!response.ok || !result.success) {
          throw new Error(result.message || 'Portal SSO failed');
        }

        const data = result.data || result;
        const token = data.token || data.accessToken;
        const employee = data.employee || data.user;

        if (!token || !employee) {
          throw new Error('Invalid Portal SSO response');
        }

        const user = data.user || employee;

        localStorage.setItem('token', token);
        localStorage.setItem('accessToken', token);
        localStorage.setItem('hr_token', token);

        localStorage.setItem('user', JSON.stringify(user));
        localStorage.setItem('employee', JSON.stringify(employee));
        localStorage.setItem('loginType', 'USER');

        localStorage.setItem('hr_user', JSON.stringify(user));

        window.dispatchEvent(new CustomEvent('portal-sso-login', { detail: { employee, user, token } }));
        window.history.replaceState({}, '', location.pathname);

        navigate('/tickets/create', { replace: true });
      } catch (error) {
        console.error('Portal SSO failed:', error);
        localStorage.removeItem('token');
        localStorage.removeItem('accessToken');
        localStorage.removeItem('employee');
        localStorage.removeItem('user');
        localStorage.removeItem('loginType');
        localStorage.removeItem('hr_token');
        localStorage.removeItem('hr_user');
        navigate('/login', { replace: true });
      } finally {
        setChecking(false);
      }
    }

    loginWithPortalSso();
  }, [location.search, location.pathname, navigate]);

  if (checking) {
    return <Loader text="Checking Portal login..." />;
  }

  return children;
}

function App() {
  return (
    <PortalSsoHandler>
      <Suspense fallback={<Loader />}>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route element={<ProtectedRoute />}>
            <Route element={<AppLayout />}>
              <Route index element={<Navigate to="/dashboard" replace />} />
              <Route path="/dashboard" element={<Dashboard />} />
              <Route path="/tickets/create" element={<CreateTicket />} />
              <Route path="/tickets/my" element={<MyTickets />} />
              <Route path="/tickets/:id" element={<TicketDetails />} />
              <Route path="/tickets/:id/edit" element={<EditTicket />} />
              <Route path="/hr-executive/assigned" element={<RoleRoute roles={['HR Executive', 'HR Manager', 'HR Head', 'Super Admin']}><AssignedTickets /></RoleRoute>} />
              <Route path="/hr-executive/tickets/:id/update" element={<RoleRoute roles={['HR Executive', 'HR Manager', 'HR Head', 'Super Admin']}><UpdateTicket /></RoleRoute>} />
              <Route path="/hr-manager/all-tickets" element={<RoleRoute roles={['HR Head', 'Super Admin']}><AllTickets /></RoleRoute>} />
              <Route path="/hr-manager/escalations" element={<RoleRoute roles={['HR Manager', 'HR Head', 'Super Admin']}><Escalations /></RoleRoute>} />
              <Route path="/admin/employee-master" element={<RoleRoute roles={['HR Executive', 'HR Manager', 'HR Head', 'Super Admin']}><EmployeeMaster /></RoleRoute>} />
              <Route path="/admin/categories" element={<RoleRoute roles={['Super Admin']}><Categories /></RoleRoute>} />
              <Route path="/admin/subcategories" element={<RoleRoute roles={['Super Admin']}><SubCategories /></RoleRoute>} />
              <Route path="/admin/workflow" element={<RoleRoute roles={['Super Admin', 'HR Manager', 'HR Head']}><Workflow /></RoleRoute>} />
              <Route path="/admin/faq" element={<RoleRoute roles={['HR Executive', 'HR Manager', 'HR Head', 'Super Admin']}><FAQAdmin /></RoleRoute>} />
              <Route path="/admin/users" element={<RoleRoute roles={['HR Head', 'HR Manager', 'Super Admin']}><Users /></RoleRoute>} />
              <Route path="/admin/reports" element={<RoleRoute roles={['HR Executive', 'HR Manager', 'HR Head', 'Super Admin']}><Reports /></RoleRoute>} />
              <Route path="/admin/settings" element={<RoleRoute roles={['Super Admin']}><Settings /></RoleRoute>} />
              <Route path="/admin/super-admin" element={<RoleRoute roles={['Super Admin']}><SuperAdmin /></RoleRoute>} />
              <Route path="/knowledge-base" element={<KnowledgeBase />} />
            </Route>
          </Route>
          <Route path="*" element={<Navigate to="/dashboard" replace />} />
        </Routes>
      </Suspense>
    </PortalSsoHandler>
  );
}

export default App;
