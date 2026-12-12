import { motion } from "framer-motion";

const colors = {
  blue: "bg-sky-500/10 text-sky-400",
  red: "bg-rose-500/10 text-rose-400",
  green: "bg-emerald-500/10 text-emerald-400",
  yellow: "bg-amber-500/10 text-amber-400",
};

export default function StatCard({
  title,
  value,
  icon: Icon,
  color = "green",
  description,
  delay = 0,
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, delay }}
      whileHover={{ y: -4 }}
      className="rounded-2xl border border-slate-800
      bg-[#101b2b] p-5 transition-colors
      hover:border-emerald-500/30"
    >
      <div className="flex items-center justify-between">
        <p className="text-sm font-medium text-slate-400">
          {title}
        </p>

        <div className={`rounded-xl p-3 ${colors[color]}`}>
          <Icon size={22} />
        </div>
      </div>

      <h2 className="mt-4 text-4xl font-bold tracking-tight text-white">
        {value}
      </h2>

      <p className="mt-3 text-xs text-slate-500">
        {description}
      </p>
    </motion.div>
  );
}