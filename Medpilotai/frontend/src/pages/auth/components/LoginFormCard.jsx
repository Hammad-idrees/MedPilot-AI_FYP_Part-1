import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Alert } from "../../../components/ui/Alert";
import { Button } from "../../../components/ui/Button";
import { useLogin } from "../../../features/auth/hooks/useLogin";
import { getDashboardPathForRole } from "../../../utils/routing";

function mapFieldErrors(apiError) {
  const data = apiError?.data;
  if (!data || typeof data !== "object") return {};
  if (!Array.isArray(data.errors)) return {};

  const out = {};
  for (const e of data.errors) {
    if (e?.field && !out[e.field]) out[e.field] = e.message || "Invalid value";
  }
  return out;
}

function IconInput({
  label,
  type = "text",
  value,
  onChange,
  placeholder,
  autoComplete,
  error,
  icon,
}) {
  return (
    <div className="space-y-1.5">
      <label className="text-sm font-medium text-(--text)">{label}</label>
      <div
        className={[
          "flex items-center gap-2 rounded-xl border px-3 py-2 transition",
          "bg-[#F9FAFB]",
          error
            ? "border-(--error) ring-2 ring-(--error)"
            : "border-(--border) focus-within:ring-2 focus-within:ring-(--primary)",
        ].join(" ")}
      >
        <span className="text-(--muted)">{icon}</span>
        <input
          className="w-full bg-transparent text-sm text-(--text) outline-none placeholder:text-(--muted)"
          type={type}
          value={value}
          onChange={onChange}
          placeholder={placeholder}
          autoComplete={autoComplete}
        />
      </div>
      {error ? <div className="text-xs text-(--error)">{error}</div> : null}
    </div>
  );
}

function MailIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path
        d="M4 6h16v12H4V6Z"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinejoin="round"
      />
      <path
        d="m4 7 8 6 8-6"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function LockIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path
        d="M7 11V8a5 5 0 0 1 10 0v3"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
      />
      <path
        d="M6 11h12v10H6V11Z"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function ShieldIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path
        d="M12 2 20 6v6c0 5-3.5 9.5-8 10-4.5-.5-8-5-8-10V6l8-4Z"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinejoin="round"
      />
      <path
        d="m9 12 2 2 4-4"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function LoginFormCard() {
  const { login, isLoading, error, setError } = useLogin();
  const navigate = useNavigate();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [rememberMe, setRememberMe] = useState(true);

  const fieldErrors = useMemo(() => mapFieldErrors(error), [error]);
  const topError = (error && (error.message || error.data?.message)) || null;

  const onSubmit = async (e) => {
    e.preventDefault();
    try {
      const data = await login({ email, password });
      // Remember-me is UI-only for now; token storage is handled by AuthContext.
      // (We can later change token persistence based on rememberMe.)
      void rememberMe;
      navigate(getDashboardPathForRole(data?.user?.role), { replace: true });
    } catch {
      // handled by hook state
    }
  };

  return (
    <div className="mt-6 rounded-2xl border border-(--border) bg-white p-6 shadow-sm">
      <div className="mb-5">
        <div className="text-2xl font-semibold text-(--text)">Welcome back</div>
        <div className="mt-1 text-sm text-(--muted)">
          Sign in to access your dashboard.
        </div>
      </div>

      {topError ? (
        <div className="mb-4">
          <Alert tone="error" title="Login failed">
            {topError}
          </Alert>
        </div>
      ) : null}

      <form className="space-y-4" onSubmit={onSubmit}>
        <IconInput
          label="Email address"
          type="email"
          value={email}
          onChange={(e) => {
            setEmail(e.target.value);
            if (error) setError(null);
          }}
          placeholder="name@clinic.com"
          autoComplete="email"
          error={fieldErrors.email}
          icon={<MailIcon />}
        />

        <IconInput
          label="Password"
          type="password"
          value={password}
          onChange={(e) => {
            setPassword(e.target.value);
            if (error) setError(null);
          }}
          placeholder="••••••••"
          autoComplete="current-password"
          error={fieldErrors.password}
          icon={<LockIcon />}
        />

        <div className="flex items-center justify-between">
          <label className="flex items-center gap-2 text-sm text-(--text)">
            <input
              type="checkbox"
              checked={rememberMe}
              onChange={(e) => setRememberMe(e.target.checked)}
              className="h-4 w-4 rounded border-(--border) text-(--primary) focus:ring-(--primary)"
            />
            Remember me
          </label>
          <button
            type="button"
            className="text-sm font-medium text-(--primary) hover:underline"
            onClick={() => alert("Forgot password flow will be added later.")}
          >
            Forgot password?
          </button>
        </div>

        <button
          type="submit"
          disabled={isLoading || !email || !password}
          className={[
            "w-full rounded-xl px-4 py-2.5 text-sm font-semibold text-white transition",
            "bg-linear-to-r from-[#2563EB] to-[#0EA5E9]",
            "hover:opacity-95 disabled:opacity-60 disabled:cursor-not-allowed",
            "focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-(--primary)",
          ].join(" ")}
        >
          {isLoading ? "Signing in..." : "Sign In"}
        </button>

        <div className="flex items-start gap-2 rounded-xl bg-(--badge) p-3 text-sm text-(--text)">
          <span className="mt-0.5 text-(--primary)">
            <ShieldIcon />
          </span>
          <div>
            This is a secure clinical system. All data is encrypted and protected.
          </div>
        </div>
      </form>
    </div>
  );
}

