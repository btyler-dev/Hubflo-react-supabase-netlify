
import { BrowserRouter as Router, Routes, Route, Navigate, Outlet } from "react-router-dom";
import { useState, useEffect } from "react";
import { Toaster } from "@/components/ui/toaster";
import { AuthProvider } from "@/contexts/AuthContext";
import ProtectedRoute from "@/components/ProtectedRoute";
import Login from "@/pages/Login";
import Register from "@/pages/Register";
import Dashboard from "@/pages/Dashboard";
import ForgotPassword from "@/pages/ForgotPassword";
import ResetPassword from "@/pages/ResetPassword";
import OrganizationSetup from "@/pages/OrganizationSetup";
import OrganizationSettings from "@/pages/OrganizationSettings";
import AgentList from "@/pages/AgentList";
import AgentCreate from "@/pages/AgentCreate";
import AgentEdit from "@/pages/AgentEdit";
import AgentDetail from "@/pages/AgentDetail";
import RulesList from "@/pages/RulesList";
import Index from "@/pages/Index";
import NotFound from "@/pages/NotFound";
import PublicAgentAPI from "@/pages/PublicAgentAPI";
import KnowledgeBase from "@/pages/KnowledgeBase";
import Inbox from "@/pages/Inbox"; 
import AIInstructions from "@/pages/AIInstructions";
import PublicAgentChat from "@/components/PublicAgentChat";

// New settings pages
import BusinessSettingsPage from "@/pages/settings/BusinessSettingsPage";
import AppearanceSettingsPage from "@/pages/settings/AppearanceSettingsPage";
import ContactSettingsPage from "@/pages/settings/ContactSettingsPage";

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
            <Route index element={<Navigate to="/agents" replace />} />
            <Route path="/dashboard" element={<Dashboard />} />
            <Route path="/organization-setup" element={<OrganizationSetup />} />
            <Route path="/organization-settings" element={<Navigate to="/settings/business" replace />} />
            
            {/* New settings routes */}
            <Route path="/settings/business" element={<BusinessSettingsPage />} />
            <Route path="/settings/appearance" element={<AppearanceSettingsPage />} />
            <Route path="/settings/contact" element={<ContactSettingsPage />} />
            
            <Route path="/agents" element={<AgentList />} />
            <Route path="/agents/create" element={<AgentCreate />} />
            <Route path="/agents/:id" element={<AgentDetail />} />
            <Route path="/agents/:id/edit" element={<AgentEdit />} />
            
            {/* New AI Instructions route */}
            <Route path="/instructions" element={<AIInstructions />} />
            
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
