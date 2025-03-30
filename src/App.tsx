
import { BrowserRouter as Router, Routes, Route, Navigate, Outlet } from "react-router-dom";
import { useState, useEffect } from "react";
import { Toaster } from "@/components/ui/toaster";
import { AuthProvider } from "@/contexts/AuthContext";
import ProtectedRoute from "@/components/ProtectedRoute";
import Login from "@/pages/Login";
import Register from "@/pages/Register";
import ForgotPassword from "@/pages/ForgotPassword";
import ResetPassword from "@/pages/ResetPassword";
import OrganizationSetup from "@/pages/OrganizationSetup";
import AgentList from "@/pages/AgentList";
import AgentCreate from "@/pages/AgentCreate";
import AgentEdit from "@/pages/AgentEdit";
import AgentDetail from "@/pages/AgentDetail";
import RulesList from "@/pages/RulesList";
import Onboarding from "@/pages/Onboarding";
import NotFound from "@/pages/NotFound";
import PublicAgentAPI from "@/pages/PublicAgentAPI";
import KnowledgeBase from "@/pages/KnowledgeBase";
import Inbox from "@/pages/Inbox"; 
import PublicAgentChat from "@/components/PublicAgentChat";

// Settings pages
import BusinessSettingsPage from "@/pages/settings/BusinessSettingsPage";
import AppearanceSettingsPage from "@/pages/settings/AppearanceSettingsPage";
import WebsiteSettingsPage from "@/pages/settings/WebsiteSettingsPage";
import GeneralSetupPage from "@/pages/settings/GeneralSetupPage";

export default function App() {
  const [isHydrated, setIsHydrated] = useState(false);

  useEffect(() => {
    setIsHydrated(true);
  }, []);

  if (!isHydrated) {
    return null;
  }

  return (
    <AuthProvider>
      <Router>
        <Routes>
          {/* Public Routes */}
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/forgot-password" element={<ForgotPassword />} />
          <Route path="/reset-password" element={<ResetPassword />} />
          
          {/* Public agent routes */}
          <Route path="/chat/:publicId" element={<PublicAgentChat />} />
          <Route path="/api/agents/:publicId/public" element={<PublicAgentAPI />} />

          {/* Protected Routes */}
          <Route path="/" element={<ProtectedRoute><Outlet /></ProtectedRoute>}>
            <Route index element={<Navigate to="/onboarding" replace />} />
            <Route path="/onboarding" element={<Onboarding />} />
            <Route path="/organization-setup" element={<OrganizationSetup />} />
            
            {/* Settings routes */}
            <Route path="/settings/general" element={<GeneralSetupPage />} />
            <Route path="/settings/appearance" element={<AppearanceSettingsPage />} />
            
            {/* Redirects for old settings routes */}
            <Route path="/organization-settings" element={<Navigate to="/settings/general" replace />} />
            <Route path="/settings/business" element={<Navigate to="/settings/general" replace />} />
            <Route path="/settings/website" element={<Navigate to="/settings/general" replace />} />
            <Route path="/settings/contact" element={<Navigate to="/settings/general" replace />} />
            <Route path="/instructions" element={<Navigate to="/settings/general" replace />} />
            <Route path="/settings" element={<Navigate to="/settings/general" replace />} />
            
            <Route path="/agents" element={<AgentList />} />
            <Route path="/agents/create" element={<AgentCreate />} />
            <Route path="/agents/:id" element={<AgentDetail />} />
            <Route path="/agents/:id/edit" element={<AgentEdit />} />
            
            {/* Inbox route */}
            <Route path="/inbox" element={<Inbox />} />
            
            {/* Knowledge Base route */}
            <Route path="/knowledge" element={<KnowledgeBase />} />
            
            {/* Rules route */}
            <Route path="/rules" element={<RulesList />} />
          </Route>

          {/* Fallback for unknown routes */}
          <Route path="*" element={<NotFound />} />
        </Routes>
      </Router>
      <Toaster />
    </AuthProvider>
  );
}
