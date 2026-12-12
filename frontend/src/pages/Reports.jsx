import { useState, useEffect, useCallback, useRef } from "react";

import {
  FileText,
  FileDown,
  Download,
  ShieldAlert,
  ShieldCheck,
  AlertTriangle,
  ScanLine,
  CheckCircle,
  Info,
  RefreshCw,
} from "lucide-react";

import { getScanHistory } from "../services/api";

import {
  generatePDF,
  generateCSV,
} from "../services/reportService";

export default function Reports() {
  const [scans, setScans] = useState([]);

  const [title, setTitle] = useState(
    "PhishGuard AI - Security Assessment"
  );

  const [filter, setFilter] = useState("All");
  const [selectedScan, setSelectedScan] = useState("all");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const requestId = useRef(0);

  const filteredScans = scans.filter((scan) => {
    const matchesFilter =
      filter === "All" ||
      scan.classification === filter;

    const matchesScan =
      selectedScan === "all" ||
      String(scan.id) === selectedScan;

    return matchesFilter && matchesScan;
  });

  const phishing = scans.filter(
    (s) => s.classification === "Phishing"
  ).length;

  const suspicious = scans.filter(
    (s) => s.classification === "Suspicious"
  ).length;

  const safe = scans.filter(
    (s) => s.classification === "Likely Safe"
  ).length;

  const cards = [
    {
      title: "Available Scans",
      value: scans.length,
      icon: ScanLine,
      color: "#38bdf8",
    },
    {
      title: "Phishing Threats",
      value: phishing,
      icon: ShieldAlert,
      color: "#fb7185",
    },
    {
      title: "Suspicious URLs",
      value: suspicious,
      icon: AlertTriangle,
      color: "#fbbf24",
    },
    {
      title: "Likely Safe URLs",
      value: safe,
      icon: ShieldCheck,
      color: "#34d399",
    },
  ];

  const refreshScans = useCallback(async () => {
    const id = ++requestId.current;
    setLoading(true);
    setLoadError("");
    setMessage("");
    setError("");
    setSelectedScan("all");
    try {
      const data = await getScanHistory(500);
      if (id !== requestId.current) return;
      if (!Array.isArray(data)) throw new Error("Invalid history response");
      setScans(data);
    } catch (err) {
      if (id !== requestId.current) return;
      setScans([]);
      setLoadError(err.response?.status === 401
        ? "Session expired. Please sign in again."
        : "Unable to retrieve saved scans. Please refresh.");
    } finally {
      if (id === requestId.current) setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshScans();
    return () => { requestId.current += 1; };
  }, [refreshScans]);

  function handleExport(type) {
    setMessage("");
    setError("");

    if (loading || loadError) return;

    if (!filteredScans.length) {
      setError("No matching scans available.");
      return;
    }

    try {
      if (type === "pdf") {
        generatePDF(filteredScans, title.trim() || "PhishGuard AI - Security Assessment");
      } else {
        generateCSV(filteredScans);
      }

      setMessage(
        `${type.toUpperCase()} report generated. Download requested.`
      );
    } catch {
      setError(
        "Unable to generate report. Please try again."
      );
    }
  }

  return (
    <div className="space-y-7">

      {/* Heading */}

      <div className="flex flex-wrap items-center
        justify-between gap-4">

        <div>
          <div className="mb-2 flex items-center gap-2
            text-xs font-semibold tracking-widest
            text-emerald-400">

            <FileText size={17} />
            SECURITY REPORTING CENTER

          </div>

          <h1 className="text-3xl font-bold
            text-white md:text-4xl">
            Security Reports
          </h1>

          <p className="mt-2 text-sm text-slate-400">
            Generate and export phishing analysis reports.
          </p>
        </div>

        <button
          onClick={refreshScans}
          disabled={loading}
          className="flex items-center gap-2 rounded-xl
          border border-slate-700 bg-[#101b2b]
          px-4 py-3 text-sm text-slate-300"
        >
          <RefreshCw size={17} className={loading ? "animate-spin" : ""} />
          {loading ? "Loading..." : "Refresh Data"}
        </button>

      </div>

      <div role="status" className={`rounded-xl border p-4 text-sm ${loadError ? "border-rose-500/20 text-rose-400" : "border-emerald-500/20 text-emerald-400"}`}>
        {loading ? "Retrieving saved scans..." : loadError || "PostgreSQL Connected — latest 500 saved scans available for reporting."}
      </div>

      {/* Statistics */}

      <div className="grid gap-4
        sm:grid-cols-2 xl:grid-cols-4">

        {cards.map((card) => {
          const Icon = card.icon;

          return (
            <div
              key={card.title}
              className="rounded-2xl border
              border-slate-800 bg-[#101b2b] p-6"
            >

              <div className="flex items-center
                justify-between">

                <p className="text-sm text-slate-400">
                  {card.title}
                </p>

                <div
                  className="rounded-xl p-3"
                  style={{
                    backgroundColor: card.color + "15",
                  }}
                >
                  <Icon size={22} color={card.color} />
                </div>

              </div>

              <p
                className="mt-5 text-4xl font-bold"
                style={{ color: card.color }}
              >
                {loading || loadError ? "—" : card.value}
              </p>

            </div>
          );
        })}

      </div>

      {/* Report Generator */}

      <div className="grid gap-5 xl:grid-cols-2">

        <section className="rounded-2xl border
          border-slate-800 bg-[#101b2b] p-6">

          <h2 className="text-lg font-bold text-white">
            Generate Security Report
          </h2>

          <p className="mt-2 text-sm text-slate-400">
            Customize your report and export scan results.
          </p>

          <div className="mt-6 space-y-5">

            <div>
              <label className="mb-2 block
                text-sm text-slate-400">
                Report Title
              </label>

              <input
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                maxLength={120}
                className="w-full rounded-xl border
                border-slate-700 bg-[#080d16]
                px-4 py-3 text-sm text-white outline-none"
              />
            </div>

            <div>
              <label className="mb-2 block
                text-sm text-slate-400">
                Threat Classification
              </label>

              <select
                value={filter}
                onChange={(e) => {
                  setFilter(e.target.value);
                  setSelectedScan("all");
                }}
                className="w-full rounded-xl border
                border-slate-700 bg-[#080d16]
                px-4 py-3 text-sm text-white"
              >
                <option value="All">All Scan Results</option>
                <option value="Phishing">Phishing Only</option>
                <option value="Suspicious">Suspicious Only</option>
                <option value="Likely Safe">Likely Safe Only</option>
              </select>
            </div>

            <div>
              <label className="mb-2 block
                text-sm text-slate-400">
                Select Scan
              </label>

              <select
                value={selectedScan}
                onChange={(e) =>
                  setSelectedScan(e.target.value)
                }
                className="w-full rounded-xl border
                border-slate-700 bg-[#080d16]
                px-4 py-3 text-sm text-white"
              >
                <option value="all">All Matching Scans</option>

                {scans.map((scan) => (
                  (filter === "All" ||
                    scan.classification === filter) && (
                    <option
                      key={scan.id}
                      value={String(scan.id)}
                    >
                      {scan.domain || "Unknown Domain"} -
                      {" "}{scan.classification}
                    </option>
                  )
                ))}
              </select>
            </div>

            <div className="rounded-xl
              bg-[#080d16] p-4 text-sm text-slate-400">

              Selected scan records:
              <span className="ml-2 font-bold
                text-emerald-400">
                {filteredScans.length}
              </span>

            </div>

            <div className="grid gap-3 sm:grid-cols-2">

              <button
                onClick={() => handleExport("pdf")}
                disabled={loading || Boolean(loadError) || !filteredScans.length}
                className="flex items-center justify-center
                gap-2 rounded-xl bg-emerald-400
                px-4 py-4 text-sm font-bold text-slate-950
                hover:bg-emerald-300 disabled:opacity-40"
              >
                <FileDown size={19} />
                Download PDF
              </button>

              <button
                onClick={() => handleExport("csv")}
                disabled={loading || Boolean(loadError) || !filteredScans.length}
                className="flex items-center justify-center
                gap-2 rounded-xl border border-emerald-500/30
                bg-emerald-500/10 px-4 py-4
                text-sm font-semibold text-emerald-400
                disabled:opacity-40"
              >
                <Download size={19} />
                Export CSV
              </button>

            </div>

            {message && (
              <p role="status"
                className="rounded-xl bg-emerald-500/10
                p-4 text-sm text-emerald-400">
                {message}
              </p>
            )}

            {error && (
              <p role="alert"
                className="rounded-xl bg-rose-500/10
                p-4 text-sm text-rose-400">
                {error}
              </p>
            )}

          </div>

        </section>

        {/* Report Contents */}

        <section className="rounded-2xl border
          border-slate-800 bg-[#101b2b] p-6">

          <h2 className="text-lg font-bold text-white">
            PDF Report Contents
          </h2>

          <p className="mt-2 text-sm text-slate-400">
            Every PDF includes the following sections.
          </p>

          <div className="mt-6 space-y-3">

            {[
              "Professional PhishGuard AI branding",
              "Executive security summary",
              "Threat classification statistics",
              "Domain-wise risk scores",
              "Detailed scan results",
              "Security recommendations",
              "Report generation timestamp",
              "Automatic page numbering",
            ].map((item) => (

              <div
                key={item}
                className="flex items-center gap-3
                rounded-xl bg-[#080d16] p-4"
              >

                <CheckCircle
                  size={19}
                  className="shrink-0 text-emerald-400"
                />

                <span className="text-sm text-slate-300">
                  {item}
                </span>

              </div>

            ))}

          </div>

        </section>

      </div>

      {/* Report Preview */}

      <section className="overflow-hidden rounded-2xl
        border border-slate-800 bg-[#101b2b]">

        <div className="p-6">

          <h2 className="font-bold text-white">
            Report Data Preview
          </h2>

          <p className="mt-2 text-xs text-slate-500">
            Showing {filteredScans.length} selected records
          </p>

        </div>

        <div className="max-h-[450px] overflow-auto">

          <table className="w-full text-left text-sm">

            <thead className="sticky top-0
              bg-[#0d1522] text-xs text-slate-400">

              <tr>
                <th className="p-5">Domain</th>
                <th className="p-5">Risk Score</th>
                <th className="p-5">Classification</th>
                <th className="p-5">Risk Level</th>
              </tr>

            </thead>

            <tbody>

              {filteredScans.map((scan) => (

                <tr
                  key={scan.id}
                  className="border-t border-slate-800"
                >

                  <td className="break-all p-5 text-white">
                    {scan.domain || "Unavailable"}
                  </td>

                  <td className="p-5 text-slate-300">
                    {scan.risk_score ?? "N/A"}
                  </td>

                  <td className="p-5 text-slate-300">
                    {scan.classification || "Unknown"}
                  </td>

                  <td className="p-5 text-slate-400">
                    {scan.risk_level || "Unknown"}
                  </td>

                </tr>

              ))}

              {!filteredScans.length && (

                <tr>
                  <td
                    colSpan={4}
                    className="p-12 text-center
                    text-slate-500"
                  >
                    {loading ? "Loading saved scans..." : loadError || "No matching scans. Analyze a URL first or change your report filters."}
                  </td>
                </tr>

              )}

            </tbody>

          </table>

        </div>

      </section>

      {/* Privacy Notice */}

      <div className="flex items-start gap-3
        rounded-xl border border-slate-800
        bg-[#101b2b] p-5">

        <Info
          size={21}
          className="shrink-0 text-sky-400"
        />

        <p className="text-xs leading-relaxed
          text-slate-400">

          Reports are generated locally in your browser.
          They contain up to 500 recent saved scans retrieved from your PostgreSQL account and machine
          learning predictions. Results should not be
          considered a guarantee of website safety.

        </p>

      </div>

    </div>
  );
}