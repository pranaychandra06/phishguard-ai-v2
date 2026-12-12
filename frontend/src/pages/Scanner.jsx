import { useState } from "react";
import { useLocation } from "react-router-dom";
import { motion } from "framer-motion";

import {
  ScanLine,
  ShieldCheck,
  ShieldAlert,
  Globe,
  Search,
  LoaderCircle,
  AlertTriangle,
  LockKeyhole,
  BrainCircuit,
  Activity,
  Info,
  Fingerprint,
  XCircle,
} from "lucide-react";

import { scanURL } from "../services/api";

export default function Scanner() {
  const location = useLocation();

  const [url, setUrl] = useState(
    location.state?.url || ""
  );

  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState("");

  async function handleScan(event) {
    event.preventDefault();

    setError("");
    setResult(null);

    let target = url.trim();

    if (!target) {
      setError("Please enter a URL.");
      return;
    }

    if (!/^[a-z][a-z0-9+.-]*:/i.test(target)) {
      target = "https://" + target;
    }

    try {
      const parsed = new URL(target);

      if (
        !["http:", "https:"].includes(parsed.protocol) ||
        !parsed.hostname
      ) {
        throw new Error("Invalid URL");
      }
    } catch {
      setError("Please enter a valid HTTP or HTTPS URL.");
      return;
    }

    setLoading(true);

    try {
      const data = await scanURL(target);
      setResult(data);
    } catch (err) {
      if (!err.response) {
        setError(
          "Unable to connect to the analysis server. Please check the backend connection."
        );
      } else {
        setError(
          "URL analysis failed. Please try again."
        );
      }
    } finally {
      setLoading(false);
    }
  }

  const score = Math.min(
    100,
    Math.max(0, Number(result?.risk_score) || 0)
  );

  const riskColor =
    score >= 70
      ? "#fb7185"
      : score >= 35
      ? "#fbbf24"
      : "#34d399";

  const RiskIcon =
    score >= 70
      ? ShieldAlert
      : score >= 35
      ? AlertTriangle
      : ShieldCheck;

  return (
    <div className="space-y-7">

      {/* Page Heading */}

      <motion.div
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
      >
        <div className="mb-2 flex items-center gap-2
          text-xs font-semibold tracking-widest
          text-emerald-400">

          <ScanLine size={17} />
          INTELLIGENT THREAT ANALYSIS

        </div>

        <h1 className="text-3xl font-bold text-white
          md:text-4xl">
          URL Scanner
        </h1>

        <p className="mt-2 text-sm text-slate-400">
          Analyze suspicious URLs using machine learning
          and security indicators.
        </p>
      </motion.div>

      {/* Scanner Input */}

      <motion.section
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="relative overflow-hidden rounded-2xl
        border border-emerald-500/20 bg-gradient-to-br
        from-[#102820] to-[#101b2b] p-6 md:p-8"
      >

        <Fingerprint
          size={220}
          className="pointer-events-none absolute
          -right-10 -top-10 text-emerald-500/5"
        />

        <div className="relative">

          <div className="mb-6 flex items-center gap-4">

            <div className="rounded-2xl
              bg-emerald-500/10 p-4">

              <ScanLine
                size={30}
                className="text-emerald-400"
              />

            </div>

            <div>
              <h2 className="text-xl font-bold text-white">
                Analyze a URL
              </h2>

              <p className="mt-1 text-sm text-slate-400">
                Enter a website URL to inspect
                potential phishing indicators.
              </p>
            </div>

          </div>

          <form
            onSubmit={handleScan}
            className="flex flex-col gap-3 md:flex-row"
          >

            <div className="flex flex-1 items-center gap-3
              rounded-xl border border-slate-700
              bg-[#080d16] px-4
              focus-within:border-emerald-400">

              <Globe
                size={21}
                className="text-slate-500"
              />

              <input
                type="text"
                aria-label="URL to analyze"
                value={url}
                disabled={loading}
                onChange={(e) => setUrl(e.target.value)}
                placeholder="https://example.com"
                maxLength={4096}
                required
                className="w-full bg-transparent py-4
                text-sm text-white outline-none
                placeholder:text-slate-600"
              />

            </div>

            <button
              type="submit"
              disabled={loading}
              className="flex items-center justify-center
              gap-2 rounded-xl bg-emerald-400
              px-7 py-4 text-sm font-bold text-slate-950
              transition hover:bg-emerald-300
              disabled:cursor-not-allowed
              disabled:opacity-50"
            >

              {loading ? (
                <LoaderCircle
                  size={20}
                  className="animate-spin"
                />
              ) : (
                <Search size={20} />
              )}

              {loading ? "Analyzing..." : "Scan URL"}

            </button>

          </form>

          <div className="mt-4 flex items-center gap-2
            text-xs text-slate-500">

            <LockKeyhole size={14} />

            Avoid submitting URLs containing passwords,
            private tokens or sensitive information.

          </div>

        </div>

      </motion.section>

      {/* Error Message */}

      {error && (
        <motion.div
          role="alert"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="flex items-center gap-3 rounded-xl
          border border-rose-500/20 bg-rose-500/10
          p-4 text-sm text-rose-400"
        >
          <XCircle size={21} />
          {error}
        </motion.div>
      )}

      {/* Loading Animation */}

      {loading && (
        <div
          role="status"
          className="rounded-2xl border border-slate-800
          bg-[#101b2b] p-10 text-center"
        >

          <div className="relative mx-auto mb-6
            flex h-28 w-28 items-center justify-center">

            <div className="absolute inset-0 animate-spin
              rounded-full border-4 border-slate-800
              border-t-emerald-400" />

            <ShieldCheck
              size={40}
              className="animate-pulse text-emerald-400"
            />

          </div>

          <h2 className="text-xl font-bold text-white">
            Analyzing URL
          </h2>

          <p className="mt-2 text-sm text-slate-400">
            Waiting for the machine learning engine...
          </p>

        </div>
      )}

      {/* Scan Result */}

      {result && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="grid gap-5 lg:grid-cols-2"
        >

          {/* Risk Score */}

          <section className="rounded-2xl border
            border-slate-800 bg-[#101b2b] p-7">

            <h2 className="font-bold text-white">
              Phishing Risk Score
            </h2>

            <div className="relative mx-auto my-8
              h-48 w-48">

              <svg
                viewBox="0 0 120 120"
                className="h-full w-full -rotate-90"
              >

                <circle
                  cx="60"
                  cy="60"
                  r="50"
                  fill="none"
                  stroke="#263548"
                  strokeWidth="10"
                />

                <motion.circle
                  cx="60"
                  cy="60"
                  r="50"
                  fill="none"
                  stroke={riskColor}
                  strokeWidth="10"
                  strokeLinecap="round"
                  strokeDasharray={314.159}
                  initial={{ strokeDashoffset: 314.159 }}
                  animate={{
                    strokeDashoffset:
                      314.159 * (1 - score / 100),
                  }}
                  transition={{ duration: 1.2 }}
                />

              </svg>

              <div className="absolute inset-0 flex
                flex-col items-center justify-center">

                <span
                  style={{ color: riskColor }}
                  className="text-5xl font-bold"
                >
                  {score.toFixed(1)}
                </span>

                <span className="text-sm text-slate-500">
                  Risk Score / 100
                </span>

              </div>

            </div>

            <div
              style={{ color: riskColor }}
              className="flex items-center justify-center
              gap-2 text-lg font-bold"
            >

              <RiskIcon size={25} />

              {result.classification}

            </div>

            <p className="mt-4 text-center text-xs
              leading-relaxed text-slate-500">

              This score is a model estimate, not a
              guarantee of website safety.

            </p>

          </section>

          {/* Analysis Summary */}

          <section className="rounded-2xl border
            border-slate-800 bg-[#101b2b] p-7">

            <h2 className="font-bold text-white">
              Analysis Summary
            </h2>

            <div className="mt-6 space-y-4">

              {[
                ["Domain", result.domain],
                ["Classification", result.classification],
                ["Risk Score", `${score.toFixed(1)}/100`],
                ["Model", result.model],
                [
                  "Features Analyzed",
                  Object.keys(result.features || {}).length,
                ],
              ].map(([label, value]) => (

                <div
                  key={label}
                  className="flex items-center
                  justify-between gap-4 rounded-xl
                  border border-slate-800
                  bg-[#080d16] p-4"
                >

                  <span className="text-sm text-slate-400">
                    {label}
                  </span>

                  <span className="break-all text-right
                    text-sm font-semibold text-white">
                    {value ?? "Unavailable"}
                  </span>

                </div>

              ))}

            </div>

          </section>

          {/* Feature Analysis */}

          <section className="rounded-2xl border
            border-slate-800 bg-[#101b2b] p-6
            lg:col-span-2">

            <div className="mb-5 flex items-center gap-3">

              <BrainCircuit
                size={23}
                className="text-emerald-400"
              />

              <h2 className="font-bold text-white">
                Machine Learning Feature Analysis
              </h2>

            </div>

            <div className="grid gap-3 sm:grid-cols-2
              xl:grid-cols-4">

              {Object.entries(result.features || {}).map(
                ([name, value]) => (

                  <div
                    key={name}
                    className="rounded-xl border
                    border-slate-800 bg-[#080d16] p-4"
                  >

                    <p className="text-xs capitalize
                      text-slate-500">

                      {name.replaceAll("_", " ")}

                    </p>

                    <p className="mt-2 text-xl
                      font-bold text-emerald-400">

                      {typeof value === "number"
                        ? Number(value.toFixed(3))
                        : String(value)}

                    </p>

                  </div>

                )
              )}

            </div>

          </section>

        </motion.div>
      )}

      {/* Scanner Capabilities */}

      {!result && !loading && (

        <div className="grid gap-4 md:grid-cols-3">

          {[
            {
              icon: BrainCircuit,
              title: "AI Detection",
              description:
                "Machine learning based URL classification.",
            },
            {
              icon: Activity,
              title: "Risk Assessment",
              description:
                "Risk scoring based on extracted URL features.",
            },
            {
              icon: ShieldCheck,
              title: "Passive Analysis",
              description:
                "Designed to inspect URL features without visiting the target.",
            },
          ].map(({ icon: Icon, title, description }) => (

            <div
              key={title}
              className="rounded-2xl border
              border-slate-800 bg-[#101b2b] p-6"
            >

              <div className="mb-4 inline-flex
                rounded-xl bg-emerald-500/10 p-3">

                <Icon
                  size={25}
                  className="text-emerald-400"
                />

              </div>

              <h3 className="font-semibold text-white">
                {title}
              </h3>

              <p className="mt-2 text-sm leading-relaxed
                text-slate-500">
                {description}
              </p>

            </div>

          ))}

        </div>

      )}

      {/* Security Notice */}

      <div className="flex items-start gap-3 rounded-xl
        border border-slate-800 bg-[#101b2b] p-4">

        <Info
          size={19}
          className="mt-0.5 shrink-0 text-sky-400"
        />

        <p className="text-xs leading-relaxed text-slate-400">

          PhishGuard AI is an educational cybersecurity
          analysis platform. Always verify suspicious
          websites independently before entering
          personal or financial information.

        </p>

      </div>

    </div>
  );
}