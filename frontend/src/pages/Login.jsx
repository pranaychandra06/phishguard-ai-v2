import { useState } from "react";

import {
  Link,
  Navigate,
  useNavigate,
} from "react-router-dom";

import {
  ShieldCheck,
  Mail,
  Lock,
  Eye,
  EyeOff,
  ArrowRight,
  Loader2,
  AlertCircle,
} from "lucide-react";

import { useAuth } from "../context/AuthContext";


export default function Login() {

  const navigate = useNavigate();

  const {
    login,
    loading,
    isAuthenticated,
  } = useAuth();

  const [email, setEmail] = useState("");

  const [password, setPassword] = useState("");

  const [showPassword, setShowPassword] = useState(false);

  const [error, setError] = useState("");


  async function handleSubmit(e) {

    e.preventDefault();

    setError("");

    try {

      await login(email.trim(), password);

      navigate("/", { replace: true });

    } catch (err) {

      const detail = err.response?.data?.detail;

      setError(
        typeof detail === "string"
          ? detail
          : "Unable to sign in. Please try again."
      );
    }
  }


  if (isAuthenticated) {
    return <Navigate to="/" replace />;
  }


  return (

    <div className="relative flex min-h-screen items-center justify-center overflow-hidden bg-[#080d16] px-5 py-12">

      <div className="pointer-events-none absolute left-1/4 top-0 h-96 w-96 rounded-full bg-emerald-500/10 blur-[150px]" />

      <div className="pointer-events-none absolute bottom-0 right-0 h-96 w-96 rounded-full bg-blue-500/10 blur-[150px]" />

      <div className="relative w-full max-w-md">

        {/* Brand */}

        <div className="mb-8 text-center">

          <div className="mx-auto mb-5 flex h-20 w-20 items-center justify-center rounded-3xl border border-emerald-500/30 bg-emerald-500/10">

            <ShieldCheck
              size={42}
              className="text-emerald-400"
            />

          </div>

          <h1 className="text-3xl font-bold text-white">
            PhishGuard AI
          </h1>

          <p className="mt-2 text-xs font-semibold tracking-[0.3em] text-emerald-400">
            PROFESSIONAL 2.0
          </p>

        </div>


        {/* Login Card */}

        <div className="rounded-3xl border border-slate-800 bg-[#101827]/90 p-8 shadow-2xl backdrop-blur-xl">

          <h2 className="text-center text-2xl font-bold text-white">
            Welcome Back
          </h2>

          <p className="mt-2 text-center text-sm text-slate-400">
            Sign in to your security workspace
          </p>


          {error && (

            <div
              role="alert"
              className="mt-5 flex items-center gap-3 rounded-xl border border-red-500/20 bg-red-500/10 p-3 text-sm text-red-400"
            >

              <AlertCircle size={20} />

              {error}

            </div>
          )}


          <form
            onSubmit={handleSubmit}
            className="mt-7 space-y-5"
          >

            {/* Email */}

            <div>

              <label
                htmlFor="login-email"
                className="mb-2 block text-sm font-medium text-slate-300"
              >
                Email Address
              </label>

              <div className="relative">

                <Mail
                  size={19}
                  className="absolute left-4 top-4 text-slate-500"
                />

                <input
                  id="login-email"
                  type="email"
                  autoComplete="email"
                  required
                  maxLength={255}
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Enter your email"
                  className="w-full rounded-xl border border-slate-700 bg-[#080d16] py-3.5 pl-12 pr-4 text-white outline-none transition focus:border-emerald-500"
                />

              </div>

            </div>


            {/* Password */}

            <div>

              <label
                htmlFor="login-password"
                className="mb-2 block text-sm font-medium text-slate-300"
              >
                Password
              </label>

              <div className="relative">

                <Lock
                  size={19}
                  className="absolute left-4 top-4 text-slate-500"
                />

                <input
                  id="login-password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="current-password"
                  required
                  maxLength={128}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  className="w-full rounded-xl border border-slate-700 bg-[#080d16] py-3.5 pl-12 pr-12 text-white outline-none transition focus:border-emerald-500"
                />

                <button
                  type="button"
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-4 top-4 text-slate-500 hover:text-white"
                >

                  {showPassword
                    ? <EyeOff size={19} />
                    : <Eye size={19} />
                  }

                </button>

              </div>

            </div>


            {/* Submit Button */}

            <button
              type="submit"
              disabled={loading}
              className="flex w-full items-center justify-center gap-3 rounded-xl bg-emerald-500 py-3.5 font-bold text-[#080d16] transition hover:bg-emerald-400 disabled:cursor-not-allowed disabled:opacity-50"
            >

              {loading ? (

                <>
                  <Loader2
                    size={20}
                    className="animate-spin"
                  />

                  Signing in...
                </>

              ) : (

                <>
                  Sign In
                  <ArrowRight size={19} />
                </>

              )}

            </button>

          </form>


          <p className="mt-7 text-center text-sm text-slate-400">

            Don't have an account?{" "}

            <Link
              to="/register"
              className="font-semibold text-emerald-400 hover:text-emerald-300"
            >
              Create Account
            </Link>

          </p>

        </div>


        {/* Footer */}

        <div className="mt-7 flex items-center justify-center gap-2 text-xs text-slate-500">

          <ShieldCheck size={16} />

          PhishGuard AI Security Intelligence Platform

        </div>

      </div>

    </div>
  );
}