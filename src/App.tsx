
import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { AuthProvider } from "@/contexts/AuthContext";
import ProtectedRoute from "@/components/ProtectedRoute";
import Login from "./pages/Login";
import Register from "./pages/Register";
import ForgotPassword from "./pages/ForgotPassword";
import ResetPassword from "./pages/ResetPassword";
import Dashboard from "./pages/Dashboard";
import NotFound from "./pages/NotFound";
import OrganizationSettings from "./pages/OrganizationSettings";
import OrganizationSetup from "./pages/OrganizationSetup";
import AgentList from "./pages/AgentList";
import AgentCreate from "./pages/AgentCreate";
import AgentEdit from "./pages/AgentEdit";
import AgentDetail from "./pages/AgentDetail";
import PublicAgentChat from "./components/PublicAgentChat";

const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <AuthProvider>
      <TooltipProvider>
        <Toaster />
        <Sonner />
        <BrowserRouter>
          <Routes>
            {/* Public routes */}
            <Route path="/login" element={<Login />} />
            <Route path="/register" element={<Register />} />
            <Route path="/forgot-password" element={<ForgotPassword />} />
            <Route path="/reset-password" element={<ResetPassword />} />
            <Route path="/chat/:publicId" element={<PublicAgentChat />} />
            
            {/* Protected routes */}
            <Route 
              path="/organization-setup" 
              element={
                <ProtectedRoute>
                  <OrganizationSetup />
                </ProtectedRoute>
              } 
            />
            <Route 
              path="/organization-settings" 
              element={
                <ProtectedRoute>
                  <OrganizationSettings />
                </ProtectedRoute>
              } 
            />
            <Route 
              path="/dashboard" 
              element={
                <ProtectedRoute>
                  <Navigate to="/agents" replace />
                </ProtectedRoute>
              } 
            />
            <Route 
              path="/agents" 
              element={
                <ProtectedRoute>
                  <AgentList />
                </ProtectedRoute>
              } 
            />
            <Route 
              path="/agents/create" 
              element={
                <ProtectedRoute>
                  <AgentCreate />
                </ProtectedRoute>
              } 
            />
            <Route 
              path="/agents/:id" 
              element={
                <ProtectedRoute>
                  <AgentDetail />
                </ProtectedRoute>
              } 
            />
            <Route 
              path="/agents/:id/edit" 
              element={
                <ProtectedRoute>
                  <AgentEdit />
                </ProtectedRoute>
              } 
            />
            
            {/* Redirect root to agents page */}
            <Route path="/" element={<Navigate to="/agents" replace />} />
            
            {/* Catch-all route */}
            <Route path="*" element={<NotFound />} />
          </Routes>
        </BrowserRouter>
      </TooltipProvider>
    </AuthProvider>
  </QueryClientProvider>
);

export default App;
