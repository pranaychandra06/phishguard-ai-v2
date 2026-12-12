import { useEffect, useState } from "react";

import {
  BrainCircuit,
  Trophy,
  Target,
  Zap,
  Database,
  Layers,
  LoaderCircle,
  RefreshCw,
  Info,
} from "lucide-react";

import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  Cell,
} from "recharts";

import {
  getModelComparison,
  getFeatureImportance,
  getMetrics,
} from "../services/api";

const COLORS = [
  "#10b981",
  "#38bdf8",
  "#a855f7",
];

const tooltipStyle = {
  backgroundColor: "#080d16",
  border: "1px solid #334155",
  borderRadius: "10px",
  color: "#ffffff",
};

function percentage(value) {
  const number = Number(value);

  return value == null || !Number.isFinite(number)
    ? "N/A"
    : `${(number * 100).toFixed(4)}%`;
}

function Panel({ title, children }) {
  return (
    <section className="rounded-2xl border
      border-slate-800 bg-[#101b2b] p-6">

      <h2 className="mb-5 text-lg
        font-semibold text-white">
        {title}
      </h2>

      {children}

    </section>
  );
}

function MetricCard({ title, value, icon: Icon, color }) {
  return (
    <div className="rounded-2xl border
      border-slate-800 bg-[#101b2b] p-6">

      <div className="flex items-center
        justify-between gap-3">

        <p className="text-sm text-slate-400">
          {title}
        </p>

        <div
          className="rounded-xl p-3"
          style={{ backgroundColor: color + "15" }}
        >
          <Icon size={23} color={color} />
        </div>

      </div>

      <p
        className="mt-5 break-words text-3xl font-bold"
        style={{ color }}
      >
        {value}
      </p>

    </div>
  );
}

export default function Analytics() {
  const [comparison, setComparison] = useState(null);
  const [features, setFeatures] = useState([]);
  const [metrics, setMetrics] = useState(null);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [warning, setWarning] = useState("");

  const [selectedModel, setSelectedModel] = useState("");
  const [refreshKey, setRefreshKey] = useState(0);

  useEffect(() => {
    let active = true;

    async function loadAnalytics() {
      setLoading(true);
      setError("");
      setWarning("");

      const results = await Promise.allSettled([
        getModelComparison(),
        getFeatureImportance(),
        getMetrics(),
      ]);

      if (!active) return;

      const [
        comparisonResult,
        featureResult,
        metricsResult,
      ] = results;

      if (comparisonResult.status === "fulfilled") {
        const data = comparisonResult.value;

        setComparison(data);

        setSelectedModel(
          data.best_model_by_test_f1 ||
          data.models?.[0]?.model ||
          ""
        );
      } else {
        setComparison(null);

        setError(
          "Unable to load model comparison. Check the backend API."
        );
      }

      if (featureResult.status === "fulfilled") {
        setFeatures(
          featureResult.value.features || []
        );
      } else {
        setFeatures([]);
      }

      if (metricsResult.status === "fulfilled") {
        setMetrics(metricsResult.value);
      } else {
        setMetrics(null);
      }

      if (
        featureResult.status === "rejected" ||
        metricsResult.status === "rejected"
      ) {
        setWarning(
          "Some deployed model statistics are unavailable."
        );
      }

      setLoading(false);
    }

    loadAnalytics();

    return () => {
      active = false;
    };
  }, [refreshKey]);

  const models = comparison?.models || [];

  const bestModel = models.find(
    (model) =>
      model.model === comparison?.best_model_by_test_f1
  );

  const highestAccuracy = models.length
    ? Math.max(...models.map((model) => model.accuracy))
    : null;

  const fastestTraining = models.length
    ? Math.min(
        ...models.map((model) => model.training_time)
      )
    : null;

  const selected = models.find(
    (model) => model.model === selectedModel
  );

  const matrix = selected?.confusion_matrix;

  const chartData = models.map((model) => ({
    name: model.model,
    Accuracy: model.accuracy * 100,
    Precision: model.precision * 100,
    Recall: model.recall * 100,
    "F1 Score": model.f1_score * 100,
    training: model.training_time,
    prediction: model.prediction_time,
    size: model.model_size_mb,
  }));

  const featureData = Array.isArray(features)
    ? features
        .map((item) => ({
          name: item.feature || item.name || "Unknown",
          importance: Number(item.importance),
        }))
        .filter((item) =>
          Number.isFinite(item.importance)
        )
        .sort((a, b) => b.importance - a.importance)
        .slice(0, 15)
    : [];

  const cards = [
    {
      title: "Highest Test F1 Model",
      value: bestModel?.model || "N/A",
      icon: Trophy,
      color: "#34d399",
    },
    {
      title: "Highest Accuracy",
      value: highestAccuracy == null
        ? "N/A"
        : `${(highestAccuracy * 100).toFixed(2)}%`,
      icon: Target,
      color: "#38bdf8",
    },
    {
      title: "Models Trained",
      value: models.length,
      icon: BrainCircuit,
      color: "#a855f7",
    },
    {
      title: "Fastest Training",
      value: fastestTraining == null
        ? "N/A"
        : `${fastestTraining.toFixed(3)}s`,
      icon: Zap,
      color: "#fbbf24",
    },
  ];

  return (
    <div className="space-y-7">

      {/* Page Heading */}

      <div className="flex flex-wrap items-center
        justify-between gap-4">

        <div>

          <div className="mb-2 flex items-center gap-2
            text-xs font-semibold tracking-widest
            text-emerald-400">

            <BrainCircuit size={18} />
            ADVANCED MACHINE LEARNING ANALYTICS

          </div>

          <h1 className="text-3xl font-bold
            text-white md:text-4xl">
            ML Analytics
          </h1>

          <p className="mt-2 text-sm text-slate-400">
            Evaluate and compare phishing detection models.
          </p>

        </div>

        <button
          onClick={() =>
            setRefreshKey((previous) => previous + 1)
          }
          disabled={loading}
          className="flex items-center gap-2 rounded-xl
          border border-slate-700 bg-[#101b2b]
          px-4 py-3 text-sm text-slate-300
          disabled:opacity-50"
        >
          <RefreshCw size={17} />
          Refresh Analytics
        </button>

      </div>

      {/* Loading */}

      {loading && (

        <div className="flex min-h-[350px]
          flex-col items-center justify-center gap-4">

          <LoaderCircle
            size={45}
            className="animate-spin text-emerald-400"
          />

          <p className="text-sm text-slate-400">
            Loading machine learning analytics...
          </p>

        </div>

      )}

      {/* Error */}

      {!loading && error && (

        <div role="alert"
          className="rounded-xl border
          border-rose-500/20 bg-rose-500/10
          p-5 text-sm text-rose-400">

          {error}

        </div>

      )}

      {!loading && warning && (

        <div className="rounded-xl bg-amber-500/10
          p-4 text-sm text-amber-400">
          {warning}
        </div>

      )}

      {!loading && comparison && (

        <>

          {/* Main Statistics */}

          <div className="grid gap-4
            sm:grid-cols-2 xl:grid-cols-4">

            {cards.map((card) => (

              <MetricCard
                key={card.title}
                {...card}
              />

            ))}

          </div>

          {/* Dataset Information */}

          <Panel title="Dataset & Training Information">

            <div className="mb-5 flex items-center gap-3">

              <Database
                size={24}
                className="text-emerald-400"
              />

              <div>
                <p className="font-medium text-white">
                  {comparison.dataset}
                </p>

                <p className="mt-1 text-xs text-slate-400">
                  {comparison.split_method}
                </p>
              </div>

            </div>

            <div className="grid gap-3
              sm:grid-cols-2 xl:grid-cols-4">

              {[
                ["Total Samples", comparison.total_samples],
                ["Training Samples", comparison.training_samples],
                ["Testing Samples", comparison.testing_samples],
                ["URL Features", comparison.total_features],
              ].map(([label, value]) => (

                <div
                  key={label}
                  className="rounded-xl bg-[#080d16] p-5"
                >

                  <p className="text-xs text-slate-400">
                    {label}
                  </p>

                  <p className="mt-3 text-2xl
                    font-bold text-white">

                    {value?.toLocaleString() ?? "N/A"}

                  </p>

                </div>

              ))}

            </div>

          </Panel>

          {/* Model Performance Chart */}

          <Panel title="Model Performance Comparison">

            <div className="h-[360px]">

              <ResponsiveContainer
                width="100%"
                height="100%"
              >

                <BarChart data={chartData}>

                  <CartesianGrid
                    strokeDasharray="3 3"
                    stroke="#263548"
                    vertical={false}
                  />

                  <XAxis
                    dataKey="name"
                    tick={{ fill: "#94a3b8", fontSize: 11 }}
                  />

                  <YAxis
                    domain={[0, 100]}
                    tick={{ fill: "#94a3b8" }}
                    tickFormatter={(value) => `${value}%`}
                  />

                  <Tooltip
                    contentStyle={tooltipStyle}
                    formatter={(value) =>
                      `${Number(value).toFixed(4)}%`
                    }
                  />

                  <Legend />

                  <Bar
                    dataKey="Accuracy"
                    fill="#10b981"
                    radius={[4, 4, 0, 0]}
                  />

                  <Bar
                    dataKey="Precision"
                    fill="#38bdf8"
                    radius={[4, 4, 0, 0]}
                  />

                  <Bar
                    dataKey="Recall"
                    fill="#a855f7"
                    radius={[4, 4, 0, 0]}
                  />

                  <Bar
                    dataKey="F1 Score"
                    fill="#fbbf24"
                    radius={[4, 4, 0, 0]}
                  />

                </BarChart>

              </ResponsiveContainer>

            </div>

          </Panel>

          {/* Speed and Model Size */}

          <div className="grid gap-5 xl:grid-cols-2">

            {[
              {
                title: "Training Speed Comparison",
                key: "training",
                unit: "s",
              },
              {
                title: "Model Storage Size",
                key: "size",
                unit: "MB",
              },
            ].map((chart) => (

              <Panel
                key={chart.key}
                title={chart.title}
              >

                <div className="h-[300px]">

                  <ResponsiveContainer
                    width="100%"
                    height="100%"
                  >

                    <BarChart data={chartData}>

                      <CartesianGrid
                        strokeDasharray="3 3"
                        stroke="#263548"
                        vertical={false}
                      />

                      <XAxis
                        dataKey="name"
                        tick={{
                          fill: "#94a3b8",
                          fontSize: 10,
                        }}
                      />

                      <YAxis
                        tick={{ fill: "#94a3b8" }}
                      />

                      <Tooltip
                        contentStyle={tooltipStyle}
                        formatter={(value) =>
                          `${value} ${chart.unit}`
                        }
                      />

                      <Bar
                        dataKey={chart.key}
                        radius={[6, 6, 0, 0]}
                        maxBarSize={65}
                      >

                        {chartData.map((item, index) => (

                          <Cell
                            key={item.name}
                            fill={COLORS[index % COLORS.length]}
                          />

                        ))}

                      </Bar>

                    </BarChart>

                  </ResponsiveContainer>

                </div>

              </Panel>

            ))}

          </div>

          {/* Detailed Evaluation Table */}

          <Panel title="Detailed Model Evaluation">

            <div className="overflow-x-auto">

              <table className="w-full text-left text-sm">

                <thead className="bg-[#080d16]
                  text-xs text-slate-400">

                  <tr>
                    {[
                      "Model",
                      "Accuracy",
                      "Precision",
                      "Recall",
                      "F1 Score",
                      "Training Time",
                      "Prediction Time",
                      "Size",
                    ].map((heading) => (

                      <th key={heading} className="p-4">
                        {heading}
                      </th>

                    ))}
                  </tr>

                </thead>

                <tbody>

                  {models.map((model) => (

                    <tr
                      key={model.model}
                      className="border-t border-slate-800"
                    >

                      <td className="p-4 font-medium text-white">

                        {model.model}

                        {model.model === bestModel?.model && (

                          <span className="mt-2 block
                            text-xs text-emerald-400">

                            Highest Test F1

                          </span>

                        )}

                      </td>

                      <td className="p-4 text-slate-300">
                        {percentage(model.accuracy)}
                      </td>

                      <td className="p-4 text-slate-300">
                        {percentage(model.precision)}
                      </td>

                      <td className="p-4 text-slate-300">
                        {percentage(model.recall)}
                      </td>

                      <td className="p-4 text-emerald-400">
                        {percentage(model.f1_score)}
                      </td>

                      <td className="p-4 text-slate-300">
                        {model.training_time}s
                      </td>

                      <td className="p-4 text-slate-300">
                        {model.prediction_time}s
                      </td>

                      <td className="p-4 text-slate-300">
                        {model.model_size_mb} MB
                      </td>

                    </tr>

                  ))}

                </tbody>

              </table>

            </div>

          </Panel>

          {/* Confusion Matrix */}

          <Panel title="Confusion Matrix Analysis">

            <select
              value={selectedModel}
              onChange={(e) =>
                setSelectedModel(e.target.value)
              }
              aria-label="Select model for confusion matrix"
              className="mb-6 w-full rounded-xl border
              border-slate-700 bg-[#080d16]
              px-4 py-3 text-sm text-white
              sm:max-w-xs"
            >

              {models.map((model) => (

                <option
                  key={model.model}
                  value={model.model}
                >
                  {model.model}
                </option>

              ))}

            </select>

            {matrix?.length === 2 ? (

              <div className="grid gap-4 sm:grid-cols-2">

                {[
                  {
                    label: "True Positives",
                    value: matrix[0][0],
                    description: "Phishing correctly detected",
                    color: "#34d399",
                  },
                  {
                    label: "False Negatives",
                    value: matrix[0][1],
                    description: "Phishing incorrectly marked legitimate",
                    color: "#fb7185",
                  },
                  {
                    label: "False Positives",
                    value: matrix[1][0],
                    description: "Legitimate URLs marked phishing",
                    color: "#fbbf24",
                  },
                  {
                    label: "True Negatives",
                    value: matrix[1][1],
                    description: "Legitimate URLs correctly classified",
                    color: "#38bdf8",
                  },
                ].map((item) => (

                  <div
                    key={item.label}
                    className="rounded-xl border
                    border-slate-800 bg-[#080d16] p-6"
                  >

                    <p className="text-sm text-slate-400">
                      {item.label}
                    </p>

                    <p
                      className="mt-3 text-3xl font-bold"
                      style={{ color: item.color }}
                    >
                      {item.value.toLocaleString()}
                    </p>

                    <p className="mt-3 text-xs text-slate-500">
                      {item.description}
                    </p>

                  </div>

                ))}

              </div>

            ) : (

              <p className="text-sm text-slate-400">
                Confusion matrix unavailable.
              </p>

            )}

            <p className="mt-5 text-xs text-slate-500">
              Positive class: Phishing (label 0).
              Negative class: Legitimate (label 1).
            </p>

          </Panel>

          {/* Deployed Model Information */}

          <Panel title="Currently Deployed Scanner Model">

            <div className="flex items-center gap-3">

              <Layers
                size={25}
                className="text-emerald-400"
              />

              <div>

                <p className="font-semibold text-white">
                  Random Forest
                </p>

                <p className="mt-1 text-xs text-slate-400">
                  Active URL classification model
                </p>

              </div>

            </div>

            {metrics && (

              <div className="mt-6 grid gap-3
                sm:grid-cols-2 xl:grid-cols-4">

                {[
                  ["Accuracy", metrics.accuracy],
                  ["Precision", metrics.precision],
                  ["Recall", metrics.recall],
                  ["F1 Score", metrics.f1_score],
                ].map(([label, value]) => (

                  <div
                    key={label}
                    className="rounded-xl bg-[#080d16] p-4"
                  >

                    <p className="text-xs text-slate-400">
                      {label}
                    </p>

                    <p className="mt-2 text-xl
                      font-bold text-emerald-400">

                      {value == null
                        ? "N/A"
                        : Number(value) > 1
                          ? `${Number(value).toFixed(2)}%`
                          : percentage(value)}

                    </p>

                  </div>

                ))}

              </div>

            )}

            <p className="mt-5 text-xs text-slate-500">
              The comparison experiment does not automatically
              replace the deployed model.
            </p>

          </Panel>

          {/* Feature Importance */}

          <Panel title="Deployed Random Forest - Feature Importance">

            {featureData.length ? (

              <div className="h-[500px]">

                <ResponsiveContainer
                  width="100%"
                  height="100%"
                >

                  <BarChart
                    data={featureData}
                    layout="vertical"
                    margin={{
                      left: 25,
                      right: 25,
                    }}
                  >

                    <CartesianGrid
                      strokeDasharray="3 3"
                      stroke="#263548"
                    />

                    <XAxis
                      type="number"
                      tick={{ fill: "#94a3b8" }}
                    />

                    <YAxis
                      type="category"
                      dataKey="name"
                      width={155}
                      tick={{
                        fill: "#94a3b8",
                        fontSize: 11,
                      }}
                    />

                    <Tooltip
                      contentStyle={tooltipStyle}
                    />

                    <Bar
                      dataKey="importance"
                      fill="#10b981"
                      radius={[0, 5, 5, 0]}
                    />

                  </BarChart>

                </ResponsiveContainer>

              </div>

            ) : (

              <p className="text-sm text-slate-400">
                Feature importance data unavailable.
              </p>

            )}

            <p className="mt-3 text-xs text-slate-500">
              Importance values are displayed as returned
              by the deployed model API.
            </p>

          </Panel>

          {/* Evaluation Disclaimer */}

          <div className="flex items-start gap-3
            rounded-xl border border-slate-800
            bg-[#101b2b] p-5">

            <Info
              size={21}
              className="shrink-0 text-sky-400"
            />

            <p className="text-xs leading-relaxed
              text-slate-400">

              Performance metrics are calculated on a shared
              held-out test dataset using hostname-based
              grouping. Related subdomains may still overlap
              across splits. High test accuracy does not
              guarantee real-world phishing detection accuracy.
              Independent validation is required before
              replacing the deployed scanner model.

            </p>

          </div>

        </>

      )}

    </div>
  );
}