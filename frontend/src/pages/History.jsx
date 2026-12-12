import { useState, useEffect, useCallback, useRef } from "react";
import { format } from "date-fns";

import {
  History as HistoryIcon,
  Search,
  Download,
  Trash2,
  ShieldCheck,
  ShieldAlert,
  AlertTriangle,
  Clock,
  RefreshCw,
  Database,
  Loader2,
  CheckCircle2,
  AlertCircle,
} from "lucide-react";

import {
  getScanHistory,
  deleteScanHistory,
} from "../services/api";

export default function History() {
  const [scans, setScans] = useState([]);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("All");
  const [loading, setLoading] = useState(true);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const mounted = useRef(false);
  const requestId = useRef(0);

  // Load PostgreSQL History

  const loadHistory = useCallback(async () => {
    const currentRequest = ++requestId.current;

    setLoading(true);
    setError("");

    try {
      const data = await getScanHistory(500);

      if (
        mounted.current &&
        currentRequest === requestId.current
      ) {
        setScans(Array.isArray(data) ? data : []);
      }
    } catch (err) {
      if (
        mounted.current &&
        currentRequest === requestId.current
      ) {
        setScans([]);

        const detail = err.response?.data?.detail;

        setError(
          err.response?.status === 401
            ? "Session expired. Please sign in again."
            : typeof detail === "string"
            ? detail
            : "Unable to retrieve scan history."
        );
      }
    } finally {
      if (
        mounted.current &&
        currentRequest === requestId.current
      ) {
        setLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    mounted.current = true;

    loadHistory();

    return () => {
      mounted.current = false;
      requestId.current += 1;
    };
  }, [loadHistory]);

  // Search and Filters

  const filteredScans = scans.filter((scan) => {
    const matchesSearch = (scan.domain || "")
      .toLowerCase()
      .includes(search.trim().toLowerCase());

    const matchesFilter =
      filter === "All" ||
      scan.classification === filter;

    return matchesSearch && matchesFilter;
  });

  // Delete PostgreSQL History

  async function handleClear() {
    if (loading || deleting) return;

    const confirmed = window.confirm(
      "Permanently delete ALL your saved scan history? " +
      "This includes records outside the current filter. " +
      "This action cannot be undone."
    );

    if (!confirmed) return;

    setDeleting(true);
    setError("");
    setSuccess("");

    requestId.current += 1;

    try {
      const result = await deleteScanHistory();

      if (!mounted.current) return;

      setScans([]);

      setSuccess(
        `${result.deleted ?? 0} scan records deleted successfully.`
      );
    } catch (err) {
      if (!mounted.current) return;

      const detail = err.response?.data?.detail;

      setError(
        err.response?.status === 401
          ? "Session expired. Please sign in again."
          : typeof detail === "string"
          ? detail
          : "Unable to clear scan history."
      );
    } finally {
      if (mounted.current) {
        setDeleting(false);
      }
    }
  }

  // CSV Injection Protection

  function escapeCSV(value) {
    let text = String(value ?? "");

    if (
      /^\s*[=+\-@]/.test(text) ||
      /^[\t\r\n]/.test(text)
    ) {
      text = "'" + text;
    }

    return `"${text.replaceAll('"', '""')}"`;
  }

  // Export CSV

  function downloadCSV() {
    const rows = [
      [
        "Domain",
        "Risk Score",
        "Classification",
        "Risk Level",
        "Model",
        "Timestamp",
      ],

      ...filteredScans.map((scan) => [
        scan.domain,
        scan.risk_score,
        scan.classification,
        scan.risk_level,
        scan.model,
        scan.timestamp,
      ]),
    ];

    const csv = rows
      .map((row) => row.map(escapeCSV).join(","))
      .join("\r\n");

    const blob = new Blob(["\uFEFF", csv], {
      type: "text/csv;charset=utf-8;",
    });

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;

    link.download =
      `phishguard-history-${format(
        new Date(),
        "yyyy-MM-dd"
      )}.csv`;

    document.body.appendChild(link);

    link.click();
    link.remove();

    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  // Classification Colors

  function getStatusStyle(classification) {
    if (classification === "Phishing") {
      return "bg-rose-500/10 text-rose-400";
    }

    if (classification === "Suspicious") {
      return "bg-amber-500/10 text-amber-400";
    }

    if (classification === "Likely Safe") {
      return "bg-emerald-500/10 text-emerald-400";
    }

    return "bg-slate-800 text-slate-400";
  }

  function getStatusIcon(classification) {
    if (classification === "Phishing") {
      return <ShieldAlert size={16} />;
    }

    if (classification === "Likely Safe") {
      return <ShieldCheck size={16} />;
    }

    return <AlertTriangle size={16} />;
  }

  function formatDate(timestamp) {
    if (!timestamp) return "Unavailable";

    const date = new Date(timestamp);

    return Number.isNaN(date.getTime())
      ? "Unavailable"
      : format(date, "dd MMM yyyy, hh:mm a");
  }

  return (
    <div className="space-y-7">

      {/* Page Heading */}

      <div className="flex flex-wrap items-center
        justify-between gap-4">

        <div>

          <div className="mb-2 flex items-center gap-2
            text-xs font-semibold tracking-widest
            text-emerald-400">

            <HistoryIcon size={17} />

            SECURITY ACTIVITY LOG

          </div>

          <h1 className="text-3xl font-bold text-white
            md:text-4xl">

            Scan History

          </h1>

          <p className="mt-2 text-sm text-slate-400">

            Review, filter and export your saved URL scans.

          </p>

        </div>

        {/* Database Status */}

        <div
          className={`flex items-center gap-2 rounded-xl
          border px-4 py-3 text-xs ${
            error
              ? "border-amber-500/20 bg-amber-500/10 text-amber-400"
              : loading
              ? "border-slate-700 bg-slate-800 text-slate-400"
              : "border-emerald-500/20 bg-emerald-500/10 text-emerald-400"
          }`}
        >

          <Database size={17} />

          {error
            ? "Database Request Failed"
            : loading
            ? "Retrieving History"
            : "PostgreSQL Connected"}

        </div>

      </div>

      {/* Error Message */}

      {error && (
        <div
          role="alert"
          className="flex items-center gap-3 rounded-xl
          border border-rose-500/20 bg-rose-500/10
          p-4 text-sm text-rose-400"
        >

          <AlertCircle size={20} />

          {error}

        </div>
      )}

      {/* Success Message */}

      {success && (
        <div
          role="status"
          className="flex items-center gap-3 rounded-xl
          border border-emerald-500/20
          bg-emerald-500/10 p-4 text-sm text-emerald-400"
        >

          <CheckCircle2 size={20} />

          {success}

        </div>
      )}

      {/* Search and Filters */}

      <section className="rounded-2xl border
        border-slate-800 bg-[#101b2b] p-5">

        <div className="flex flex-wrap items-center gap-3">

          <div className="flex min-w-[200px] flex-1
            items-center gap-3 rounded-xl border
            border-slate-700 bg-[#080d16] px-4">

            <Search
              size={19}
              className="text-slate-500"
            />

            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search domains..."
              aria-label="Search domains"
              className="w-full bg-transparent py-3
              text-sm text-white outline-none"
            />

          </div>

          {/* Classification Filter */}

          <select
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
            aria-label="Filter classification"
            className="rounded-xl border border-slate-700
            bg-[#080d16] px-4 py-3 text-sm text-slate-300"
          >

            <option>All</option>
            <option>Likely Safe</option>
            <option>Suspicious</option>
            <option>Phishing</option>

          </select>

          {/* Refresh Button */}

          <button
            onClick={() => {
              setSuccess("");
              loadHistory();
            }}
            disabled={loading || deleting}
            className="flex items-center gap-2 rounded-xl
            border border-slate-700 bg-[#080d16]
            px-4 py-3 text-sm text-slate-300
            hover:text-emerald-400 disabled:opacity-40"
          >

            <RefreshCw
              size={18}
              className={loading ? "animate-spin" : ""}
            />

            Refresh

          </button>

          {/* Export CSV */}

          <button
            onClick={downloadCSV}
            disabled={
              loading ||
              deleting ||
              Boolean(error) ||
              !filteredScans.length
            }
            className="flex items-center gap-2 rounded-xl
            bg-emerald-400 px-4 py-3 text-sm font-bold
            text-slate-950 hover:bg-emerald-300
            disabled:opacity-40"
          >

            <Download size={18} />

            Export CSV

          </button>

          {/* Clear History */}

          <button
            onClick={handleClear}
            disabled={
              loading ||
              deleting ||
              Boolean(error) ||
              !scans.length
            }
            className="flex items-center gap-2 rounded-xl
            border border-rose-500/20 bg-rose-500/10
            px-4 py-3 text-sm text-rose-400
            disabled:opacity-40"
          >

            {deleting ? (
              <Loader2
                size={18}
                className="animate-spin"
              />
            ) : (
              <Trash2 size={18} />
            )}

            {deleting ? "Deleting..." : "Clear History"}

          </button>

        </div>

        <p className="mt-4 text-xs text-slate-500">

          {loading
            ? "Loading saved scan records..."
            : `Showing ${filteredScans.length} of ${scans.length} retrieved scans`}

        </p>

      </section>

      {/* Scan History Table */}

      <section className="overflow-hidden rounded-2xl
        border border-slate-800 bg-[#101b2b]">

        <div className="overflow-x-auto">

          <table className="w-full text-left text-sm">

            <thead className="border-b border-slate-800
              bg-[#0d1522] text-xs text-slate-400">

              <tr>

                <th className="p-5">Domain</th>
                <th className="p-5">Risk Score</th>
                <th className="p-5">Classification</th>
                <th className="p-5">Risk Level</th>
                <th className="p-5">Scan Date</th>

              </tr>

            </thead>

            <tbody>

              {/* Loading State */}

              {loading && (
                <tr>

                  <td colSpan={5}>

                    <div className="flex flex-col
                      items-center justify-center
                      gap-4 py-20">

                      <Loader2
                        size={36}
                        className="animate-spin text-emerald-400"
                      />

                      <p className="text-sm text-slate-400">

                        Retrieving your scan history...

                      </p>

                    </div>

                  </td>

                </tr>
              )}

              {/* Database Records */}

              {!loading && filteredScans.map((scan) => (

                <tr
                  key={scan.id}
                  className="border-b border-slate-800
                  transition hover:bg-slate-800/40"
                >

                  <td className="break-all p-5
                    font-medium text-white">

                    {scan.domain}

                  </td>

                  {/* Risk Score */}

                  <td className="p-5">

                    <div className="min-w-[100px]">

                      <p className="mb-2 text-xs text-white">

                        {scan.risk_score}/100

                      </p>

                      <div className="h-1.5 rounded-full
                        bg-slate-800">

                        <div
                          className={`h-full rounded-full ${
                            scan.risk_score >= 70
                              ? "bg-rose-400"
                              : scan.risk_score >= 35
                              ? "bg-amber-400"
                              : "bg-emerald-400"
                          }`}
                          style={{
                            width: `${Math.max(
                              0,
                              Math.min(
                                100,
                                Number(scan.risk_score) || 0
                              )
                            )}%`,
                          }}
                        />

                      </div>

                    </div>

                  </td>

                  {/* Classification */}

                  <td className="p-5">

                    <span
                      className={`inline-flex items-center
                      gap-2 whitespace-nowrap rounded-full
                      px-3 py-1.5 text-xs
                      ${getStatusStyle(scan.classification)}`}
                    >

                      {getStatusIcon(scan.classification)}

                      {scan.classification}

                    </span>

                  </td>

                  {/* Risk Level */}

                  <td className="p-5 text-slate-400">

                    {scan.risk_level}

                  </td>

                  {/* Scan Date */}

                  <td className="whitespace-nowrap
                    p-5 text-xs text-slate-400">

                    {formatDate(scan.timestamp)}

                  </td>

                </tr>

              ))}

              {/* Empty State */}

              {!loading && !filteredScans.length && (

                <tr>

                  <td colSpan={5}>

                    <div className="flex flex-col
                      items-center justify-center
                      gap-4 py-20">

                      <Clock
                        size={42}
                        className="text-slate-600"
                      />

                      <h3 className="font-semibold
                        text-slate-400">

                        {error
                          ? "History unavailable"
                          : "No scans found"}

                      </h3>

                      <p className="text-xs text-slate-500">

                        {error
                          ? "Try refreshing or sign in again."
                          : "Analyze a URL or change your filters."}

                      </p>

                    </div>

                  </td>

                </tr>

              )}

            </tbody>

          </table>

        </div>

      </section>

      {/* Privacy Information */}

      <div className="flex items-start gap-3 rounded-xl
        border border-emerald-500/10
        bg-emerald-500/5 p-4">

        <ShieldCheck
          size={20}
          className="mt-0.5 shrink-0 text-emerald-400"
        />

        <div>

          <p className="text-sm font-medium text-emerald-400">

            Private Scan History

          </p>

          <p className="mt-1 text-xs leading-relaxed
            text-slate-400">

            Your saved scan records are stored in PostgreSQL
            and linked to your authenticated account.
            Only domain names and analysis results are retained,
            not complete URLs. This page retrieves up to
            500 recent scans. Model predictions do not
            guarantee website safety.

          </p>

        </div>

      </div>

    </div>
  );
}