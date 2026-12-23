import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { SiteLayout } from "@/components/site/SiteLayout";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/useAuth";

type AdminLoginStep = "credentials" | "enroll" | "challenge";

export const Route = createFileRoute("/admin/login")({
  head: () => ({
    meta: [{ title: "Admin sign in — Jibens" }, { name: "robots", content: "noindex" }],
  }),
  component: AdminLoginPage,
});

function AdminLoginPage() {
  const navigate = useNavigate();
  const { user, isAdmin, isStoreAdmin, loading } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [step, setStep] = useState<AdminLoginStep>("credentials");
  const [factorId, setFactorId] = useState<string | null>(null);
  const [qrCode, setQrCode] = useState<string | null>(null);
  const [totpSecret, setTotpSecret] = useState<string | null>(null);
  const [verificationCode, setVerificationCode] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!loading && user && isAdmin) void navigate({ to: "/admin" });
  }, [loading, user, isAdmin, navigate]);

  async function prepareSecondFactor() {
    const { data: factors, error: factorsError } = await supabase.auth.mfa.listFactors();
    if (factorsError) throw factorsError;

    const verifiedFactor = factors.totp[0];
    if (verifiedFactor) {
      setFactorId(verifiedFactor.id);
      setQrCode(null);
      setTotpSecret(null);
      setVerificationCode("");
      setStep("challenge");
      return;
    }

    const pendingFactors = factors.all.filter(
      (factor) => factor.factor_type === "totp" && factor.status === "unverified",
    );
    for (const factor of pendingFactors) {
      const { error } = await supabase.auth.mfa.unenroll({ factorId: factor.id });
      if (error) throw error;
    }

    const { data: enrollment, error: enrollmentError } = await supabase.auth.mfa.enroll({
      factorType: "totp",
      friendlyName: "Jibens Admin",
    });
    if (enrollmentError) throw enrollmentError;

    setFactorId(enrollment.id);
    setQrCode(enrollment.totp.qr_code);
    setTotpSecret(enrollment.totp.secret);
    setVerificationCode("");
    setStep("enroll");
  }

  async function submitCredentials(event: React.FormEvent) {
    event.preventDefault();
    setSubmitting(true);
    try {
      const { error: signInError } = await supabase.auth.signInWithPassword({ email, password });
      if (signInError) throw signInError;

      const { data: hasAdminRole, error: roleError } = await supabase.rpc("jibens_has_admin_role");
      if (roleError || !hasAdminRole) {
        const { error: signOutError } = await supabase.auth.signOut();
        if (signOutError) throw signOutError;
        if (roleError) throw roleError;
        toast.error("This account does not have Jibens admin access.");
        return;
      }

      await prepareSecondFactor();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Admin sign-in failed");
    } finally {
      setSubmitting(false);
    }
  }

  async function continueExistingSession() {
    setSubmitting(true);
    try {
      await prepareSecondFactor();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not start admin verification");
    } finally {
      setSubmitting(false);
    }
  }

  async function verifySecondFactor(event: React.FormEvent) {
    event.preventDefault();
    if (!factorId) {
      toast.error("The authenticator step expired. Sign in again to continue.");
      setStep("credentials");
      return;
    }

    setSubmitting(true);
    try {
      const { error: verifyError } = await supabase.auth.mfa.challengeAndVerify({
        factorId,
        code: verificationCode,
      });
      if (verifyError) throw verifyError;

      const { data: assurance, error: assuranceError } =
        await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
      if (assuranceError) throw assuranceError;
      if (assurance.currentLevel !== "aal2") {
        throw new Error("The second factor was not confirmed. Please try again.");
      }

      const { data: hasAdminAccess, error: accessError } = await supabase.rpc("jibens_is_admin");
      if (accessError || !hasAdminAccess) {
        const { error: signOutError } = await supabase.auth.signOut();
        if (signOutError) throw signOutError;
        if (accessError) throw accessError;
        throw new Error("Admin access could not be confirmed.");
      }

      toast.success("Admin sign-in successful");
      await navigate({ to: "/admin" });
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Could not verify the authenticator code",
      );
    } finally {
      setSubmitting(false);
    }
  }

  async function cancelAndSignOut() {
    setSubmitting(true);
    try {
      const { error } = await supabase.auth.signOut();
      if (error) throw error;
      setStep("credentials");
      setFactorId(null);
      setQrCode(null);
      setTotpSecret(null);
      setVerificationCode("");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not sign out");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <SiteLayout>
      <section className="mx-auto max-w-md px-4 py-16 sm:px-6">
        <div className="rounded-3xl bg-card p-8 shadow-card">
          <p className="text-xs uppercase tracking-[0.2em] text-primary">Jibens store</p>
          <h1 className="mt-3 font-display text-3xl">Admin sign in</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            {step === "credentials"
              ? "Sign in with your admin account, then confirm with your authenticator app."
              : step === "enroll"
                ? "Set up an authenticator app to protect your admin account."
                : "Enter the current 6-digit code from your authenticator app."}
          </p>

          {step === "credentials" && user && isStoreAdmin && !isAdmin ? (
            <div className="mt-6 space-y-4">
              <p className="text-sm leading-6 text-muted-foreground">
                Your admin account is signed in, but this session still needs its second step.
              </p>
              <button
                type="button"
                disabled={submitting || loading}
                onClick={() => void continueExistingSession()}
                className="w-full rounded-full bg-primary py-3 text-sm font-semibold text-primary-foreground disabled:opacity-60"
              >
                {submitting ? "Preparing verification…" : "Continue to verification"}
              </button>
            </div>
          ) : step === "credentials" ? (
            <form onSubmit={submitCredentials} className="mt-6 space-y-4">
              <label className="block">
                <span className="mb-1.5 block text-xs uppercase tracking-wider text-muted-foreground">
                  Admin email
                </span>
                <input
                  type="email"
                  required
                  autoComplete="username"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  className="input"
                />
              </label>
              <label className="block">
                <span className="mb-1.5 block text-xs uppercase tracking-wider text-muted-foreground">
                  Password
                </span>
                <input
                  type="password"
                  required
                  autoComplete="current-password"
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  className="input"
                />
              </label>
              <button
                disabled={submitting || loading}
                className="w-full rounded-full bg-primary py-3 text-sm font-semibold text-primary-foreground disabled:opacity-60"
              >
                {submitting ? "Signing in…" : "Continue"}
              </button>
            </form>
          ) : (
            <form onSubmit={verifySecondFactor} className="mt-6 space-y-5">
              {step === "enroll" && qrCode && (
                <div className="space-y-4">
                  <ol className="list-decimal space-y-2 pl-5 text-sm leading-6 text-muted-foreground">
                    <li>Open an authenticator app and add a new account.</li>
                    <li>Scan this QR code, then enter the 6-digit code shown by the app.</li>
                  </ol>
                  <img
                    src={`data:image/svg+xml;utf8,${encodeURIComponent(qrCode)}`}
                    alt="QR code for setting up Jibens admin two-factor authentication"
                    className="mx-auto size-48 rounded-xl border border-border bg-white p-3"
                  />
                  {totpSecret && (
                    <details className="rounded-xl border border-border p-3 text-sm">
                      <summary className="cursor-pointer font-medium">
                        Can’t scan the QR code?
                      </summary>
                      <p className="mt-2 text-muted-foreground">
                        Enter this setup key manually in your authenticator app:
                      </p>
                      <code className="mt-2 block break-all rounded bg-muted p-2 text-foreground">
                        {totpSecret}
                      </code>
                    </details>
                  )}
                </div>
              )}
              {step === "challenge" && (
                <p className="text-sm leading-6 text-muted-foreground">
                  Open the authenticator app linked to your Jibens admin account and enter its
                  current code below.
                </p>
              )}
              <label className="block">
                <span className="mb-1.5 block text-xs uppercase tracking-wider text-muted-foreground">
                  Authenticator code
                </span>
                <input
                  type="text"
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  pattern="[0-9]{6}"
                  maxLength={6}
                  required
                  autoFocus
                  value={verificationCode}
                  onChange={(event) =>
                    setVerificationCode(event.target.value.replace(/\D/g, "").slice(0, 6))
                  }
                  className="input text-center text-xl tracking-[0.4em]"
                  aria-label="6-digit authenticator code"
                />
              </label>
              <button
                disabled={submitting || verificationCode.length !== 6}
                className="w-full rounded-full bg-primary py-3 text-sm font-semibold text-primary-foreground disabled:opacity-60"
              >
                {submitting
                  ? "Verifying…"
                  : step === "enroll"
                    ? "Verify and finish setup"
                    : "Verify and sign in"}
              </button>
              <button
                type="button"
                disabled={submitting}
                onClick={() => void cancelAndSignOut()}
                className="w-full rounded-full bg-secondary py-3 text-sm font-semibold text-secondary-foreground disabled:opacity-60"
              >
                Cancel and sign out
              </button>
            </form>
          )}

          <Link to="/auth" className="mt-5 inline-flex text-sm text-primary hover:underline">
            Customer sign in
          </Link>
        </div>
      </section>
      <style>{`.input { width: 100%; padding: 0.625rem 0.875rem; border-radius: 0.625rem; border: 1px solid var(--color-border); background: var(--color-background); font-size: 0.875rem; outline: none; }
      .input:focus { border-color: var(--color-primary); box-shadow: 0 0 0 3px color-mix(in oklab, var(--color-primary) 25%, transparent); }`}</style>
    </SiteLayout>
  );
}
