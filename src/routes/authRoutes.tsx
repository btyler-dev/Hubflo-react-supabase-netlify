import { Suspense, lazy } from "react";
import { RouteObject } from "react-router-dom";
import { AuthGuard } from "@/components/auth/AuthGuard";
import { GuestGuard } from "@/components/auth/GuestGuard";
import { SplashScreen } from "@/components/ui/splash-screen";

// Lazy load auth pages
const Login = lazy(() => import("@/pages/Login"));
const Register = lazy(() => import("@/pages/Register"));
const ForgotPassword = lazy(() => import("@/pages/ForgotPassword"));
const ResetPassword = lazy(() => import("@/pages/ResetPassword"));

const Loadable = (Component: React.ComponentType) => (props: any) => (
  <Suspense fallback={<SplashScreen />}>
    <Component {...props} />
  </Suspense>
);

// Auth pages
const LoginPage = Loadable(Login);
const RegisterPage = Loadable(Register);
const ForgotPasswordPage = Loadable(ForgotPassword);
const ResetPasswordPage = Loadable(ResetPassword);

export const authRoutes: RouteObject[] = [
  {
    path: "login",
    element: (
      <GuestGuard>
        <LoginPage />
      </GuestGuard>
    ),
  },
  {
    path: "register",
    element: (
      <GuestGuard>
        <RegisterPage />
      </GuestGuard>
    ),
  },
  {
    path: "forgot-password",
    element: (
      <GuestGuard>
        <ForgotPasswordPage />
      </GuestGuard>
    ),
  },
  {
    path: "reset-password",
    element: (
      <GuestGuard>
        <ResetPasswordPage />
      </GuestGuard>
    ),
  }
];

export default authRoutes; 