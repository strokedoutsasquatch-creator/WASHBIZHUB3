import { useState, useCallback, useEffect, useMemo } from "react";
import { useLocation, Link, useSearch } from "wouter";
import { Helmet } from "react-helmet-async";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Separator } from "@/components/ui/separator";
import { Checkbox } from "@/components/ui/checkbox";
import { Progress } from "@/components/ui/progress";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";
import { queryClient, apiRequest } from "@/lib/queryClient";
import {
  Mail, Lock, Eye, EyeOff, Loader2, ArrowRight, Shield,
  Users, CheckCircle2, Sparkles, ArrowLeft, User
} from "lucide-react";
import { SiGoogle } from "react-icons/si";

type AuthStep = "initial" | "email-options" | "magic-link-sent" | "password-login" | "password-signup";

function getPasswordStrength(password: string): {
  label: string;
  color: string;
  progress: number;
} {
  if (!password) return { label: "", color: "", progress: 0 };

  let score = 0;
  if (password.length >= 8) score++;
  if (password.length >= 12) score++;
  if (/[A-Z]/.test(password)) score++;
  if (/[a-z]/.test(password)) score++;
  if (/[0-9]/.test(password)) score++;
  if (/[^A-Za-z0-9]/.test(password)) score++;

  if (score <= 2) return { label: "Weak", color: "bg-red-500", progress: 33 };
  if (score <= 4) return { label: "Medium", color: "bg-amber-500", progress: 66 };
  return { label: "Strong", color: "bg-green-500", progress: 100 };
}

