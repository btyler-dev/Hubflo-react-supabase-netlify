import React, { useEffect, useState } from 'react';
import { BrowserRouter as Router, Route, Routes, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import { OrganizationProvider } from './contexts/OrganizationContext';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import ForgotPasswordPage from './pages/ForgotPasswordPage';
import ResetPasswordPage from './pages/ResetPasswordPage';
import Dashboard from './pages/Dashboard';
import AgentsPage from './pages/AgentsPage';
import AgentDetailsPage from './pages/AgentDetailsPage';
import AgentCreatePage from './pages/AgentCreatePage';
import SettingsPage from './pages/SettingsPage';
import AdminDashboard from './pages/settings/AdminDashboard';
import AdminUsersPage from './pages/settings/AdminUsersPage';
import AdminOrganizationsPage from './pages/settings/AdminOrganizationsPage';
import AdminAgentsPage from './pages/settings/AdminAgentsPage';
import AdminTemplatesPage from './pages/settings/AdminTemplatesPage';
import PublicAgentPage from './pages/PublicAgentPage';
import PricingPage from './pages/PricingPage';
import NotFoundPage from './pages/NotFoundPage';
import TemplateSetupPage from "./pages/settings/TemplateSetupPage";

const App: React.FC = () => {
  return (
    <AuthProvider>
      <OrganizationProvider>
        <Router>
          <Routes>
            <Route path="/login" element={<LoginPage />} />
            <Route path="/register" element={<RegisterPage />} />
            <Route path="/forgot-password" element={<ForgotPasswordPage />} />
            <Route path="/reset-password/:token" element={<ResetPasswordPage />} />
            <Route path="/pricing" element={<PricingPage />} />
            
            <Route path="/" element={
              <ProtectedRoute>
                <Dashboard />
              </ProtectedRoute>
            } />
            <Route path="/dashboard" element={
              <ProtectedRoute>
                <Dashboard />
              </ProtectedRoute>
            } />
            
            <Route path="/agents" element={
              <ProtectedRoute>
                <AgentsPage />
              </ProtectedRoute>
            } />
            <Route path="/agents/create" element={
              <ProtectedRoute>
                <AgentCreatePage />
              </ProtectedRoute>
            } />
            <Route path="/agents/:agentId" element={
              <ProtectedRoute>
                <AgentDetailsPage />
              </ProtectedRoute>
            } />
            
            <Route path="/settings" element={
              <ProtectedRoute>
                <SettingsPage />
              </ProtectedRoute>
            } />
            
            <Route path="/admin" element={
              <ProtectedRoute requireAdmin={true}>
                <AdminDashboard />
              </ProtectedRoute>
            } />
            <Route path="/admin/users" element={
              <ProtectedRoute requireAdmin={true}>
                <AdminUsersPage />
              </ProtectedRoute>
            } />
            <Route path="/admin/organizations" element={
              <ProtectedRoute requireAdmin={true}>
                <AdminOrganizationsPage />
              </ProtectedRoute>
            } />
            <Route path="/admin/agents" element={
              <ProtectedRoute requireAdmin={true}>
                <AdminAgentsPage />
              </ProtectedRoute>
            } />
            <Route path="/admin/templates" element={
              <ProtectedRoute requireAdmin={true}>
                <AdminTemplatesPage />
              </ProtectedRoute>
            } />
            <Route path="/admin/template-setup" element={
              <ProtectedRoute requireAdmin={true}>
                <TemplateSetupPage />
              </ProtectedRoute>
            } />
            
            <Route path="/public/agents/:agentId" element={<PublicAgentPage />} />
            
            <Route path="*" element={<NotFoundPage />} />
          </Routes>
        </Router>
      </OrganizationProvider>
    </AuthProvider>
  );
};

interface ProtectedRouteProps {
  children: React.ReactNode;
  requireAdmin?: boolean;
}

const ProtectedRoute: React.FC<ProtectedRouteProps> = ({ children, requireAdmin = false }) => {
  const { user, loading, isAdmin } = useAuth();
  const [checked, setChecked] = useState(false);
  
  useEffect(() => {
    setChecked(true);
  }, [user, loading, isAdmin]);

  if (loading) {
    return <div>Loading...</div>;
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }
  
  if (requireAdmin && !isAdmin) {
    return <Navigate to="/dashboard" replace />;
  }

  return <>{children}</>;
};

export default App;
