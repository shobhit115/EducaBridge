"use client";

import React, { useState, useEffect, Suspense } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  Mail,
  Lock,
  User,
  Phone,
  ArrowRight,
  LogIn,
  UserPlus,
  HelpCircle,
  KeyRound,
  Loader2,
  ShieldCheck,
} from "lucide-react";
import Logo from "@/components/ui/Logo";
import BridgeOverSeaSection from "@/components/website/home/BridgeOverSeaSection";
import { authClient } from "@/lib/auth/client";
import { toast } from "@/lib/toast";

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function AuthCard() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const queryMode = searchParams.get("mode") === "signup" ? "signup" : "signin";
  const [userSelectedMode, setUserSelectedMode] = useState<"signin" | "signup" | null>(null);
  const mode = userSelectedMode ?? queryMode;

  // Shared UI Feedback States
  const [loading, setLoading] = useState(false);

  // Sign In Form States
  const [signInEmail, setSignInEmail] = useState("");
  const [signInPassword, setSignInPassword] = useState("");

  // Sign Up Form States
  const [signUpName, setSignUpName] = useState("");
  const [signUpEmail, setSignUpEmail] = useState("");
  const [signUpPhone, setSignUpPhone] = useState("");
  const [signUpPassword, setSignUpPassword] = useState("");
  const [signUpConfirmPassword, setSignUpConfirmPassword] = useState("");

  // Sign Up Pre-Verification Email OTP States
  const [emailOtpSent, setEmailOtpSent] = useState(false);
  const [emailOtpCode, setEmailOtpCode] = useState("");
  const [emailVerified, setEmailVerified] = useState(false);
  const [emailVerificationToken, setEmailVerificationToken] = useState<string | null>(null);
  const [sendingEmailOtp, setSendingEmailOtp] = useState(false);
  const [verifyingEmailOtp, setVerifyingEmailOtp] = useState(false);

  // Forgot Password States
  const [forgotStep, setForgotStep] = useState<null | "email" | "otp" | "reset">(null);
  const [forgotEmail, setForgotEmail] = useState("");
  const [forgotOtpCode, setForgotOtpCode] = useState("");
  const [forgotResetToken, setForgotResetToken] = useState<string | null>(null);
  const [forgotNewPassword, setForgotNewPassword] = useState("");
  const [forgotConfirmPassword, setForgotConfirmPassword] = useState("");

  // Admin 2FA OTP Verification States
  const [adminOtpStep, setAdminOtpStep] = useState(false);
  const [adminEmailPending, setAdminEmailPending] = useState("");
  const [adminOtpCode, setAdminOtpCode] = useState("");

  // Redirect if already logged in
  const [sessionChecked, setSessionChecked] = useState(false);

  useEffect(() => {
    async function checkExistingSessions() {
      try {
        const adminRes = await fetch("/api/auth/admin-session");
        const adminData = await adminRes.json();
        if (adminRes.ok && adminData.authenticated) {
          router.replace("/admin/dashboard");
          return;
        }
      } catch {
        /* no admin session */
      }

      try {
        const meRes = await fetch("/api/auth/me");
        if (meRes.ok) {
          const meData = await meRes.json();
          if (meData.authenticated && meData.user) {
            if (meData.user.role === "admin") {
              router.replace("/admin/dashboard");
            } else if (meData.user.role === "teacher") {
              router.replace("/teacher/dashboard");
            } else {
              router.replace("/student/dashboard");
            }
            return;
          }
        }
      } catch {
        /* no better-auth session */
      }

      setSessionChecked(true);
    }
    checkExistingSessions();
  }, [router]);

  const resetSignUpEmailVerification = () => {
    setEmailOtpSent(false);
    setEmailOtpCode("");
    setEmailVerified(false);
    setEmailVerificationToken(null);
  };

  const switchMode = (nextMode: "signin" | "signup") => {
    setUserSelectedMode(nextMode);
    setForgotStep(null);
    setForgotOtpCode("");
    setForgotResetToken(null);
    setForgotNewPassword("");
    setForgotConfirmPassword("");
    setAdminOtpStep(false);
    setAdminOtpCode("");
  };

  const openForgotPassword = () => {
    setForgotEmail(signInEmail.trim());
    setForgotOtpCode("");
    setForgotResetToken(null);
    setForgotNewPassword("");
    setForgotConfirmPassword("");
    setForgotStep("email");
  };

  // =========================================================================
  // 1. SIGN IN HANDLER (Admin 2FA OR Student/Teacher Better Auth)
  // =========================================================================
  const handleSignInSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    const normalizedEmail = signInEmail.trim().toLowerCase();

    try {
      const adminRes = await fetch("/api/auth/admin-login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: normalizedEmail,
          password: signInPassword,
        }),
      });

      const adminData = await adminRes.json();

      if (adminRes.ok && adminData.requireOtp) {
        setLoading(false);
        setAdminOtpStep(true);
        setAdminEmailPending(normalizedEmail);
        toast.info(
          adminData.message ||
            `Security verification code sent to ${normalizedEmail}.`
        );
        return;
      }

      if (!adminRes.ok && !adminData.isStudent) {
        setLoading(false);
        toast.error(adminData.error || "Invalid credentials.");
        return;
      }
    } catch (adminErr) {
      console.error("Admin login check error:", adminErr);
    }

    const { error } = await authClient.signIn.email({
      email: normalizedEmail,
      password: signInPassword,
    });

    if (error) {
      setLoading(false);
      toast.error(error.message || "Invalid email or password.");
      return;
    }

    let role = "student";
    try {
      const meRes = await fetch("/api/auth/me");
      if (meRes.ok) {
        const meData = await meRes.json();
        role = meData.user?.role || "student";
      }
    } catch {
      /* default student */
    }

    setLoading(false);

    if (role === "admin") {
      router.push("/admin/dashboard");
    } else if (role === "teacher") {
      router.push("/teacher/dashboard");
    } else {
      router.push("/student/dashboard");
    }
    router.refresh();
  };

  // =========================================================================
  // 1B. ADMIN 2FA OTP VERIFICATION
  // =========================================================================
  const handleVerifyAdminOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      const res = await fetch("/api/auth/admin-verify-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: adminEmailPending,
          otp: adminOtpCode.trim(),
        }),
      });

      const result = await res.json();
      setLoading(false);

      if (!res.ok) {
        toast.error(result.error || "Invalid verification code.");
        return;
      }

      router.push("/admin/dashboard");
      router.refresh();
    } catch {
      setLoading(false);
      toast.error("Failed to complete admin verification. Please try again.");
    }
  };

  const handleResendAdminOtp = async () => {
    setLoading(true);

    try {
      const res = await fetch("/api/auth/admin-login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: adminEmailPending,
          password: signInPassword,
        }),
      });

      const data = await res.json();
      setLoading(false);

      if (res.ok && data.requireOtp) {
        toast.info(`A fresh 6-digit code was sent to ${adminEmailPending}.`);
      } else {
        toast.error("Unable to resend code. Please sign in again.");
      }
    } catch {
      setLoading(false);
      toast.error("Network error. Please try again.");
    }
  };

  // =========================================================================
  // 2. SIGN UP: PRE-VERIFY EMAIL OTP BEFORE ACCOUNT CREATION
  // =========================================================================
  const handleSendSignUpEmailOtp = async () => {
    const normalizedEmail = signUpEmail.trim().toLowerCase();
    if (!EMAIL_REGEX.test(normalizedEmail)) {
      toast.error("Please enter a valid email address first.");
      return;
    }

    setSendingEmailOtp(true);
    try {
      const res = await fetch("/api/auth/send-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fullName: signUpName.trim(),
          email: normalizedEmail,
        }),
      });

      const result = await res.json();
      if (!res.ok) {
        toast.error(result.error || "Unable to send verification code.");
        return;
      }

      setEmailOtpSent(true);
      setEmailOtpCode("");
      toast.info(`Verification code sent to ${normalizedEmail}.`);
    } catch {
      toast.error("Failed to send verification code. Please try again.");
    } finally {
      setSendingEmailOtp(false);
    }
  };

  const handleConfirmSignUpEmailOtp = async () => {
    const normalizedEmail = signUpEmail.trim().toLowerCase();
    if (!/^\d{6}$/.test(emailOtpCode.trim())) {
      toast.error("Please enter the 6-digit verification code.");
      return;
    }

    setVerifyingEmailOtp(true);
    try {
      const res = await fetch("/api/auth/verify-email-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: normalizedEmail,
          otp: emailOtpCode.trim(),
        }),
      });

      const result = await res.json();
      if (!res.ok) {
        toast.error(result.error || "Invalid verification code.");
        return;
      }

      setEmailVerified(true);
      setEmailVerificationToken(result.verificationToken);
      setEmailOtpSent(false);
      toast.success(`Email ${normalizedEmail} verified successfully.`);
    } catch {
      toast.error("Unable to verify code. Please try again.");
    } finally {
      setVerifyingEmailOtp(false);
    }
  };

  const handleSignUpSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!emailVerified || !emailVerificationToken) {
      toast.error("Please verify your email address before creating your account.");
      return;
    }

    if (signUpPassword.length < 8) {
      toast.error("Password must be at least 8 characters long.");
      return;
    }

    if (signUpPassword !== signUpConfirmPassword) {
      toast.error("Passwords do not match.");
      return;
    }

    setLoading(true);
    const normalizedEmail = signUpEmail.trim().toLowerCase();

    try {
      const res = await fetch("/api/auth/verify-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fullName: signUpName.trim(),
          email: normalizedEmail,
          phone: signUpPhone.trim(),
          password: signUpPassword,
          confirmPassword: signUpConfirmPassword,
          verificationToken: emailVerificationToken,
        }),
      });

      const result = await res.json();
      if (!res.ok) {
        setLoading(false);
        toast.error(result.error || "Could not create account. Please try again.");
        return;
      }

      const { error: loginError } = await authClient.signIn.email({
        email: normalizedEmail,
        password: signUpPassword,
      });

      setLoading(false);

      if (loginError) {
        switchMode("signin");
        setSignInEmail(normalizedEmail);
        toast.success("Account created! Please sign in with your email and password.");
        return;
      }

      router.push("/student/dashboard");
      router.refresh();
    } catch {
      setLoading(false);
      toast.error("Network error while creating account. Please try again.");
    }
  };

  // =========================================================================
  // 3. FORGOT PASSWORD FLOW (EMAIL -> OTP -> RESET)
  // =========================================================================
  const handleForgotSendOtp = async (e: React.FormEvent) => {
    e.preventDefault();

    const normalizedEmail = forgotEmail.trim().toLowerCase();
    if (!EMAIL_REGEX.test(normalizedEmail)) {
      toast.error("Please enter a valid email address.");
      return;
    }

    setLoading(true);
    try {
      const res = await fetch("/api/auth/forgot-password/send-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: normalizedEmail }),
      });

      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || "Unable to send password reset code.");
        return;
      }

      setForgotStep("otp");
      setForgotOtpCode("");
      toast.info(`We sent a 6-digit reset code to ${normalizedEmail}.`);
    } catch {
      toast.error("Network error. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const handleForgotVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!/^\d{6}$/.test(forgotOtpCode.trim())) {
      toast.error("Please enter the 6-digit reset code.");
      return;
    }

    setLoading(true);
    try {
      const res = await fetch("/api/auth/forgot-password/verify-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: forgotEmail.trim().toLowerCase(),
          otp: forgotOtpCode.trim(),
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || "Invalid reset code.");
        return;
      }

      setForgotResetToken(data.resetToken);
      setForgotStep("reset");
      toast.success("Email verified. Choose your new password below.");
    } catch {
      toast.error("Network error. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const handleForgotResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();

    if (forgotNewPassword.length < 8) {
      toast.error("New password must be at least 8 characters long.");
      return;
    }

    if (forgotNewPassword !== forgotConfirmPassword) {
      toast.error("Passwords do not match.");
      return;
    }

    setLoading(true);
    const normalizedEmail = forgotEmail.trim().toLowerCase();

    try {
      const res = await fetch("/api/auth/forgot-password/reset", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: normalizedEmail,
          resetToken: forgotResetToken,
          password: forgotNewPassword,
          confirmPassword: forgotConfirmPassword,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || "Unable to reset password.");
        return;
      }

      setForgotStep(null);
      setForgotResetToken(null);
      setForgotOtpCode("");
      setForgotNewPassword("");
      setForgotConfirmPassword("");
      setUserSelectedMode("signin");
      setSignInEmail(normalizedEmail);
      setSignInPassword("");
      toast.success("Password updated successfully. Please sign in with your new password.");
    } catch {
      toast.error("Network error. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const isSignUpEmailValid = EMAIL_REGEX.test(signUpEmail.trim());
  const signUpPasswordsMatch =
    signUpConfirmPassword.length > 0 && signUpPassword === signUpConfirmPassword;
  const signUpPasswordsMismatch =
    signUpConfirmPassword.length > 0 && signUpPassword !== signUpConfirmPassword;

  const forgotPasswordsMismatch =
    forgotConfirmPassword.length > 0 &&
    forgotNewPassword !== forgotConfirmPassword;
  const forgotPasswordsMatch =
    forgotConfirmPassword.length > 0 &&
    forgotNewPassword === forgotConfirmPassword;

  const headerTitle = adminOtpStep
    ? "Admin Security Check"
    : forgotStep === "email"
    ? "Forgot Password"
    : forgotStep === "otp"
    ? "Verify Reset Code"
    : forgotStep === "reset"
    ? "Create New Password"
    : mode === "signin"
    ? "Welcome Back"
    : "Join EducaBridge";

  const headerSubtitle = adminOtpStep
    ? `Enter the 6-digit security code sent to ${adminEmailPending}.`
    : forgotStep === "email"
    ? "Enter your account email and we will send a 6-digit OTP to reset your password."
    : forgotStep === "otp"
    ? `Enter the 6-digit code sent to ${forgotEmail.trim().toLowerCase()}.`
    : forgotStep === "reset"
    ? "Set a strong new password for your EducaBridge account."
    : mode === "signin"
    ? "Sign in to access your portal and live class links."
    : "Verify your email and create your student account.";

  return (
    <div className="max-w-md w-full space-y-6 bg-white p-7 sm:p-9 rounded-3xl border border-slate-200/90 shadow-sm">
      {!sessionChecked ? (
        <div className="py-12 text-center">
          <div className="w-8 h-8 border-[3px] border-[#2458CC] border-t-transparent rounded-full animate-spin mx-auto mb-3" />
          <p className="text-sm text-slate-500">Checking session…</p>
        </div>
      ) : (
        <>
          {/* Brand Header */}
          <div className="text-center space-y-2">
            <div className="flex justify-center mb-1">
              <Logo size="md" />
            </div>
            <h1 className="text-2xl sm:text-3xl font-black text-[#09265D] tracking-tight">
              {headerTitle}
            </h1>
            <p className="text-xs sm:text-sm text-slate-500 leading-relaxed">
              {headerSubtitle}
            </p>
          </div>

          {/* Mode Switcher */}
          {!adminOtpStep && !forgotStep && (
            <div className="grid grid-cols-2 p-1.5 bg-[#F2F6FF] rounded-2xl border border-blue-100">
              <button
                type="button"
                onClick={() => switchMode("signin")}
                className={`flex items-center justify-center gap-2 py-2 px-3 rounded-xl text-xs sm:text-sm font-bold transition-all cursor-pointer ${
                  mode === "signin"
                    ? "bg-white text-[#09265D] shadow-xs"
                    : "text-slate-600 hover:text-[#09265D]"
                }`}
              >
                <LogIn className="w-4 h-4 text-[#2458CC]" />
                <span>Sign In</span>
              </button>

              <button
                type="button"
                onClick={() => switchMode("signup")}
                className={`flex items-center justify-center gap-2 py-2 px-3 rounded-xl text-xs sm:text-sm font-bold transition-all cursor-pointer ${
                  mode === "signup"
                    ? "bg-white text-[#09265D] shadow-xs"
                    : "text-slate-600 hover:text-[#09265D]"
                }`}
              >
                <UserPlus className="w-4 h-4 text-[#2458CC]" />
                <span>Create Account</span>
              </button>
            </div>
          )}

          {/* =================================================================
              SIGN IN VIEW
              ================================================================= */}
          {mode === "signin" && !adminOtpStep && !forgotStep && (
            <>
              <form onSubmit={handleSignInSubmit} className="space-y-4">
                <div>
                  <label
                    htmlFor="signin-email"
                    className="block text-xs font-bold text-[#09265D] uppercase tracking-wider mb-1"
                  >
                    Email Address
                  </label>
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                      <Mail className="w-4 h-4" />
                    </div>
                    <input
                      id="signin-email"
                      type="email"
                      autoComplete="email"
                      required
                      value={signInEmail}
                      onChange={(e) => setSignInEmail(e.target.value)}
                      placeholder="name@example.com"
                      className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#2458CC] focus:border-transparent transition-all placeholder:text-slate-400"
                    />
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label
                      htmlFor="signin-password"
                      className="block text-xs font-bold text-[#09265D] uppercase tracking-wider"
                    >
                      Password
                    </label>
                    <button
                      type="button"
                      onClick={openForgotPassword}
                      className="text-xs text-[#2458CC] hover:underline font-semibold cursor-pointer"
                    >
                      Forgot password?
                    </button>
                  </div>
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                      <Lock className="w-4 h-4" />
                    </div>
                    <input
                      id="signin-password"
                      type="password"
                      autoComplete="current-password"
                      required
                      value={signInPassword}
                      onChange={(e) => setSignInPassword(e.target.value)}
                      placeholder="••••••••"
                      className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#2458CC] focus:border-transparent transition-all placeholder:text-slate-400"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full flex items-center justify-center gap-2 py-3 px-4 rounded-full bg-[#2458CC] hover:bg-[#09265D] disabled:opacity-60 text-white font-bold text-sm shadow-sm transition-colors cursor-pointer mt-1"
                >
                  {loading ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Signing In…</span>
                    </>
                  ) : (
                    <>
                      <span>Sign In</span>
                      <ArrowRight className="w-4 h-4" />
                    </>
                  )}
                </button>
              </form>

              <div className="text-center pt-3 border-t border-slate-100 text-xs text-slate-600">
                <span>New to EducaBridge? </span>
                <button
                  type="button"
                  onClick={() => switchMode("signup")}
                  className="font-bold text-[#2458CC] hover:underline cursor-pointer"
                >
                  Create an account &rarr;
                </button>
              </div>
            </>
          )}

          {/* =================================================================
              FORGOT PASSWORD VIEW (EMAIL -> OTP -> NEW PASSWORD)
              ================================================================= */}
          {forgotStep === "email" && (
            <form onSubmit={handleForgotSendOtp} className="space-y-4">
              <div>
                <label
                  htmlFor="forgot-email"
                  className="block text-xs font-bold text-[#09265D] uppercase tracking-wider mb-1"
                >
                  Account Email Address
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                    <Mail className="w-4 h-4" />
                  </div>
                  <input
                    id="forgot-email"
                    type="email"
                    required
                    value={forgotEmail}
                    onChange={(e) => setForgotEmail(e.target.value)}
                    placeholder="name@example.com"
                    className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#2458CC] focus:border-transparent"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full flex items-center justify-center gap-2 py-3 px-4 rounded-full bg-[#2458CC] hover:bg-[#09265D] disabled:opacity-60 text-white font-bold text-sm transition-colors cursor-pointer"
              >
                {loading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Sending Reset OTP…</span>
                  </>
                ) : (
                  <>
                    <span>Send Reset OTP</span>
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={() => switchMode("signin")}
                className="w-full text-center text-xs font-semibold text-slate-600 hover:text-[#09265D] cursor-pointer"
              >
                &larr; Back to Sign In
              </button>
            </form>
          )}

          {forgotStep === "otp" && (
            <form onSubmit={handleForgotVerifyOtp} className="space-y-4">
              <div>
                <label
                  htmlFor="forgot-otp"
                  className="block text-xs font-bold text-[#09265D] uppercase tracking-wider mb-1"
                >
                  6-Digit Reset Code
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                    <KeyRound className="w-4 h-4" />
                  </div>
                  <input
                    id="forgot-otp"
                    type="text"
                    inputMode="numeric"
                    maxLength={6}
                    required
                    autoFocus
                    value={forgotOtpCode}
                    onChange={(e) => setForgotOtpCode(e.target.value.replace(/\D/g, ""))}
                    placeholder="123456"
                    className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 text-center font-mono text-xl tracking-[0.35em] text-[#09265D] font-bold focus:outline-none focus:ring-2 focus:ring-[#2458CC] focus:border-transparent"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={loading || forgotOtpCode.length !== 6}
                className="w-full flex items-center justify-center gap-2 py-3 px-4 rounded-full bg-[#2458CC] hover:bg-[#09265D] disabled:opacity-50 text-white font-bold text-sm transition-colors cursor-pointer"
              >
                {loading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Verifying…</span>
                  </>
                ) : (
                  <>
                    <span>Verify Code</span>
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>

              <div className="flex items-center justify-between pt-1 text-xs text-slate-600">
                <button
                  type="button"
                  onClick={() => {
                    setForgotStep("email");
                    setForgotOtpCode("");
                  }}
                  className="hover:underline cursor-pointer"
                >
                  &larr; Change email
                </button>
                <button
                  type="button"
                  onClick={handleForgotSendOtp}
                  disabled={loading}
                  className="font-bold text-[#2458CC] hover:underline disabled:opacity-50 cursor-pointer"
                >
                  Resend code
                </button>
              </div>
            </form>
          )}

          {forgotStep === "reset" && (
            <form onSubmit={handleForgotResetPassword} className="space-y-4">
              <div>
                <label
                  htmlFor="forgot-new-password"
                  className="block text-xs font-bold text-[#09265D] uppercase tracking-wider mb-1"
                >
                  New Password
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                    <Lock className="w-4 h-4" />
                  </div>
                  <input
                    id="forgot-new-password"
                    type="password"
                    autoComplete="new-password"
                    required
                    minLength={8}
                    value={forgotNewPassword}
                    onChange={(e) => setForgotNewPassword(e.target.value)}
                    placeholder="Min. 8 characters"
                    className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#2458CC] focus:border-transparent"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="forgot-confirm-password"
                  className="block text-xs font-bold text-[#09265D] uppercase tracking-wider mb-1"
                >
                  Confirm New Password
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                    <Lock className="w-4 h-4" />
                  </div>
                  <input
                    id="forgot-confirm-password"
                    type="password"
                    autoComplete="new-password"
                    required
                    minLength={8}
                    value={forgotConfirmPassword}
                    onChange={(e) => setForgotConfirmPassword(e.target.value)}
                    placeholder="Re-enter new password"
                    className={`w-full pl-10 pr-4 py-2.5 rounded-xl border text-sm focus:outline-none focus:ring-2 focus:border-transparent ${
                      forgotPasswordsMismatch
                        ? "border-red-300 focus:ring-red-400"
                        : forgotPasswordsMatch
                        ? "border-emerald-300 focus:ring-emerald-400"
                        : "border-slate-200 focus:ring-[#2458CC]"
                    }`}
                  />
                </div>
                {forgotPasswordsMismatch && (
                  <p className="text-[11px] font-semibold text-red-600 mt-1">
                    Passwords do not match.
                  </p>
                )}
                {forgotPasswordsMatch && (
                  <p className="text-[11px] font-semibold text-emerald-600 mt-1">
                    Passwords match.
                  </p>
                )}
              </div>

              <button
                type="submit"
                disabled={
                  loading ||
                  forgotNewPassword.length < 8 ||
                  !forgotPasswordsMatch
                }
                className="w-full flex items-center justify-center gap-2 py-3 px-4 rounded-full bg-[#2458CC] hover:bg-[#09265D] disabled:opacity-50 text-white font-bold text-sm transition-colors cursor-pointer"
              >
                {loading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Updating Password…</span>
                  </>
                ) : (
                  <>
                    <span>Reset Password</span>
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>
            </form>
          )}

          {/* =================================================================
              ADMIN 2FA OTP VERIFICATION
              ================================================================= */}
          {adminOtpStep && (
            <form onSubmit={handleVerifyAdminOtp} className="space-y-4">
              <div className="p-3.5 bg-blue-50/80 rounded-2xl border border-blue-100 flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-[#09265D] text-white flex items-center justify-center shrink-0">
                  <KeyRound className="w-5 h-5 text-blue-200" />
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-bold text-[#09265D]">
                    Administrator 2FA Required
                  </p>
                  <p className="text-[11px] text-slate-500 truncate">
                    {adminEmailPending}
                  </p>
                </div>
              </div>

              <div>
                <label
                  htmlFor="admin-otp-code"
                  className="block text-xs font-bold text-[#09265D] uppercase tracking-wider mb-1"
                >
                  6-Digit Admin Verification Code
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                    <KeyRound className="w-4 h-4" />
                  </div>
                  <input
                    id="admin-otp-code"
                    type="text"
                    inputMode="numeric"
                    maxLength={6}
                    required
                    autoFocus
                    value={adminOtpCode}
                    onChange={(e) =>
                      setAdminOtpCode(e.target.value.replace(/\D/g, ""))
                    }
                    placeholder="123456"
                    className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 text-center font-mono text-xl tracking-[0.35em] text-[#09265D] font-bold focus:outline-none focus:ring-2 focus:ring-[#2458CC] focus:border-transparent"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={loading || adminOtpCode.length !== 6}
                className="w-full flex items-center justify-center gap-2 py-3 px-4 rounded-full bg-[#09265D] hover:bg-[#06193e] disabled:opacity-50 text-white font-bold text-sm transition-colors cursor-pointer"
              >
                {loading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Authorizing Admin Access…</span>
                  </>
                ) : (
                  <>
                    <span>Verify &amp; Enter Admin Dashboard</span>
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>

              <div className="flex items-center justify-between pt-2 text-xs text-slate-600">
                <button
                  type="button"
                  onClick={() => {
                    setAdminOtpStep(false);
                    setAdminOtpCode("");
                  }}
                  className="hover:underline cursor-pointer"
                >
                  &larr; Back to sign in
                </button>
                <button
                  type="button"
                  onClick={handleResendAdminOtp}
                  disabled={loading}
                  className="font-bold text-[#2458CC] hover:underline disabled:opacity-50 cursor-pointer"
                >
                  Resend code
                </button>
              </div>
            </form>
          )}

          {/* =================================================================
              CREATE ACCOUNT VIEW (PRE-VERIFY EMAIL OTP + CONFIRM PASSWORD)
              ================================================================= */}
          {mode === "signup" && !adminOtpStep && !forgotStep && (
            <>
              <form onSubmit={handleSignUpSubmit} className="space-y-3.5">
                {/* Full Name */}
                <div>
                  <label
                    htmlFor="signup-name"
                    className="block text-xs font-bold text-[#09265D] uppercase tracking-wider mb-1"
                  >
                    Full Name
                  </label>
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                      <User className="w-4 h-4" />
                    </div>
                    <input
                      id="signup-name"
                      type="text"
                      autoComplete="name"
                      required
                      value={signUpName}
                      onChange={(e) => setSignUpName(e.target.value)}
                      placeholder="e.g. Ananya Sharma"
                      className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#2458CC] focus:border-transparent placeholder:text-slate-400"
                    />
                  </div>
                </div>

                {/* Email with Inline Verify Email Button & Verified Badge */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between mb-1">
                    <label
                      htmlFor="signup-email"
                      className="block text-xs font-bold text-[#09265D] uppercase tracking-wider"
                    >
                      Email Address
                    </label>
                    {emailVerified && (
                      <button
                        type="button"
                        onClick={() => {
                          resetSignUpEmailVerification();
                        }}
                        className="text-[11px] font-semibold text-[#2458CC] hover:underline cursor-pointer"
                      >
                        Change email
                      </button>
                    )}
                  </div>

                  <div className="flex gap-2">
                    <div className="relative flex-1 min-w-0">
                      <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                        <Mail className="w-4 h-4" />
                      </div>
                      <input
                        id="signup-email"
                        type="email"
                        autoComplete="email"
                        required
                        readOnly={emailVerified}
                        value={signUpEmail}
                        onChange={(e) => {
                          setSignUpEmail(e.target.value);
                          if (emailOtpSent || emailVerified) {
                            resetSignUpEmailVerification();
                          }
                        }}
                        placeholder="name@example.com"
                        className={`w-full pl-10 py-2.5 rounded-xl border text-sm focus:outline-none transition-all placeholder:text-slate-400 ${
                          emailVerified
                            ? "pr-24 border-emerald-300 bg-emerald-50/50 text-[#09265D]"
                            : "pr-4 border-slate-200 focus:ring-2 focus:ring-[#2458CC] focus:border-transparent"
                        }`}
                      />
                      {emailVerified && (
                        <span className="absolute right-2.5 top-1/2 -translate-y-1/2 inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-700 text-[11px] font-bold">
                          <ShieldCheck className="w-3.5 h-3.5" />
                          Verified
                        </span>
                      )}
                    </div>

                    {isSignUpEmailValid && !emailVerified && (
                      <button
                        type="button"
                        onClick={handleSendSignUpEmailOtp}
                        disabled={sendingEmailOtp}
                        className="shrink-0 px-3.5 py-2.5 rounded-xl bg-[#09265D] hover:bg-[#2458CC] disabled:opacity-60 text-white text-xs font-bold transition-colors cursor-pointer"
                      >
                        {sendingEmailOtp
                          ? "Sending…"
                          : emailOtpSent
                          ? "Resend"
                          : "Verify Email"}
                      </button>
                    )}
                  </div>

                  {/* Inline OTP Verification Input */}
                  {emailOtpSent && !emailVerified && (
                    <div className="p-3 rounded-xl bg-[#F2F6FF] border border-blue-100 space-y-2">
                      <p className="text-[11px] font-semibold text-[#09265D]">
                        Enter the 6-digit OTP sent to your email:
                      </p>
                      <div className="flex gap-2">
                        <input
                          id="signup-email-otp"
                          type="text"
                          inputMode="numeric"
                          maxLength={6}
                          value={emailOtpCode}
                          onChange={(e) =>
                            setEmailOtpCode(e.target.value.replace(/\D/g, ""))
                          }
                          placeholder="123456"
                          className="flex-1 min-w-0 px-3 py-2 rounded-lg border border-slate-200 bg-white text-center font-mono text-base tracking-[0.25em] font-bold text-[#09265D] focus:outline-none focus:ring-2 focus:ring-[#2458CC]"
                        />
                        <button
                          type="button"
                          onClick={handleConfirmSignUpEmailOtp}
                          disabled={
                            verifyingEmailOtp || emailOtpCode.length !== 6
                          }
                          className="shrink-0 px-4 py-2 rounded-lg bg-[#2458CC] hover:bg-[#09265D] disabled:opacity-50 text-white text-xs font-bold transition-colors cursor-pointer"
                        >
                          {verifyingEmailOtp ? "Checking…" : "Verify"}
                        </button>
                      </div>
                    </div>
                  )}
                </div>

                {/* Phone / WhatsApp */}
                <div>
                  <label
                    htmlFor="signup-phone"
                    className="block text-xs font-bold text-[#09265D] uppercase tracking-wider mb-1"
                  >
                    Phone / WhatsApp
                  </label>
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                      <Phone className="w-4 h-4" />
                    </div>
                    <input
                      id="signup-phone"
                      type="tel"
                      required
                      value={signUpPhone}
                      onChange={(e) => setSignUpPhone(e.target.value)}
                      placeholder="+91 95403 06253"
                      className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#2458CC] focus:border-transparent placeholder:text-slate-400"
                    />
                  </div>
                </div>

                {/* Create Password */}
                <div>
                  <label
                    htmlFor="signup-password"
                    className="block text-xs font-bold text-[#09265D] uppercase tracking-wider mb-1"
                  >
                    Create Password
                  </label>
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                      <Lock className="w-4 h-4" />
                    </div>
                    <input
                      id="signup-password"
                      type="password"
                      autoComplete="new-password"
                      required
                      minLength={8}
                      value={signUpPassword}
                      onChange={(e) => setSignUpPassword(e.target.value)}
                      placeholder="Min. 8 characters"
                      className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#2458CC] focus:border-transparent placeholder:text-slate-400"
                    />
                  </div>
                </div>

                {/* Confirm Password */}
                <div>
                  <label
                    htmlFor="signup-confirm-password"
                    className="block text-xs font-bold text-[#09265D] uppercase tracking-wider mb-1"
                  >
                    Confirm Password
                  </label>
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                      <Lock className="w-4 h-4" />
                    </div>
                    <input
                      id="signup-confirm-password"
                      type="password"
                      autoComplete="new-password"
                      required
                      minLength={8}
                      value={signUpConfirmPassword}
                      onChange={(e) => setSignUpConfirmPassword(e.target.value)}
                      placeholder="Re-enter your password"
                      className={`w-full pl-10 pr-4 py-2.5 rounded-xl border text-sm focus:outline-none focus:ring-2 focus:border-transparent placeholder:text-slate-400 ${
                        signUpPasswordsMismatch
                          ? "border-red-300 focus:ring-red-400"
                          : signUpPasswordsMatch
                          ? "border-emerald-300 focus:ring-emerald-400"
                          : "border-slate-200 focus:ring-[#2458CC]"
                      }`}
                    />
                  </div>
                  {signUpPasswordsMismatch && (
                    <p className="text-[11px] font-semibold text-red-600 mt-1">
                      Passwords do not match.
                    </p>
                  )}
                  {signUpPasswordsMatch && (
                    <p className="text-[11px] font-semibold text-emerald-600 mt-1">
                      Passwords match.
                    </p>
                  )}
                </div>

                <div className="flex items-start pt-1">
                  <input
                    id="signup-terms"
                    type="checkbox"
                    required
                    className="h-4 w-4 rounded border-slate-300 text-[#2458CC] focus:ring-[#2458CC] mt-0.5"
                  />
                  <label
                    htmlFor="signup-terms"
                    className="ml-2 block text-xs text-slate-600 leading-snug"
                  >
                    I agree to receive batch schedules and demo orientation from EducaBridge Academy.
                  </label>
                </div>

                <button
                  type="submit"
                  disabled={
                    loading ||
                    !emailVerified ||
                    signUpPassword.length < 8 ||
                    !signUpPasswordsMatch
                  }
                  className="w-full flex items-center justify-center gap-2 py-3 px-4 rounded-full bg-[#2458CC] hover:bg-[#09265D] disabled:opacity-50 text-white font-bold text-sm shadow-sm transition-colors cursor-pointer mt-1"
                >
                  {loading ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Creating Account…</span>
                    </>
                  ) : (
                    <>
                      <span>Create Account</span>
                      <ArrowRight className="w-4 h-4" />
                    </>
                  )}
                </button>
              </form>

              <div className="text-center pt-3 border-t border-slate-100 text-xs text-slate-600">
                <span>Already have an account? </span>
                <button
                  type="button"
                  onClick={() => switchMode("signin")}
                  className="font-bold text-[#2458CC] hover:underline cursor-pointer"
                >
                  Sign in here &rarr;
                </button>
              </div>
            </>
          )}

          {/* Support Help Link */}
          <div className="pt-2 text-center">
            <Link
              href="/contact"
              className="inline-flex items-center gap-1.5 text-xs text-slate-500 hover:text-[#09265D] transition-colors"
            >
              <HelpCircle className="w-3.5 h-3.5 text-blue-500" />
              <span>Need help with admissions? Contact us</span>
            </Link>
          </div>
        </>
      )}
    </div>
  );
}

export default function AuthPage() {
  return (
    <div className="bg-white overflow-x-clip">
      <div className="min-h-[70vh] flex items-center justify-center py-10 sm:py-14 px-4 sm:px-6 lg:px-8 bg-white">
        <Suspense
          fallback={
            <div className="max-w-md w-full bg-white p-8 rounded-3xl border border-slate-200 text-center py-16">
              <div className="w-8 h-8 border-3 border-[#2458CC] border-t-transparent rounded-full animate-spin mx-auto mb-3" />
              <p className="text-sm text-slate-500">Loading portal…</p>
            </div>
          }
        >
          <AuthCard />
        </Suspense>
      </div>

      <BridgeOverSeaSection blendToDeep />
    </div>
  );
}