export default function UnifiedAuth() {
  const { isAuthenticated, isLoading } = useAuth();
  const [, setLocation] = useLocation();
  const searchString = useSearch();
  const { toast } = useToast();

  const params = new URLSearchParams(searchString);
  const redirectUrl = params.get("redirect") || "/";
  const isSignupIntent = typeof window !== "undefined" && window.location.pathname.includes("signup");

  const [step, setStep] = useState<AuthStep>("initial");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [acceptTerms, setAcceptTerms] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState("");

  const passwordStrength = useMemo(() => getPasswordStrength(password), [password]);

  const isPasswordValid = useMemo(() => {
    return password.length >= 8 &&
      /[A-Z]/.test(password) &&
      /[a-z]/.test(password) &&
      /[0-9]/.test(password);
  }, [password]);

  useEffect(() => {
    if (isAuthenticated && !isLoading) {
      setLocation(redirectUrl);
    }
  }, [isAuthenticated, isLoading, setLocation, redirectUrl]);

  const handleGoogleAuth = useCallback(() => {
    const redirect = redirectUrl && redirectUrl !== "/"
      ? `?redirect=${encodeURIComponent(redirectUrl)}`
      : "";
    window.location.href = `/api/auth/google/login${redirect}`;
  }, [redirectUrl]);

  const handleSendMagicLink = useCallback(async () => {
    if (!email) {
      setError("Please enter your email address");
      return;
    }
    setError("");
    setIsSubmitting(true);

    try {
      const response = await apiRequest("POST", "/api/auth/magic-link", { email });

      if (!response.ok) {
        const data = await response.json();
        setError(data.error || "Failed to send magic link");
        return;
      }

      setStep("magic-link-sent");
      toast({
        title: "Check your email!",
        description: "We've sent you a secure link to sign in.",
      });
    } catch (err) {
      setError("Failed to send magic link. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  }, [email, toast]);

  const handlePasswordLogin = useCallback(async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setIsSubmitting(true);

    try {
      const response = await apiRequest("POST", "/api/auth/login", { email, password });

      if (!response.ok) {
        const data = await response.json();
        setError(data.error || "Invalid email or password");
        return;
      }

      toast({
        title: "Welcome back!",
        description: "You've successfully signed in.",
      });

      queryClient.invalidateQueries({ queryKey: ["/api/auth/user"] });
      setLocation(redirectUrl);
    } catch (err) {
      setError("Login failed. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  }, [email, password, toast, setLocation, redirectUrl]);

  const handlePasswordSignup = useCallback(async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    if (!acceptTerms) {
      setError("Please accept the Terms of Service and Privacy Policy");
      return;
    }

    if (!isPasswordValid) {
      setError("Password must be at least 8 characters with uppercase, lowercase, and number");
      return;
    }

    setIsSubmitting(true);

    try {
      const signupData: Record<string, string> = { email, password };
      if (firstName.trim()) signupData.firstName = firstName.trim();
      if (lastName.trim()) signupData.lastName = lastName.trim();

      const response = await apiRequest("POST", "/api/auth/signup", signupData);

      if (!response.ok) {
        const data = await response.json();
        setError(data.error || "Unable to create account");
        return;
      }

      toast({
        title: "Account Created!",
        description: "Please check your email to verify your account.",
      });

      setStep("magic-link-sent");
    } catch (err) {
      setError("Registration failed. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  }, [email, password, firstName, lastName, acceptTerms, isPasswordValid, toast]);

  const goBack = useCallback(() => {
    setError("");
    if (step === "password-login" || step === "password-signup") {
      setStep("email-options");
    } else if (step === "email-options" || step === "magic-link-sent") {
      setStep("initial");
      setEmail("");
    }
  }, [step]);

  if (isLoading) {
    return (
      <div className="min-h-screen bg-muted/30 flex items-center justify-center p-4" data-testid="auth-loading">
        <Loader2 className="h-12 w-12 text-[#C8A661] animate-spin" />
      </div>
    );
  }

  return (
    <>
      <Helmet>
        <title>{isSignupIntent ? "Sign Up" : "Sign In"} | WashBizHub</title>
        <meta name="description" content="Sign in or create your WashBizHub account. Access CLEANBI scoring, calculators, courses, and connect with 74,000+ laundromat professionals." />
        <link rel="canonical" href={`https://washbizhub.com/${isSignupIntent ? "signup" : "signin"}`} />
      </Helmet>

      <div className="min-h-screen bg-muted/30 flex items-center justify-center p-4" data-testid="unified-auth-page">
        <div className="w-full max-w-md">
          <Card className="bg-card border shadow-sm overflow-hidden" data-testid="auth-card">
            <div className="h-1 bg-[#C8A661]" />

            <CardContent className="p-6 md:p-8">
              {step !== "initial" && step !== "magic-link-sent" && (
                <button
                  onClick={goBack}
                  className="flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground mb-4 transition-colors"
                  data-testid="button-back"
                >
                  <ArrowLeft className="h-4 w-4" />
                  Back
                </button>
              )}

              <div className="text-center mb-6">
                <h1 className="text-2xl font-bold text-foreground mb-2" data-testid="text-title">
                  {step === "initial" && (isSignupIntent ? "Create Your Account" : "Welcome Back")}
                  {step === "email-options" && "Continue with Email"}
                  {step === "magic-link-sent" && "Check Your Email"}
                  {step === "password-login" && "Sign In"}
                  {step === "password-signup" && "Create Account"}
                </h1>
                <p className="text-muted-foreground text-sm">
                  {step === "initial" && "Join 74,000+ laundromat professionals"}
                  {step === "email-options" && "Choose how you'd like to continue"}
                  {step === "magic-link-sent" && "We sent a secure link to your email"}
                  {step === "password-login" && "Enter your password to sign in"}
                  {step === "password-signup" && "Set up your account details"}
                </p>
              </div>

              {error && (
                <div className="flex gap-2 p-3 bg-destructive/10 border border-destructive/30 rounded-lg text-sm text-destructive mb-4" data-testid="error-message">
                  <span>{error}</span>
                </div>
              )}

              {step === "initial" && (
                <div className="space-y-4">
                  <Button
                    onClick={handleGoogleAuth}
                    className="w-full h-12 bg-white hover:bg-gray-50 text-gray-700 border border-gray-300 dark:bg-gray-800 dark:hover:bg-gray-700 dark:text-gray-200 dark:border-gray-600 font-semibold text-base gap-3"
                    data-testid="button-google-auth"
                  >
                    <SiGoogle className="h-5 w-5 text-[#4285F4]" />
                    Continue with Google
                  </Button>

                  <div className="relative">
                    <div className="absolute inset-0 flex items-center">
                      <Separator className="w-full" />
                    </div>
                    <div className="relative flex justify-center text-xs uppercase">
                      <span className="bg-card px-3 text-muted-foreground">or</span>
                    </div>
                  </div>

                  <Button
                    variant="outline"
                    onClick={() => setStep("email-options")}
                    className="w-full h-12 font-semibold text-base gap-3"
                    data-testid="button-email-options"
                  >
                    <Mail className="h-5 w-5" />
                    Continue with Email
                  </Button>

                  <div className="pt-4 space-y-3">
                    <div className="flex items-center gap-2 text-xs text-muted-foreground">
                      <Shield className="h-4 w-4 text-green-600" />
                      <span>Secure login with 256-bit encryption</span>
                    </div>
                    <div className="flex items-center gap-2 text-xs text-muted-foreground">
                      <Users className="h-4 w-4 text-[#C8A661]" />
                      <span>Join 74,000+ laundromat professionals</span>
                    </div>
                  </div>
                </div>
              )}

              {step === "email-options" && (
                <div className="space-y-4">
                  <div className="space-y-2">
                    <label className="text-sm font-medium">Email Address</label>
                    <div className="relative">
                      <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                      <Input
                        type="email"
                        placeholder="you@example.com"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        className="pl-10 h-11 text-foreground bg-background"
                        autoFocus
                        data-testid="input-email"
                      />
                    </div>
                  </div>

                  <Button
                    onClick={handleSendMagicLink}
                    disabled={isSubmitting || !email}
                    className="w-full h-11 bg-[#0A1628] hover:bg-[#1a3a5c] text-white font-semibold gap-2"
                    data-testid="button-send-magic-link"
                  >
                    {isSubmitting ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" />
                        Sending...
                      </>
                    ) : (
                      <>
                        <Sparkles className="h-4 w-4" />
                        Send Magic Link
                        <ArrowRight className="h-4 w-4 ml-auto" />
                      </>
                    )}
                  </Button>

                  <p className="text-xs text-center text-muted-foreground">
                    No password needed - we'll email you a secure link
                  </p>

                  <div className="relative py-2">
                    <div className="absolute inset-0 flex items-center">
                      <Separator className="w-full" />
                    </div>
                    <div className="relative flex justify-center text-xs">
                      <span className="bg-card px-3 text-muted-foreground">or use password</span>
                    </div>
                  </div>

                  <div className="flex gap-3">
                    <Button
                      variant="outline"
                      onClick={() => setStep("password-login")}
                      className="flex-1 h-10"
                      data-testid="button-password-login"
                    >
                      <Lock className="h-4 w-4 mr-2" />
                      Sign In
                    </Button>
                    <Button
                      variant="outline"
                      onClick={() => setStep("password-signup")}
                      className="flex-1 h-10"
                      data-testid="button-password-signup"
                    >
                      <User className="h-4 w-4 mr-2" />
                      Sign Up
                    </Button>
                  </div>
                </div>
              )}

              {step === "magic-link-sent" && (
                <div className="text-center py-4">
                  <div className="h-16 w-16 rounded-full bg-green-100 dark:bg-green-900/30 flex items-center justify-center mx-auto mb-4">
                    <Mail className="h-8 w-8 text-green-600 dark:text-green-400" />
                  </div>

                  <p className="text-sm text-muted-foreground mb-2">
                    We sent a link to
                  </p>
                  <p className="font-semibold text-foreground mb-4" data-testid="text-email-sent">
                    {email}
                  </p>

                  <p className="text-xs text-muted-foreground mb-6">
                    Click the link in your email to sign in. The link expires in 15 minutes.
                  </p>

                  <div className="space-y-3">
                    <Button
                      variant="outline"
                      onClick={handleSendMagicLink}
                      disabled={isSubmitting}
                      className="w-full"
                      data-testid="button-resend-link"
                    >
                      {isSubmitting ? (
                        <Loader2 className="h-4 w-4 animate-spin mr-2" />
                      ) : null}
                      Resend Link
                    </Button>

                    <Button
                      variant="ghost"
                      onClick={() => {
                        setStep("initial");
                        setEmail("");
                      }}
                      className="w-full"
                      data-testid="button-use-different-email"
                    >
                      Use a different email
                    </Button>
                  </div>
                </div>
              )}

              {step === "password-login" && (
                <form onSubmit={handlePasswordLogin} className="space-y-4">
                  <div className="space-y-2">
                    <label className="text-sm font-medium">Email</label>
                    <div className="relative">
                      <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                      <Input
                        type="email"
                        placeholder="you@example.com"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        className="pl-10 h-11 text-foreground bg-background"
                        disabled={isSubmitting}
                        data-testid="input-login-email"
                      />
                    </div>
                  </div>

                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <label className="text-sm font-medium">Password</label>
                      <Link
                        href="/forgot-password"
                        className="text-xs text-[#C8A661] hover:underline"
                        data-testid="link-forgot-password"
                      >
                        Forgot password?
                      </Link>
                    </div>
                    <div className="relative">
                      <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                      <Input
                        type={showPassword ? "text" : "password"}
                        placeholder="Enter your password"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        className="pl-10 pr-10 h-11 text-foreground bg-background"
                        disabled={isSubmitting}
                        data-testid="input-login-password"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword(!showPassword)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                        data-testid="button-toggle-password"
                      >
                        {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                      </button>
                    </div>
                  </div>

                  <Button
                    type="submit"
                    disabled={isSubmitting || !email || !password}
                    className="w-full h-11 bg-[#0A1628] hover:bg-[#1a3a5c] text-white font-semibold"
                    data-testid="button-submit-login"
                  >
                    {isSubmitting ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin mr-2" />
                        Signing in...
                      </>
                    ) : (
                      "Sign In"
                    )}
                  </Button>

                  <p className="text-center text-sm text-muted-foreground">
                    Don't have an account?{" "}
                    <button
                      type="button"
                      onClick={() => setStep("password-signup")}
                      className="text-[#C8A661] hover:underline font-medium"
                      data-testid="link-to-signup"
                    >
                      Create one
                    </button>
                  </p>
                </form>
              )}

              {step === "password-signup" && (
                <form onSubmit={handlePasswordSignup} className="space-y-4">
                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-2">
                      <label className="text-sm font-medium">First Name</label>
                      <Input
                        type="text"
                        placeholder="John"
                        value={firstName}
                        onChange={(e) => setFirstName(e.target.value)}
                        className="h-11 text-foreground bg-background"
                        disabled={isSubmitting}
                        data-testid="input-first-name"
                      />
                    </div>
                    <div className="space-y-2">
                      <label className="text-sm font-medium">Last Name</label>
                      <Input
                        type="text"
                        placeholder="Doe"
                        value={lastName}
                        onChange={(e) => setLastName(e.target.value)}
                        className="h-11 text-foreground bg-background"
                        disabled={isSubmitting}
                        data-testid="input-last-name"
                      />
                    </div>
                  </div>

                  <div className="space-y-2">
                    <label className="text-sm font-medium">Email <span className="text-red-500">*</span></label>
                    <div className="relative">
                      <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                      <Input
                        type="email"
                        placeholder="you@example.com"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        className="pl-10 h-11 text-foreground bg-background"
                        disabled={isSubmitting}
                        required
                        data-testid="input-signup-email"
                      />
                    </div>
                  </div>

                  <div className="space-y-2">
                    <label className="text-sm font-medium">Password <span className="text-red-500">*</span></label>
                    <div className="relative">
                      <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                      <Input
                        type={showPassword ? "text" : "password"}
                        placeholder="Create a strong password"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        className="pl-10 pr-10 h-11 text-foreground bg-background"
                        disabled={isSubmitting}
                        required
                        data-testid="input-signup-password"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword(!showPassword)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                        data-testid="button-toggle-signup-password"
                      >
                        {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                      </button>
                    </div>
                    {password && (
                      <div className="space-y-1">
                        <div className="flex items-center justify-between text-xs">
                          <span className="text-muted-foreground">Password strength:</span>
                          <span className={passwordStrength.label === "Strong" ? "text-green-600" : passwordStrength.label === "Medium" ? "text-amber-600" : "text-red-600"}>
                            {passwordStrength.label}
                          </span>
                        </div>
                        <Progress value={passwordStrength.progress} className="h-1.5" />
                      </div>
                    )}
                    <p className="text-xs text-muted-foreground">
                      Min 8 characters with uppercase, lowercase, and number
                    </p>
                  </div>

                  <div className="flex items-start gap-2">
                    <Checkbox
                      id="accept-terms"
                      checked={acceptTerms}
                      onCheckedChange={(checked) => setAcceptTerms(checked === true)}
                      data-testid="checkbox-accept-terms"
                    />
                    <label htmlFor="accept-terms" className="text-xs text-muted-foreground leading-tight cursor-pointer">
                      I agree to the{" "}
                      <Link href="/terms" className="text-[#C8A661] hover:underline">Terms of Service</Link>
                      {" "}and{" "}
                      <Link href="/privacy" className="text-[#C8A661] hover:underline">Privacy Policy</Link>
                    </label>
                  </div>

                  <Button
                    type="submit"
                    disabled={isSubmitting || !email || !password || !acceptTerms || !isPasswordValid}
                    className="w-full h-11 bg-[#0A1628] hover:bg-[#1a3a5c] text-white font-semibold"
                    data-testid="button-submit-signup"
                  >
                    {isSubmitting ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin mr-2" />
                        Creating account...
                      </>
                    ) : (
                      "Create Account"
                    )}
                  </Button>

                  <p className="text-center text-sm text-muted-foreground">
                    Already have an account?{" "}
                    <button
                      type="button"
                      onClick={() => setStep("password-login")}
                      className="text-[#C8A661] hover:underline font-medium"
                      data-testid="link-to-login"
                    >
                      Sign in
                    </button>
                  </p>
                </form>
              )}
            </CardContent>
          </Card>

          <div className="flex items-center justify-center gap-4 mt-6 text-xs text-muted-foreground">
            <div className="flex items-center gap-1.5">
              <Shield className="h-4 w-4 text-green-600" />
              <span>256-bit SSL</span>
            </div>
            <div className="flex items-center gap-1.5">
              <CheckCircle2 className="h-4 w-4 text-green-600" />
              <span>SOC 2</span>
            </div>
            <div className="flex items-center gap-1.5">
              <Users className="h-4 w-4 text-[#C8A661]" />
              <span>74K+ Users</span>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
