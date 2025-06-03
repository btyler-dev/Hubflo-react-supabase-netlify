import {
  Routes,
  Route,
  Navigate,
  Outlet,
  useLocation,
  useNavigate,
} from "react-router-dom";
import { useState, useEffect } from "react";
import { Toaster } from "@/components/ui/toaster";
import { useAuth } from "@/contexts/AuthContext";
import ProtectedRoute from "@/components/ProtectedRoute";
import AnalyticsPageTracker from "@/components/AnalyticsPageTracker";
import Login from "@/pages/Login";
import Register from "@/pages/Register";
import ForgotPassword from "@/pages/ForgotPassword";
import ResetPassword from "@/pages/ResetPassword";
import OrganizationSetup from "@/pages/OrganizationSetup";
import AgentList from "@/pages/AgentList";
import AgentCreate from "@/pages/AgentCreate";
import AgentEdit from "@/pages/AgentEdit";
import AgentDetail from "@/pages/AgentDetail";
import BehaviorsList from "@/pages/BehaviorsList";
import Onboarding from "@/pages/Onboarding";
import OnboardingPage from "@/pages/OnboardingPage";
import PaymentPage from "@/pages/PaymentPage";
import NotFound from "@/pages/NotFound";
import PublicAgentAPI from "@/pages/PublicAgentAPI";
import KnowledgeBase from "@/pages/KnowledgeBase";
import Inbox from "@/pages/Inbox";
import InboxNew from "@/pages/Inbox-new";
import PublicAgentChat from "@/components/PublicAgentChat";
import PublicAgentAuth from "@/components/PublicAgentAuth";
import EdgeFunctionDebug from "@/pages/EdgeFunctionDebug";
import FirecrawlDebug from "@/pages/FirecrawlDebug";
import GeneralSetupPage from "@/pages/settings/GeneralSetupPage";
import AppearanceSettingsPage from "@/pages/settings/AppearanceSettingsPage";
import AdminDashboardPage from "@/pages/settings/AdminDashboardPage";
import AdminTemplatesPage from "@/pages/settings/AdminTemplatesPage";
import SuperAdminPage from "@/pages/super-admin/SuperAdminPage";
import DashboardPage from "@/pages/super-admin/DashboardPage";
import TemplateManagerPage from "@/pages/super-admin/TemplateManagerPage";
import TemplateDetailPage from "@/pages/super-admin/TemplateDetailPage";
import UserManagementPage from "@/pages/super-admin/UserManagementPage";
import OrganizationsPage from "@/pages/super-admin/OrganizationsPage";
import VectorStoreDebugPage from "@/pages/super-admin/VectorStoreDebugPage";
import SystemSettingsPage from "@/pages/super-admin/SystemSettingsPage";
import PreviewChatBubble from "@/pages/PreviewChatBubble";
import ContactsPage from "@/pages/Contacts";
import AuthCallback from "@/pages/AuthCallback";
import Home from "@/pages/Home";
import PricingPage from "@/pages/pricing/PricingPage";
import AccountSettingsPage from "@/pages/settings/AccountSettingsPage";
import ThankYouPage from "@/pages/ThankYouPage";
import StyleGuide from "@/pages/StyleGuide";
import "./App.css";

