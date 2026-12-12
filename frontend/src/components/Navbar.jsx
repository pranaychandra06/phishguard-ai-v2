import {
  Menu,
  ShieldCheck,
  ChevronRight,
  Code2,
} from "lucide-react";

import { useLocation } from "react-router-dom";

const pageNames = {
  "/": "Overview",
  "/scanner": "URL Scanner",
  "/threat-intel": "Threat Intelligence",
  "/history": "Scan History",
  "/analytics": "ML Analytics",
  "/reports": "Reports",
  "/settings": "Settings",
};

export default function Navbar({ onMenuClick }) {
  const location = useLocation();
  const currentPage = pageNames[location.pathname] || "Workspace";

  return (
    <header
      className="sticky top-0 z-30 flex h-16 items-center
      justify-between border-b border-slate-800
      bg-[#080d16]/90 px-4 backdrop-blur-xl md:px-8"
    >
      {/* Left section */}
      <div className="flex items-center gap-3">

        <button
          onClick={onMenuClick}
          aria-label="Open sidebar"
          className="rounded-lg p-2 text-slate-400
            hover:bg-slate-800 lg:hidden"
        >
          <Menu size={23} />
        </button>

        <div className="flex items-center gap-2 text-sm">

          <ShieldCheck
            size={18}
            className="hidden text-emerald-400 sm:block"
          />

          <span className="hidden text-slate-500 sm:block">
            Workspace
          </span>

          <ChevronRight
            size={14}
            className="hidden text-slate-600 sm:block"
          />

          <span className="font-medium text-slate-200">
            {currentPage}
          </span>
        </div>
      </div>

      {/* Right section */}
      <div className="flex items-center gap-4">

        <div className="flex items-center gap-2 rounded-full
          border border-amber-500/20 bg-amber-500/10
          px-3 py-1.5">

          <span className="h-2 w-2 animate-pulse
            rounded-full bg-amber-400" />

          <span className="text-xs font-medium text-amber-400">
            Development
          </span>
        </div>

        <div className="hidden items-center gap-2 border-l
          border-slate-800 pl-4 text-slate-400 md:flex">

          <Code2 size={18} />
          <span className="text-xs">v2.0</span>
        </div>

        <div className="flex h-9 w-9 items-center justify-center
          rounded-full border border-emerald-500/30
          bg-emerald-500/10 text-xs font-bold text-emerald-400">
          PC
        </div>
      </div>
    </header>
  );
}