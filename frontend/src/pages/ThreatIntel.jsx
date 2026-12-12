import { useState } from "react";

import {
  Globe,
  Search,
  ShieldCheck,
  ShieldAlert,
  AlertTriangle,
  EyeOff,
  LoaderCircle,
  ExternalLink,
  Info,
  Database,
  Zap,
  Layers,
  Clock,
} from "lucide-react";

import {
  PieChart,
  Pie,
  Cell,
  Tooltip,
  ResponsiveContainer,
} from "recharts";

import {
  getThreatIntelligence,
} from "../services/api";

export default function ThreatIntel() {
  const [domain, setDomain] = useState("");
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("all");

  async function handleAnalyze(e) {
    e.preventDefault();

    if (!domain.trim() || loading) return;

    setLoading(true);
    setError("");
    setResult(null);
    setSearch("");
    setFilter("all");

    try {
      const data = await getThreatIntelligence(
        domain.trim()
      );

      setResult(data);
    } catch (err) {
      const detail = err.response?.data?.detail || err.response?.data?.error;

      if (err.response?.status === 429) {
        setError(typeof detail === "string" ? detail : "Request limit reached. Please try again later.");
        return;
      }

      setError(
        typeof detail === "string"
          ? detail
          : "Unable to retrieve threat intelligence."
      );
    } finally {
      setLoading(false);
    }
  }

  const cacheStatus = result?.cache_status;
  const cacheInfo = {
    HIT: { label: "CACHED RESULT", icon: Database, color: "text-emerald-400", description: "Served from cache. No new VirusTotal API call." },
    MISS: { label: "FRESH API RESULT", icon: Zap, color: "text-sky-400", description: "Retrieved from VirusTotal. Its underlying analysis may be older." },
    SHARED: { label: "SHARED REQUEST", icon: Layers, color: "text-violet-400", description: "Reused an existing in-progress VirusTotal request." },
  }[cacheStatus];
  const CacheIcon = cacheInfo?.icon;
  const fetchedDate = result?.fetched_at ? new Date(result.fetched_at) : null;
  const fetchedLabel = fetchedDate && !Number.isNaN(fetchedDate.getTime())
    ? fetchedDate.toLocaleString() : "Unavailable";
  const ttl = result?.cache_ttl_seconds;
  const stats = result?.statistics || {};

  const cards = [
    {
      title: "Malicious",
      value: stats.malicious || 0,
      icon: ShieldAlert,
      color: "#fb7185",
    },
    {
      title: "Suspicious",
      value: stats.suspicious || 0,
      icon: AlertTriangle,
      color: "#fbbf24",
    },
    {
      title: "Harmless",
      value: stats.harmless || 0,
      icon: ShieldCheck,
      color: "#34d399",
    },
    {
      title: "Undetected",
      value: stats.undetected || 0,
      icon: EyeOff,
      color: "#94a3b8",
    },
  ];

  const otherCount = Math.max(
    0,
    (stats.total || 0) -
      cards.reduce((sum, card) => sum + card.value, 0)
  );

  const chartData = [
    ...cards.map((card) => ({
      name: card.title,
      value: card.value,
      color: card.color,
    })),
    {
      name: "Other",
      value: otherCount,
      color: "#6366f1",
    },
  ].filter((item) => item.value > 0);

  const vendors = (result?.vendors || []).filter(
    (vendor) =>
      (vendor.engine || "")
        .toLowerCase()
        .includes(search.toLowerCase()) &&
      (
        filter === "all" ||
        vendor.category === filter
      )
  );

  function formatDate(timestamp) {
    if (!timestamp) return "Unavailable";

    const date = new Date(timestamp * 1000);

    return Number.isNaN(date.getTime())
      ? "Unavailable"
      : date.toLocaleDateString();
  }

  function statusColor(category) {
    switch (category) {
      case "malicious":
        return "text-rose-400 bg-rose-500/10";

      case "suspicious":
        return "text-amber-400 bg-amber-500/10";

      case "harmless":
        return "text-emerald-400 bg-emerald-500/10";

      default:
        return "text-slate-400 bg-slate-800";
    }
  }

  return (
    <div className="space-y-7">

      {/* Page Heading */}

      <div>
        <div className="mb-2 flex items-center gap-2
          text-xs font-semibold tracking-widest
          text-emerald-400">

          <Globe size={17} />
          EXTERNAL THREAT INTELLIGENCE

        </div>

        <h1 className="text-3xl font-bold
          text-white md:text-4xl">

          Threat Intelligence

        </h1>

        <p className="mt-2 text-sm text-slate-400">

          Investigate domain reputation using
          VirusTotal security intelligence.

        </p>
      </div>

      {/* Domain Search */}

      <section className="rounded-2xl border
        border-emerald-500/20 bg-[#101b2b] p-6">

        <h2 className="mb-2 text-lg font-bold text-white">
          Domain Reputation Lookup
        </h2>

        <p className="mb-5 text-sm text-slate-400">
          Enter a public domain to retrieve its
          available security analysis, which may be cached.
        </p>

        <form
          onSubmit={handleAnalyze}
          className="flex flex-wrap gap-3"
        >

          <div className="flex min-w-[220px] flex-1
            items-center gap-3 rounded-xl border
            border-slate-700 bg-[#080d16] px-4">

            <Globe
              size={20}
              className="text-slate-500"
            />

            <input
              value={domain}
              onChange={(e) => setDomain(e.target.value)}
              placeholder="example.com"
              aria-label="Domain to analyze"
              required
              maxLength={253}
              className="w-full bg-transparent
              py-4 text-sm text-white outline-none"
            />

          </div>

          <button
            type="submit"
            disabled={loading || !domain.trim()}
            className="flex items-center gap-2
            rounded-xl bg-emerald-400 px-6 py-4
            text-sm font-bold text-slate-950
            hover:bg-emerald-300 disabled:opacity-50"
          >

            {loading ? (
              <LoaderCircle
                size={19}
                className="animate-spin"
              />
            ) : (
              <Search size={19} />
            )}

            {loading ? "Analyzing..." : "Analyze Domain"}

          </button>

        </form>

        <p className="mt-4 text-xs text-slate-500">

          Public domains only. The domain is shared
          with VirusTotal. Do not submit confidential
          or internal domains.

        </p>

      </section>

      {/* Error Message */}

      {error && (

        <div role="alert"
          className="rounded-xl border
          border-rose-500/20 bg-rose-500/10
          p-5 text-sm text-rose-400">

          {error}

        </div>

      )}

      {/* Loading State */}

      {loading && (

        <div className="flex min-h-[250px]
          flex-col items-center justify-center gap-4">

          <LoaderCircle
            size={45}
            className="animate-spin text-emerald-400"
          />

          <p className="text-sm text-slate-400">

            Retrieving security intelligence...

          </p>

        </div>

      )}

      {/* Initial Empty State */}

      {!result && !loading && !error && (

        <div className="flex min-h-[280px]
          flex-col items-center justify-center
          rounded-2xl border border-slate-800
          bg-[#101b2b] p-8 text-center">

          <Globe
            size={50}
            className="mb-5 text-emerald-400"
          />

          <h2 className="text-lg font-semibold text-white">
            Ready to investigate
          </h2>

          <p className="mt-3 max-w-md text-sm
            text-slate-400">

            Enter a domain above to view security
            vendor detections and reputation data.

          </p>

        </div>

      )}

      {/* Analysis Results */}

      {result && (

        <>

          <section className="flex flex-wrap
            items-center justify-between gap-4
            rounded-2xl border border-slate-800
            bg-[#101b2b] p-6">

            <div>
              <p className="text-xs text-slate-500">
                ANALYZED DOMAIN
              </p>

              <h2 className="mt-2 break-all text-2xl
                font-bold text-white">

                {result.domain}

              </h2>

              <p className="mt-2 text-sm text-slate-300">
                {result.verdict}
              </p>
            </div>

            <a
              href={`https://www.virustotal.com/gui/domain/${
                encodeURIComponent(result.domain)
              }`}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-2
              rounded-xl border border-emerald-500/20
              bg-emerald-500/10 px-4 py-3
              text-sm text-emerald-400"
            >

              VirusTotal Report
              <ExternalLink size={16} />

            </a>

          </section>

          {/* Cache Status */}
          {cacheInfo && (
            <section className="rounded-2xl border border-slate-800 bg-[#101b2b] p-5">
              <div className={`flex items-center gap-2 text-sm font-semibold ${cacheInfo.color}`}>
                <CacheIcon size={20} />
                {cacheInfo.label}
              </div>
              <p className="mt-2 text-sm text-slate-400">{cacheInfo.description}</p>
              <div className="mt-4 flex flex-wrap gap-x-6 gap-y-2 text-xs text-slate-400">
                <span className="flex items-center gap-2">
                  <Clock size={15} /> Last fetched: {fetchedLabel}
                </span>
                {Number.isFinite(ttl) && ttl > 0 && (
                  <span>Configured cache lifetime: {ttl / 60} minutes</span>
                )}
              </div>
            </section>
          )}

          {/* Statistics Cards */}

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
                    {card.value}
                  </p>

                  <p className="mt-3 text-xs text-slate-500">
                    Security engine results
                  </p>

                </div>
              );
            })}

          </div>

          {/* Chart and Domain Information */}

          <div className="grid gap-5 xl:grid-cols-2">

            <section className="rounded-2xl border
              border-slate-800 bg-[#101b2b] p-6">

              <h2 className="font-semibold text-white">
                Security Engine Distribution
              </h2>

              {chartData.length > 0 ? (

                <div className="relative h-[290px]">

                  <ResponsiveContainer
                    width="100%"
                    height="100%"
                  >

                    <PieChart>

                      <Pie
                        data={chartData}
                        dataKey="value"
                        nameKey="name"
                        innerRadius={75}
                        outerRadius={105}
                        paddingAngle={3}
                        stroke="none"
                      >

                        {chartData.map((item) => (

                          <Cell
                            key={item.name}
                            fill={item.color}
                          />

                        ))}

                      </Pie>

                      <Tooltip
                        contentStyle={{
                          backgroundColor: "#080d16",
                          border: "1px solid #334155",
                          borderRadius: "10px",
                        }}
                        itemStyle={{ color: "#ffffff" }}
                      />

                    </PieChart>

                  </ResponsiveContainer>

                  <div className="pointer-events-none
                    absolute inset-0 flex flex-col
                    items-center justify-center">

                    <span className="text-3xl
                      font-bold text-white">
                      {stats.total || 0}
                    </span>

                    <span className="text-xs text-slate-400">
                      Security Engines
                    </span>

                  </div>

                </div>

              ) : (

                <p className="py-20 text-center
                  text-sm text-slate-500">

                  No engine statistics available.

                </p>

              )}

              <div className="flex flex-wrap
                justify-center gap-4">

                {chartData.map((item) => (

                  <div
                    key={item.name}
                    className="flex items-center
                    gap-2 text-xs text-slate-400"
                  >

                    <span
                      className="h-2.5 w-2.5 rounded-full"
                      style={{ background: item.color }}
                    />

                    {item.name}: {item.value}

                  </div>

                ))}

              </div>

            </section>

            {/* Domain Information */}

            <section className="rounded-2xl border
              border-slate-800 bg-[#101b2b] p-6">

              <h2 className="mb-5 font-semibold text-white">
                Domain Information
              </h2>

              <div className="space-y-4">

                {[
                  [
                    "Community Reputation",
                    result.reputation ?? "Unavailable",
                  ],
                  [
                    "Registrar",
                    result.registrar || "Unavailable",
                  ],
                  [
                    "Creation Date",
                    formatDate(result.creation_date),
                  ],
                  [
                    "Last Analysis",
                    formatDate(result.last_analysis_date),
                  ],
                  [
                    "Intelligence Source",
                    result.source || "VirusTotal",
                  ],
                ].map(([label, value]) => (

                  <div
                    key={label}
                    className="flex flex-wrap
                    justify-between gap-2 rounded-xl
                    bg-[#080d16] p-4"
                  >

                    <span className="text-xs text-slate-400">
                      {label}
                    </span>

                    <span className="break-all text-sm
                      font-medium text-white">
                      {value}
                    </span>

                  </div>

                ))}

              </div>

            </section>

          </div>

          {/* Vendor Results */}

          <section className="overflow-hidden rounded-2xl
            border border-slate-800 bg-[#101b2b]">

            <div className="p-6">

              <h2 className="font-semibold text-white">
                Security Vendor Analysis
              </h2>

              <p className="mt-2 text-xs text-slate-500">

                Showing {vendors.length} of {
                  result.vendors?.length || 0
                } security vendors

              </p>

              <div className="mt-5 flex flex-wrap gap-3">

                <input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search security vendors..."
                  aria-label="Search security vendors"
                  className="min-w-[200px] flex-1 rounded-xl
                  border border-slate-700 bg-[#080d16]
                  px-4 py-3 text-sm text-white outline-none"
                />

                <select
                  value={filter}
                  onChange={(e) => setFilter(e.target.value)}
                  aria-label="Filter vendor results"
                  className="rounded-xl border
                  border-slate-700 bg-[#080d16]
                  px-4 py-3 text-sm text-slate-300"
                >

                  <option value="all">All Results</option>
                  <option value="harmless">Harmless</option>
                  <option value="malicious">Malicious</option>
                  <option value="suspicious">Suspicious</option>
                  <option value="undetected">Undetected</option>

                </select>

              </div>

            </div>

            <div className="max-h-[500px] overflow-auto">

              <table className="w-full text-left text-sm">

                <thead className="sticky top-0
                  bg-[#0d1522] text-xs text-slate-400">

                  <tr>
                    <th className="p-5">Security Vendor</th>
                    <th className="p-5">Category</th>
                    <th className="p-5">Result</th>
                  </tr>

                </thead>

                <tbody>

                  {vendors.map((vendor, index) => (

                    <tr
                      key={`${vendor.engine}-${index}`}
                      className="border-t border-slate-800
                      hover:bg-slate-800/30"
                    >

                      <td className="p-5 font-medium text-white">
                        {vendor.engine}
                      </td>

                      <td className="p-5">

                        <span className={`rounded-full
                          px-3 py-1.5 text-xs capitalize
                          ${statusColor(vendor.category)}`}>

                          {vendor.category || "Unknown"}

                        </span>

                      </td>

                      <td className="p-5 text-slate-400">
                        {vendor.result || "Unavailable"}
                      </td>

                    </tr>

                  ))}

                  {!vendors.length && (

                    <tr>
                      <td
                        colSpan={3}
                        className="p-12 text-center
                        text-slate-500"
                      >
                        No matching vendor results.
                      </td>
                    </tr>

                  )}

                </tbody>

              </table>

            </div>

          </section>

          {/* Disclaimer */}

          <div className="flex items-start gap-3
            rounded-xl border border-slate-800
            bg-[#101b2b] p-5">

            <Info
              size={21}
              className="shrink-0 text-sky-400"
            />

            <p className="text-xs leading-relaxed
              text-slate-400">

              Threat intelligence results are provided
              by VirusTotal and may not reflect the
              current state of a website. Zero malicious
              detections do not guarantee safety.
              Community reputation is not a percentage.
              This lookup does not visit the target website.

            </p>

          </div>

        </>

      )}

    </div>
  );
}