export default function App() {
  const [isHydrated, setIsHydrated] = useState(false);

  useEffect(() => {
    setIsHydrated(true);
  }, []);

  if (!isHydrated) {
    return null;
  }

  return (
    <>
      <AnalyticsPageTracker />
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/forgot-password" element={<ForgotPassword />} />
        <Route path="/reset-password" element={<ResetPassword />} />
        <Route path="/auth/callback" element={<AuthCallback />} />

        {/* Public facing agent routes - these should be outside the ProtectedRoute */}
        <Route path="/chat/:publicId" element={<PublicAgentChat />} />
        <Route path="/auth/:publicId" element={<PublicAgentAuth />} />
        <Route
          path="/api/agents/:publicId/public"
          element={<PublicAgentAPI />}
        />

        <Route
          path="/"
          element={
            <ProtectedRoute>
              <Outlet />
            </ProtectedRoute>
          }
        >
          <Route index element={<Home />} />
          <Route path="/home" element={<Home />} />
          <Route
            path="/user-onboarding"
            element={
              <ProtectedRoute>
                <OnboardingPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/onboarding"
            element={<Navigate to="/user-onboarding" replace />}
          />
          <Route
            path="/payment"
            element={
              <ProtectedRoute>
                <PaymentPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/thank-you"
            element={
              <ProtectedRoute>
                <ThankYouPage />
              </ProtectedRoute>
            }
          />
          {/* Organization setup - no longer needed since orgs are created during registration */}
          {/* <Route path="/organization-setup" element={<OrganizationSetup />} /> */}
          <Route path="/pricing" element={<PricingPage />} />
          <Route path="/settings/general" element={<GeneralSetupPage />} />
          <Route
            path="/settings/appearance"
            element={<AppearanceSettingsPage />}
          />
          <Route path="/settings/account" element={<AccountSettingsPage />} />
          <Route path="/settings/admin" element={<AdminDashboardPage />} />
          <Route
            path="/settings/admin/templates"
            element={<AdminTemplatesPage />}
          />
          <Route path="/super-admin" element={<SuperAdminPage />} />
          <Route path="/super-admin/dashboard" element={<DashboardPage />} />
          <Route
            path="/super-admin/templates"
            element={<TemplateManagerPage />}
          />
          <Route
            path="/super-admin/templates/:id"
            element={<TemplateDetailPage />}
          />
          <Route path="/super-admin/users" element={<UserManagementPage />} />
          <Route
            path="/super-admin/organizations"
            element={<OrganizationsPage />}
          />
          <Route
            path="/super-admin/vector-store-debug"
            element={<VectorStoreDebugPage />}
          />
          <Route path="/super-admin/system" element={<SystemSettingsPage />} />

          <Route
            path="/organization-settings"
            element={<Navigate to="/settings/general" replace />}
          />
          <Route
            path="/settings/business"
            element={<Navigate to="/settings/general" replace />}
          />
          <Route
            path="/settings/website"
            element={<Navigate to="/settings/general" replace />}
          />
          <Route
            path="/settings/contact"
            element={<Navigate to="/settings/general" replace />}
          />
          <Route
            path="/instructions"
            element={<Navigate to="/settings/general" replace />}
          />
          <Route
            path="/settings"
            element={<Navigate to="/settings/general" replace />}
          />

          <Route path="/agents" element={<AgentList />} />
          <Route path="/agents/create" element={<AgentCreate />} />
          <Route path="/agents/:id" element={<AgentDetail />} />
          <Route path="/agents/:id/edit" element={<AgentEdit />} />

          <Route path="/inbox" element={<InboxNew />} />
          <Route path="/inbox-new" element={<Navigate to="/inbox" replace />} />

          <Route path="/knowledge" element={<KnowledgeBase />} />

          <Route path="/debug/edge-functions" element={<EdgeFunctionDebug />} />
          <Route path="/style-guide" element={<StyleGuide />} />
          <Route
            path="/preview-bubble/:publicId"
            element={<PreviewChatBubble />}
          />
          <Route path="/contacts" element={<ContactsPage />} />
        </Route>

        <Route
          path="/debug/edge-functions"
          element={
            <ProtectedRoute>
              <EdgeFunctionDebug />
            </ProtectedRoute>
          }
        />

        <Route
          path="/firecrawl-debug"
          element={
            <ProtectedRoute>
              <FirecrawlDebug />
            </ProtectedRoute>
          }
        />

        <Route path="*" element={<NotFound />} />
      </Routes>
      <Toaster />
    </>
  );
}
