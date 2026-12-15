import { Routes, Route, Navigate } from 'react-router-dom';
import { useAuthStore } from './store/authStore';
import Layout from './components/Layout';
import LoginPage from './pages/auth/LoginPage';
import Dashboard from './pages/dashboard/Dashboard';
import LeadsPage from './pages/leads/LeadsPage';
import LeadDetail from './pages/leads/LeadDetail';
import CustomersPage from './pages/customers/CustomersPage';
import CustomerDetail from './pages/customers/CustomerDetail';
import TicketsPage from './pages/tickets/TicketsPage';
import TicketDetail from './pages/tickets/TicketDetail';
import MeetingsPage from './pages/meetings/MeetingsPage';
import EmailPage from './pages/email/EmailPage';
import AnalyticsPage from './pages/analytics/AnalyticsPage';
import RAGPage from './pages/rag/RAGPage';
import { useEffect } from 'react';
import api from './lib/api';

function ProtectedRoute({ children }) {
  const { token } = useAuthStore();
  return token ? children : <Navigate to="/login" replace />;
}

export default function App() {
  const { setUser, token, logout } = useAuthStore();

  useEffect(() => {
    if (token) {
      api.get('/auth/me').then(r => setUser(r.data)).catch(() => logout());
    }
  }, [token]);

  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route path="/" element={<ProtectedRoute><Layout /></ProtectedRoute>}>
        <Route index element={<Navigate to="/dashboard" replace />} />
        <Route path="dashboard" element={<Dashboard />} />
        <Route path="leads" element={<LeadsPage />} />
        <Route path="leads/:id" element={<LeadDetail />} />
        <Route path="customers" element={<CustomersPage />} />
        <Route path="customers/:id" element={<CustomerDetail />} />
        <Route path="tickets" element={<TicketsPage />} />
        <Route path="tickets/:id" element={<TicketDetail />} />
        <Route path="meetings" element={<MeetingsPage />} />
        <Route path="email" element={<EmailPage />} />
        <Route path="analytics" element={<AnalyticsPage />} />
        <Route path="knowledge" element={<RAGPage />} />
      </Route>
    </Routes>
  );
}
