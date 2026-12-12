import { useState } from "react";

import {
  Link,
  Navigate,
  useNavigate,
} from "react-router-dom";

import {
  ShieldCheck,
  User,
  Mail,
  Lock,
  Eye,
  EyeOff,
  UserPlus,
  Loader2,
  AlertCircle,
} from "lucide-react";

import { useAuth } from "../context/AuthContext";


export default function Register() {

  const navigate = useNavigate();

  const {
    register,
    loading,
    isAuthenticated,
  } = useAuth();

  const [fullName, setFullName] = useState("");

  const [email, setEmail] = useState("");

  const [password, setPassword] = useState("");

  const [confirmPassword, setConfirmPassword] = useState("");

  const [showPassword, setShowPassword] = useState(false);

  const [error, setError] = useState("");


  async function handleSubmit(e) {

    e.preventDefault();

    setError("");

    if (fullName.trim().length < 2) {

      setError("Please enter your full name.");

      return;
    }

    if (password.length < 12) {

      setError(
        "Password must contain at least 12 characters."
      );

      return;
    }

    if (password !== confirmPassword) {

      setError("Passwords do not match.");

      return;
    }

    try {

      await register({

        full_name: fullName.trim(),

        email: email.trim(),

        password,

      });

      navigate("/login", { replace: true });

    } catch (err) {

      const detail = err.response?.data?.detail;

      setError(
        typeof detail === "string"
          ? detail
          : "Registration failed. Please check your details."
      );
    }
  }


  if (isAuthenticated) {
    return <Navigate to="/" replace />;
  }


  const inputStyle =
    "w-full rounded-xl border border-slate-700 bg-[#080d16] py-3.5 pl-12 pr-12 text-white outline-none transition focus:border-emerald-500";


  return (

    <div className="relative flex min-h-screen items-center justify-center overflow-hidden bg-[#080d16] px-5 py-10">

      <div className="pointer-events-none absolute left-0 top-0 h-96 w-96 rounded-full bg-emerald-500/10 blur-[150px]" />

      <div className="pointer-events-none absolute bottom-0 right-0 h-96 w-96 rounded-full bg-blue-500/10 blur-[150px]" />


      <div className="relative w-full max-w-md">

        {/* Brand */}

        <div className="mb-7 text-center">

          <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl border border-emerald-500/30 bg-emerald-500/10">

            <ShieldCheck
              size={36}
              className="text-emerald-400"
            />

          </div>

          <h1 className="text-3xl font-bold text-white">
            PhishGuard AI
          </h1>

          <p className="mt-2 text-xs tracking-[0.3em] text-emerald-400">
            PROFESSIONAL 2.0
          </p>

        </div>


        {/* Registration Card */}

        <div className="rounded-3xl border border-slate-800 bg-[#101827]/90 p-8 shadow-2xl backdrop-blur-xl">

          <h2 className="text-center text-2xl font-bold text-white">
            Create Account
          </h2>

          <p className="mt-2 text-center text-sm text-slate-400">
            Start your security intelligence journey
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
            className="mt-6 space-y-4"
          >

            {/* Full Name */}

            <div>

              <label
                htmlFor="register-name"
                className="mb-2 block text-sm text-slate-300"
              >
                Full Name
              </label>

              <div className="relative">

                <User
                  size={19}
                  className="absolute left-4 top-4 text-slate-500"
                />

                <input
                  id="register-name"
                  type="text"
                  autoComplete="name"
                  required
                  maxLength={150}
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Enter your full name"
                  className={inputStyle}
                />

              </div>

            </div>


            {/* Email */}

            <div>

              <label
                htmlFor="register-email"
                className="mb-2 block text-sm text-slate-300"
              >
                Email Address
              </label>

              <div className="relative">

                <Mail
                  size={19}
                  className="absolute left-4 top-4 text-slate-500"
                />

                <input
                  id="register-email"
                  type="email"
                  autoComplete="email"
                  required
                  maxLength={255}
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Enter your email"
                  className={inputStyle}
                />

              </div>

            </div>


            {/* Password */}

            <div>

              <label
                htmlFor="register-password"
                className="mb-2 block text-sm text-slate-300"
              >
                Password
              </label>

              <div className="relative">

                <Lock
                  size={19}
                  className="absolute left-4 top-4 text-slate-500"
                />

                <input
                  id="register-password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="new-password"
                  required
                  minLength={12}
                  maxLength={128}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Create a password"
                  className={inputStyle}
                />

                <button
                  type="button"
                  aria-label={showPassword ? "Hide passwords" : "Show passwords"}
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-4 top-4 text-slate-500 hover:text-white"
                >

                  {showPassword
                    ? <EyeOff size={19} />
                    : <Eye size={19} />
                  }

                </button>

              </div>

              <p className="mt-2 text-xs text-slate-500">
                Minimum 12 characters
              </p>

            </div>


            {/* Confirm Password */}

            <div>

              <label
                htmlFor="confirm-password"
                className="mb-2 block text-sm text-slate-300"
              >
                Confirm Password
              </label>

              <div className="relative">

                <Lock
                  size={19}
                  className="absolute left-4 top-4 text-slate-500"
                />

                <input
                  id="confirm-password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="new-password"
                  required
                  maxLength={128}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Confirm your password"
                  className={inputStyle}
                />

              </div>

              {confirmPassword && (

                <p className={`mt-2 text-xs ${
                  password === confirmPassword
                    ? "text-emerald-400"
                    : "text-red-400"
                }`}>

                  {password === confirmPassword
                    ? "Passwords match"
                    : "Passwords do not match"
                  }

                </p>

              )}

            </div>


            {/* Register Button */}

            <button
              type="submit"
              disabled={loading}
              className="mt-3 flex w-full items-center justify-center gap-3 rounded-xl bg-emerald-500 py-3.5 font-bold text-[#080d16] transition hover:bg-emerald-400 disabled:cursor-not-allowed disabled:opacity-50"
            >

              {loading ? (

                <>
                  <Loader2
                    size={20}
                    className="animate-spin"
                  />

                  Creating account...
                </>

              ) : (

                <>
                  <UserPlus size={20} />
                  Create Account
                </>

              )}

            </button>

          </form>


          <p className="mt-6 text-center text-sm text-slate-400">

            Already have an account?{" "}

            <Link
              to="/login"
              className="font-semibold text-emerald-400 hover:text-emerald-300"
            >
              Sign In
            </Link>

          </p>

        </div>

        <p className="mt-6 text-center text-xs text-slate-500">
          PhishGuard AI Security Intelligence Platform
        </p>

      </div>

    </div>
  );
}