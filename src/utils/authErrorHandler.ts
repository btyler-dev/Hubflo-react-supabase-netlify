import { AuthError } from "@supabase/supabase-js";

/**
 * Auth Error Handler
 *
 * Provides user-friendly error messages based on specific Supabase auth error codes
 * instead of generic error messages. This improves UX by giving users clear,
 * actionable feedback about what went wrong during authentication.
 */

export interface AuthErrorInfo {
  title: string;
  message: string;
  actionable: boolean; // Whether the user can take action to fix this
  suggestedAction?: string;
}

export interface AuthErrorHandlerResult {
  title: string;
  description: string;
  variant: "destructive" | "default";
  actionable: boolean;
  suggestedAction?: string;
}

/**
 * Get user-friendly error information based on Supabase auth error codes
 */
export function getAuthErrorInfo(error: AuthError | Error): AuthErrorInfo {
  // Check if it's an AuthError with a code property
  const errorCode = (error as any)?.code;
  const errorMessage = error.message;

  // Handle specific Supabase auth error codes
  switch (errorCode) {
    // Login/Credential Errors
    case "invalid_credentials":
      return {
        title: "Invalid credentials",
        message:
          "The email or password you entered is incorrect. Please check your credentials and try again.",
        actionable: true,
        suggestedAction:
          "Double-check your email and password, or use 'Forgot Password' if needed.",
      };

    case "user_not_found":
      return {
        title: "Account not found",
        message:
          "We couldn't find an account with that email address. Please check the email or sign up for a new account.",
        actionable: true,
        suggestedAction: "Verify the email address or create a new account.",
      };

    case "email_not_confirmed":
      return {
        title: "Email not verified",
        message:
          "Please check your email and click the verification link before signing in.",
        actionable: true,
        suggestedAction:
          "Check your email inbox (and spam folder) for the verification email.",
      };

    // Registration Errors
    case "email_exists":
    case "user_already_exists":
      return {
        title: "Account already exists",
        message:
          "An account with this email address already exists. Please sign in instead or use a different email.",
        actionable: true,
        suggestedAction:
          "Try signing in or use the 'Forgot Password' option if you can't remember your password.",
      };

    case "signup_disabled":
      return {
        title: "Registration disabled",
        message:
          "New account registration is currently disabled. Please contact support for assistance.",
        actionable: false,
      };

    // Password Errors
    case "weak_password":
      return {
        title: "Password too weak",
        message:
          "Your password doesn't meet our security requirements. Please choose a stronger password.",
        actionable: true,
        suggestedAction:
          "Use at least 8 characters with uppercase, lowercase, numbers, and special characters.",
      };

    case "same_password":
      return {
        title: "Password unchanged",
        message:
          "Your new password must be different from your current password.",
        actionable: true,
        suggestedAction: "Choose a completely different password.",
      };

    // Rate Limiting Errors
    case "over_email_send_rate_limit":
      return {
        title: "Too many emails sent",
        message:
          "We've sent too many emails to this address recently. Please wait a few minutes before trying again.",
        actionable: true,
        suggestedAction: "Wait 5-10 minutes before requesting another email.",
      };

    case "over_request_rate_limit":
      return {
        title: "Too many attempts",
        message:
          "Too many login attempts. Please wait a few minutes before trying again.",
        actionable: true,
        suggestedAction:
          "Wait 5-10 minutes before attempting to sign in again.",
      };

    case "over_sms_send_rate_limit":
      return {
        title: "Too many SMS messages",
        message:
          "We've sent too many SMS messages to this number recently. Please wait before trying again.",
        actionable: true,
        suggestedAction: "Wait 5-10 minutes before requesting another SMS.",
      };

    // Phone-specific Errors
    case "phone_exists":
      return {
        title: "Phone number already registered",
        message:
          "This phone number is already associated with an account. Please sign in instead.",
        actionable: true,
        suggestedAction: "Try signing in with this phone number.",
      };

    case "phone_not_confirmed":
      return {
        title: "Phone not verified",
        message: "Please verify your phone number before signing in.",
        actionable: true,
        suggestedAction:
          "Check for SMS verification code and enter it to verify your phone.",
      };

    // Provider Errors
    case "email_provider_disabled":
      return {
        title: "Email sign-in disabled",
        message:
          "Email and password sign-in is currently disabled. Please try alternative sign-in methods.",
        actionable: false,
      };

    case "phone_provider_disabled":
      return {
        title: "Phone sign-in disabled",
        message:
          "Phone number sign-in is currently disabled. Please try alternative sign-in methods.",
        actionable: false,
      };

    // Session/Token Errors
    case "session_not_found":
    case "session_expired":
      return {
        title: "Session expired",
        message: "Your session has expired. Please sign in again.",
        actionable: true,
        suggestedAction: "Sign in again to continue.",
      };

    case "refresh_token_not_found":
    case "refresh_token_already_used":
      return {
        title: "Authentication expired",
        message: "Your authentication has expired. Please sign in again.",
        actionable: true,
        suggestedAction: "Sign in again to continue.",
      };

    // OTP/Magic Link Errors
    case "otp_expired":
      return {
        title: "Verification code expired",
        message: "The verification code has expired. Please request a new one.",
        actionable: true,
        suggestedAction: "Request a new verification code.",
      };

    case "otp_disabled":
      return {
        title: "OTP sign-in disabled",
        message: "One-time password sign-in is currently disabled.",
        actionable: false,
      };

    // Invite Errors
    case "invite_not_found":
      return {
        title: "Invalid invitation",
        message: "This invitation link is invalid or has already been used.",
        actionable: false,
      };

    // CAPTCHA Errors
    case "captcha_failed":
      return {
        title: "CAPTCHA verification failed",
        message: "Please complete the CAPTCHA verification and try again.",
        actionable: true,
        suggestedAction: "Complete the CAPTCHA challenge.",
      };

    // General Server Errors
    case "unexpected_failure":
      return {
        title: "Service temporarily unavailable",
        message:
          "Our authentication service is experiencing issues. Please try again in a few moments.",
        actionable: true,
        suggestedAction: "Try again in a few minutes.",
      };

    // Network/Connection Errors
    default:
      // Handle common error message patterns for network issues
      if (
        errorMessage?.toLowerCase().includes("network") ||
        errorMessage?.toLowerCase().includes("fetch") ||
        errorMessage?.toLowerCase().includes("timeout")
      ) {
        return {
          title: "Connection error",
          message:
            "Unable to connect to our servers. Please check your internet connection and try again.",
          actionable: true,
          suggestedAction: "Check your internet connection and try again.",
        };
      }

      // Handle any other validation errors
      if (
        errorCode === "validation_failed" ||
        errorMessage?.toLowerCase().includes("validation")
      ) {
        return {
          title: "Invalid information",
          message:
            "Please check that all fields are filled out correctly and try again.",
          actionable: true,
          suggestedAction:
            "Review the form fields and ensure all information is correct.",
        };
      }

      // Fallback for unknown errors - but still show the actual error message
      return {
        title: "Authentication error",
        message:
          errorMessage ||
          "An unexpected error occurred during authentication. Please try again.",
        actionable: true,
        suggestedAction:
          "Try again, or contact support if the problem persists.",
      };
  }
}

