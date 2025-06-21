import {
  Routes,
  Route,
  Navigate,
  Outlet,
  useNavigate,
  useLocation,
} from "react-router-dom";
import { useState, useEffect } from "react";
import { Toaster } from "@/components/ui/toaster";
import ProtectedRoute from "@/components/ProtectedRoute";
import AnalyticsPageTracker from "@/components/AnalyticsPageTracker";
import Login from "@/pages/Login";
import Register from "@/pages/Register";
import ForgotPassword from "@/pages/ForgotPassword";
import ResetPassword from "@/pages/ResetPassword";
import AgentList from "@/pages/AgentList";
import AgentCreate from "@/pages/AgentCreate";
import AgentEdit from "@/pages/AgentEdit";
import AgentDetail from "@/pages/AgentDetail";
import OnboardingPage from "@/pages/OnboardingPage";
import PaymentPage from "@/pages/PaymentPage";
import NotFound from "@/pages/NotFound";
import PublicAgentAPI from "@/pages/PublicAgentAPI";
import KnowledgeBase from "@/pages/KnowledgeBase";
import InboxNew from "@/pages/Inbox-new";
import PublicAgentChat from "@/components/PublicAgentChat";
import PublicAgentAuth from "@/components/PublicAgentAuth";
import EdgeFunctionDebug from "@/pages/EdgeFunctionDebug";
import FirecrawlDebug from "@/pages/FirecrawlDebug";
import SettingsPage from "@/pages/settings/SettingsPage";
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
import SupportPage from "@/pages/SupportPage";
import "./App.css";
import { useAuth } from "./contexts/AuthContext";

export default function App() {
  const [isHydrated, setIsHydrated] = useState(false);
  const { organization } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    setIsHydrated(true);
  }, []);

  useEffect(() => {
    if (organization) {
      // Check onboarding completion status
      const hasCompletedOnboarding = (organization.onboarding_meta as any)?.completed === true;
      const hasNoSubscription = organization.stripe_subscription_id === null;
      
      // 1. If onboarding is not completed, redirect to onboarding
      if (hasCompletedOnboarding === false) {
        navigate("/user-onboarding");
        return;
      }
      
      // 2. If onboarding is completed but no subscription, redirect to payment
      if (hasCompletedOnboarding && hasNoSubscription && location.pathname !== "/payment") {
        navigate("/payment");
        return;
      }
      
      // 3. Check subscription status for other redirects
      const subStatus = ["active", "trialing"];
      if (
        (organization.stripe_subscription_id === null ||
          !subStatus.includes(organization.subscription_status) ||
          organization.plan_id === null) &&
        location.pathname !== "/settings" &&
        !hasCompletedOnboarding // Don't redirect to pricing if onboarding is completed
      ) {
        navigate("/pricing");
        return;
      }
    }
  }, [organization, location]);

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
        <Route path="/:agentUrl/:publicId" element={<PublicAgentChat />} />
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
          <Route
            path="/pricing"
            element={<Navigate to="/settings?tab=subscription" replace />}
          />
          <Route path="/settings" element={<SettingsPage />} />
          <Route
            path="/settings/account"
            element={<Navigate to="/settings?tab=profile" replace />}
          />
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
            element={<Navigate to="/settings?tab=general" replace />}
          />
          <Route
            path="/settings/business"
            element={<Navigate to="/settings?tab=general" replace />}
          />
          <Route
            path="/settings/website"
            element={<Navigate to="/settings?tab=general" replace />}
          />
          <Route
            path="/settings/contact"
            element={<Navigate to="/settings?tab=general" replace />}
          />
          <Route
            path="/instructions"
            element={<Navigate to="/settings?tab=general" replace />}
          />
          <Route
            path="/settings/general"
            element={<Navigate to="/settings?tab=general" replace />}
          />
          <Route
            path="/settings/appearance"
            element={<Navigate to="/settings?tab=appearance" replace />}
          />

          <Route path="/agents" element={<AgentList />} />
          <Route path="/agents/create" element={<AgentCreate />} />
          <Route path="/agents/:id" element={<AgentDetail />} />
          <Route path="/agents/:id/edit" element={<AgentEdit />} />

          <Route path="/inbox" element={<InboxNew />} />
          <Route path="/inbox-new" element={<Navigate to="/inbox" replace />} />

          <Route path="/knowledge" element={<KnowledgeBase />} />
          <Route path="/support" element={<SupportPage />} />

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
