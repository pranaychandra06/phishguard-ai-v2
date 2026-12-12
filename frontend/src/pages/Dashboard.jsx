import { useState, useEffect, useCallback, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { format, subDays } from "date-fns";

import {
  ShieldCheck,
  ShieldAlert,
  ScanLine,
  AlertTriangle,
  ArrowRight,
  Activity,
  Globe,
  BrainCircuit,
  Database,
  Clock,
  Search,
  LockKeyhole,
  RefreshCw,
} from "lucide-react";

import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  PieChart,
  Pie,
  Cell,
} from "recharts";

import StatCard from "../components/StatCard";

import { checkHealth, getScanHistory, getHistoryStatistics } from "../services/api";

const COLORS = {
  safe: "#34d399",
  phishing: "#fb7185",
  suspicious: "#fbbf24",
};

const tooltipStyle = {
  backgroundColor: "#0d1522",
  border: "1px solid #263548",
  borderRadius: "12px",
  color: "#ffffff",
};

export default function Dashboard() {
  const navigate = useNavigate();

  const [url, setUrl] = useState("");
  const [scans, setScans] = useState([]);
  const [stats, setStats] = useState({ total: 0, phishing: 0, safe: 0, suspicious: 0 });
  const [health, setHealth] = useState(null);
  const [apiStatus, setApiStatus] = useState("Checking");
  const [refreshing, setRefreshing] = useState(false);

  const [historyStatus, setHistoryStatus] = useState("Checking");
  const [error, setError] = useState("");
  const inFlight = useRef(false);
  const mounted = useRef(false);

  const refreshDashboard = useCallback(async () => {
    if (inFlight.current) return;
    inFlight.current = true;
    setRefreshing(true);
    try {
      const [healthResult, historyResult, statsResult] = await Promise.allSettled([
        checkHealth(), getScanHistory(500), getHistoryStatistics()
      ]);
      if (!mounted.current) return;
      if (healthResult.status === "fulfilled") {
        setHealth(healthResult.value);
        setApiStatus(healthResult.value.status === "healthy" ? "Online" : "Unavailable");
      } else {
        setHealth(null);
        setApiStatus("Offline");
      }
      if (historyResult.status === "fulfilled" && statsResult.status === "fulfilled") {
        setScans(historyResult.value);
        setStats(statsResult.value);
        setHistoryStatus("Connected");
        setError("");
      } else {
        setHistoryStatus("Unavailable");
        const failure = [historyResult, statsResult].find(r => r.status === "rejected");
        setError(failure?.reason?.response?.status === 401
          ? "Session expired. Please log out and sign in again."
          : "Unable to refresh saved scans. Displayed data may be stale.");
      }
    } finally {
      inFlight.current = false;
      if (mounted.current) setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    mounted.current = true;
    refreshDashboard();
    const timer = setInterval(refreshDashboard, 30000);
    return () => {
      mounted.current = false;
      clearInterval(timer);
    };
  }, [refreshDashboard]);

  function handleScan(event) {
    event.preventDefault();

    if (!url.trim()) return;

    navigate("/scanner", {
      state: { url: url.trim() },
    });
  }

  const statCards = [
    {
      title: "Total Scans",
      value: historyStatus === "Checking" || (historyStatus === "Unavailable" && !scans.length) ? "—" : stats.total,
      icon: ScanLine,
      color: "blue",
      description: "Saved scans in your account",
    },
    {
      title: "Threats Detected",
      value: stats.phishing,
      icon: ShieldAlert,
      color: "red",
      description: "Classified as phishing",
    },
    {
      title: "Likely Safe URLs",
      value: stats.safe,
      icon: ShieldCheck,
      color: "green",
      description: "Low-risk classifications",
    },
    {
      title: "Suspicious URLs",
      value: stats.suspicious,
      icon: AlertTriangle,
      color: "yellow",
      description: "Require further review",
    },
  ];

  const distribution = [
    {
      name: "Likely Safe",
      value: stats.safe,
      color: COLORS.safe,
    },
    {
      name: "Phishing",
      value: stats.phishing,
      color: COLORS.phishing,
    },
    {
      name: "Suspicious",
      value: stats.suspicious,
      color: COLORS.suspicious,
    },
  ];

  // Build chart data for the last seven days
  const activityData = Array.from(
    { length: 7 },
    (_, index) => {
      const date = subDays(new Date(), 6 - index);
      const dateKey = format(date, "yyyy-MM-dd");

      const dailyScans = scans.filter((scan) => {
        const timestamp = new Date(scan.timestamp);

        if (Number.isNaN(timestamp.getTime())) {
          return false;
        }

        return (
          format(timestamp, "yyyy-MM-dd") === dateKey
        );
      });

      return {
        date: format(date, "dd MMM"),

        total: dailyScans.length,

        phishing: dailyScans.filter(
          (scan) => scan.classification === "Phishing"
        ).length,

        safe: dailyScans.filter(
          (scan) => scan.classification === "Likely Safe"
        ).length,

        suspicious: dailyScans.filter(
          (scan) => scan.classification === "Suspicious"
        ).length,
      };
    }
  );

  const services = [
    {
      name: "Machine Learning Engine",
      icon: BrainCircuit,
      status:
        health?.model === "loaded"
          ? "Operational"
          : "Unverified",
      online: health?.model === "loaded",
    },
    {
      name: "REST API",
      icon: Activity,
      status: apiStatus,
      online: apiStatus === "Online",
    },
    {
      name: "Threat Intelligence",
      icon: Globe,
      status: "Not checked",
      online: false,
    },
    {
      name: "Database Service",
      icon: Database,
      status: historyStatus,
      online: historyStatus === "Connected",
    },
  ];

  function classificationStyle(classification) {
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

  return (
    <div className="space-y-7">

      {/* Page Heading */}

      <motion.div
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex flex-wrap items-center
        justify-between gap-4"
      >

        <div>

          <div className="mb-2 flex items-center gap-2
            text-xs font-semibold tracking-widest
            text-emerald-400">

            <ShieldCheck size={17} />
            SECURITY OPERATIONS CENTER

          </div>

          <h1 className="text-3xl font-bold
            tracking-tight text-white md:text-4xl">

            Security Overview

          </h1>

          <p className="mt-2 text-sm text-slate-400">

            Monitor, analyze and identify potential
            phishing threats.

          </p>

        </div>

        <div className="flex items-center gap-3">

          <button
            onClick={refreshDashboard}
            disabled={refreshing}
            aria-label="Refresh dashboard"
            className="rounded-xl border border-slate-700
            bg-[#101b2b] p-3 text-slate-400
            hover:text-emerald-400 disabled:opacity-50"
          >

            <RefreshCw
              size={20}
              className={refreshing ? "animate-spin" : ""}
            />

          </button>

          <button
            onClick={() => navigate("/scanner")}
            className="flex items-center gap-2
            rounded-xl bg-emerald-400 px-5 py-3
            text-sm font-bold text-slate-950
            hover:bg-emerald-300"
          >

            <ScanLine size={18} />
            New Scan
            <ArrowRight size={17} />

          </button>

        </div>

      </motion.div>

      {error && <div role="alert" className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-4 text-sm text-amber-300">{error}</div>}
      {historyStatus === "Checking" && <p role="status" className="text-sm text-slate-400">Loading saved scans...</p>}

      {/* Live Statistics */}

      <div className="grid grid-cols-1 gap-4
        sm:grid-cols-2 xl:grid-cols-4">

        {statCards.map((stat, index) => (

          <StatCard
            key={stat.title}
            {...stat}
            delay={index * 0.1}
          />

        ))}

      </div>

      {/* Quick URL Scanner */}

      <section className="relative overflow-hidden
        rounded-2xl border border-emerald-500/20
        bg-gradient-to-br from-[#102820]
        to-[#101b2b] p-6">

        <ShieldCheck
          size={200}
          className="pointer-events-none absolute
          -right-8 -top-8 text-emerald-500/5"
        />

        <div className="relative">

          <div className="flex items-center gap-3">

            <div className="rounded-xl
              bg-emerald-500/10 p-3">

              <Search
                size={23}
                className="text-emerald-400"
              />

            </div>

            <div>

              <h2 className="text-xl font-semibold
                text-white">

                Quick URL Scan

              </h2>

              <p className="mt-1 text-sm text-slate-400">

                Analyze a URL for phishing indicators.

              </p>

            </div>

          </div>

          <form
            onSubmit={handleScan}
            className="mt-5 flex flex-col gap-3
            sm:flex-row"
          >

            <div className="flex flex-1 items-center
              gap-3 rounded-xl border border-slate-700
              bg-[#080d16] px-4
              focus-within:border-emerald-400">

              <Globe
                size={19}
                className="text-slate-500"
              />

              <input
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                placeholder="https://example.com"
                aria-label="URL to analyze"
                maxLength={4096}
                required
                className="w-full bg-transparent
                py-4 text-sm text-white outline-none
                placeholder:text-slate-600"
              />

            </div>

            <button
              type="submit"
              className="flex items-center
              justify-center gap-2 rounded-xl
              bg-emerald-400 px-6 py-4 text-sm
              font-bold text-slate-950
              hover:bg-emerald-300"
            >

              <ScanLine size={19} />
              Analyze URL

            </button>

          </form>

          <div className="mt-4 flex items-center gap-2
            text-xs text-slate-500">

            <LockKeyhole size={14} />

            URL analysis without visiting
            the target website.

          </div>

        </div>

      </section>

      {/* Interactive Charts */}

      <div className="grid gap-5 xl:grid-cols-3">

        {/* Threat Activity Graph */}

        <section className="min-w-0 rounded-2xl
          border border-slate-800 bg-[#101b2b]
          p-6 xl:col-span-2">

          <div className="mb-6 flex items-center
            justify-between">

            <div>

              <h2 className="font-semibold text-white">

                Threat Activity

              </h2>

              <p className="mt-1 text-xs text-slate-500">

                Last 7 days · Latest 500 saved scans

              </p>

            </div>

            <Activity
              size={22}
              className="text-emerald-400"
            />

          </div>

          <div className="mb-5 flex flex-wrap
            gap-4 text-xs text-slate-400">

            {distribution.map((item) => (

              <div
                key={item.name}
                className="flex items-center gap-2"
              >

                <span
                  className="h-2.5 w-2.5 rounded-full"
                  style={{ backgroundColor: item.color }}
                />

                {item.name}

              </div>

            ))}

          </div>

          <div className="h-[280px] w-full">

            <ResponsiveContainer
              width="100%"
              height="100%"
            >

              <AreaChart data={activityData}>

                <defs>

                  <linearGradient
                    id="safeGradient"
                    x1="0"
                    y1="0"
                    x2="0"
                    y2="1"
                  >

                    <stop
                      offset="5%"
                      stopColor={COLORS.safe}
                      stopOpacity={0.35}
                    />

                    <stop
                      offset="95%"
                      stopColor={COLORS.safe}
                      stopOpacity={0}
                    />

                  </linearGradient>

                  <linearGradient
                    id="phishingGradient"
                    x1="0"
                    y1="0"
                    x2="0"
                    y2="1"
                  >

                    <stop
                      offset="5%"
                      stopColor={COLORS.phishing}
                      stopOpacity={0.35}
                    />

                    <stop
                      offset="95%"
                      stopColor={COLORS.phishing}
                      stopOpacity={0}
                    />

                  </linearGradient>

                  <linearGradient
                    id="suspiciousGradient"
                    x1="0"
                    y1="0"
                    x2="0"
                    y2="1"
                  >

                    <stop
                      offset="5%"
                      stopColor={COLORS.suspicious}
                      stopOpacity={0.35}
                    />

                    <stop
                      offset="95%"
                      stopColor={COLORS.suspicious}
                      stopOpacity={0}
                    />

                  </linearGradient>

                </defs>

                <CartesianGrid
                  stroke="#263548"
                  strokeDasharray="3 3"
                  vertical={false}
                />

                <XAxis
                  dataKey="date"
                  stroke="#64748b"
                  tick={{ fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                />

                <YAxis
                  stroke="#64748b"
                  tick={{ fontSize: 11 }}
                  allowDecimals={false}
                  axisLine={false}
                  tickLine={false}
                  width={35}
                />

                <Tooltip
                  contentStyle={tooltipStyle}
                  labelStyle={{ color: "#94a3b8" }}
                />

                <Area
                  type="monotone"
                  dataKey="safe"
                  name="Likely Safe"
                  stroke={COLORS.safe}
                  strokeWidth={2}
                  fill="url(#safeGradient)"
                  dot={{ r: 3 }}
                />

                <Area
                  type="monotone"
                  dataKey="phishing"
                  name="Phishing"
                  stroke={COLORS.phishing}
                  strokeWidth={2}
                  fill="url(#phishingGradient)"
                  dot={{ r: 3 }}
                />

                <Area
                  type="monotone"
                  dataKey="suspicious"
                  name="Suspicious"
                  stroke={COLORS.suspicious}
                  strokeWidth={2}
                  fill="url(#suspiciousGradient)"
                  dot={{ r: 3 }}
                />

              </AreaChart>

            </ResponsiveContainer>

          </div>

        </section>

        {/* Threat Distribution */}

        <section className="min-w-0 rounded-2xl
          border border-slate-800 bg-[#101b2b] p-6">

          <h2 className="font-semibold text-white">

            Threat Distribution

          </h2>

          <p className="mt-1 text-xs text-slate-500">

            Classification breakdown

          </p>

          <div className="relative h-[240px]">

            {stats.total > 0 ? (

              <ResponsiveContainer
                width="100%"
                height="100%"
              >

                <PieChart>

                  <Pie
                    data={distribution.filter(
                      (item) => item.value > 0
                    )}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    innerRadius={65}
                    outerRadius={95}
                    paddingAngle={4}
                    stroke="none"
                  >

                    {distribution
                      .filter((item) => item.value > 0)
                      .map((item) => (

                        <Cell
                          key={item.name}
                          fill={item.color}
                        />

                      ))}

                  </Pie>

                  <Tooltip
                    contentStyle={tooltipStyle}
                    itemStyle={{ color: "#ffffff" }}
                  />

                </PieChart>

              </ResponsiveContainer>

            ) : (

              <div className="flex h-full
                items-center justify-center">

                <div className="h-48 w-48 rounded-full
                  border-[25px] border-slate-800" />

              </div>

            )}

            <div className="pointer-events-none
              absolute inset-0 flex flex-col
              items-center justify-center">

              <span className="text-4xl font-bold
                text-white">

                {stats.total}

              </span>

              <span className="text-xs text-slate-500">

                Total Scans

              </span>

            </div>

          </div>

          <div className="space-y-4">

            {distribution.map((item) => (

              <div
                key={item.name}
                className="flex items-center
                justify-between text-sm"
              >

                <div className="flex items-center
                  gap-2 text-slate-400">

                  <span
                    className="h-2.5 w-2.5 rounded-full"
                    style={{
                      backgroundColor: item.color,
                    }}
                  />

                  {item.name}

                </div>

                <div className="flex items-center gap-3">

                  <span className="font-semibold
                    text-white">

                    {item.value}

                  </span>

                  <span className="text-xs
                    text-slate-500">

                    {stats.total
                      ? (
                          (item.value / stats.total) * 100
                        ).toFixed(1)
                      : "0.0"}%

                  </span>

                </div>

              </div>

            ))}

          </div>

        </section>

      </div>

      {/* Recent Scans and System Status */}

      <div className="grid gap-5 xl:grid-cols-3">

        <section className="min-w-0 rounded-2xl
          border border-slate-800 bg-[#101b2b]
          p-6 xl:col-span-2">

          <div className="flex items-center
            justify-between">

            <h2 className="font-semibold text-white">

              Recent Scans

            </h2>

            <button
              onClick={() => navigate("/history")}
              className="flex items-center gap-2
              text-xs text-emerald-400"
            >

              View History
              <ArrowRight size={15} />

            </button>

          </div>

          <div className="mt-6 overflow-x-auto">

            <table className="w-full text-left text-sm">

              <thead className="border-b border-slate-800
                text-xs text-slate-500">

                <tr>
                  <th className="pb-4 pr-4">Domain</th>
                  <th className="pb-4 pr-4">Risk Score</th>
                  <th className="pb-4 pr-4">Status</th>
                  <th className="pb-4">Time</th>
                </tr>

              </thead>

              <tbody>

                {scans.slice(0, 5).map((scan) => (

                  <tr
                    key={scan.id}
                    className="border-b border-slate-800"
                  >

                    <td className="max-w-[200px]
                      break-all py-4 pr-4 text-white">

                      {scan.domain}

                    </td>

                    <td className="py-4 pr-4
                      font-medium text-slate-300">

                      {scan.risk_score}/100

                    </td>

                    <td className="py-4 pr-4">

                      <span
                        className={`whitespace-nowrap
                        rounded-full px-3 py-1.5 text-xs
                        ${classificationStyle(
                          scan.classification
                        )}`}
                      >

                        {scan.classification}

                      </span>

                    </td>

                    <td className="whitespace-nowrap
                      py-4 text-xs text-slate-500">

                      {format(
                        new Date(scan.timestamp),
                        "dd MMM, hh:mm a"
                      )}

                    </td>

                  </tr>

                ))}

                {!scans.length && (

                  <tr>

                    <td colSpan={4}>

                      <div className="flex flex-col
                        items-center justify-center
                        gap-3 py-12">

                        <Clock
                          size={32}
                          className="text-slate-600"
                        />

                        <p className="text-sm
                          text-slate-500">

                          {historyStatus === "Checking" ? "Loading scans..." : historyStatus === "Unavailable" ? "History unavailable" : "No recent scans available"}

                        </p>

                      </div>

                    </td>

                  </tr>

                )}

              </tbody>

            </table>

          </div>

        </section>

        {/* Live System Status */}

        <section className="rounded-2xl border
          border-slate-800 bg-[#101b2b] p-6">

          <h2 className="font-semibold text-white">

            System Status

          </h2>

          <p className="mt-1 text-xs text-slate-500">

            API health checked every 30 seconds

          </p>

          <div className="mt-5 space-y-4">

            {services.map(
              ({ name, icon: Icon, status, online }) => (

                <div
                  key={name}
                  className="flex items-center gap-3
                  rounded-xl border border-slate-800
                  bg-[#080d16] p-3"
                >

                  <Icon
                    size={20}
                    className={
                      online
                        ? "text-emerald-400"
                        : "text-slate-500"
                    }
                  />

                  <div className="flex-1">

                    <p className="text-xs font-medium
                      text-slate-300">

                      {name}

                    </p>

                    <p className="mt-1 text-[10px]
                      text-slate-500">

                      {status}

                    </p>

                  </div>

                  <span
                    className={`h-2 w-2 rounded-full ${
                      online
                        ? "animate-pulse bg-emerald-400"
                        : status === "Offline"
                        ? "bg-rose-400"
                        : "bg-amber-400"
                    }`}
                  />

                </div>

              )
            )}

          </div>

        </section>

      </div>

      <p className="text-xs text-slate-500">

        Statistics reflect saved scans in your account. Activity charts use up to 500 recent scans. Model predictions are estimates,
        not guarantees of website safety.

      </p>

    </div>
  );
}