/**
 * Get formatted error information ready for toast notifications
 */
export function formatAuthError(
  error: AuthError | Error,
): AuthErrorHandlerResult {
  const errorInfo = getAuthErrorInfo(error);

  return {
    title: errorInfo.title,
    description: errorInfo.message,
    variant: "destructive" as const,
    actionable: errorInfo.actionable,
    suggestedAction: errorInfo.suggestedAction,
  };
}

/**
 * Enhanced error logging for debugging
 */
export function logAuthError(error: AuthError | Error, context: string) {
  const errorCode = (error as any)?.code;
  const errorStatus = (error as any)?.status;

  console.group(`[Auth Error] ${context}`);
  console.error("Error object:", error);
  console.log("Error code:", errorCode);
  console.log("HTTP status:", errorStatus);
  console.log("Error message:", error.message);
  console.log("User-friendly info:", getAuthErrorInfo(error));
  console.groupEnd();
}

/**
 * Check if an error is recoverable by user action
 */
export function isRecoverableAuthError(error: AuthError | Error): boolean {
  const errorInfo = getAuthErrorInfo(error);
  return errorInfo.actionable;
}

/**
 * Get suggested action for an error (if any)
 */
export function getAuthErrorAction(
  error: AuthError | Error,
): string | undefined {
  const errorInfo = getAuthErrorInfo(error);
  return errorInfo.suggestedAction;
}
