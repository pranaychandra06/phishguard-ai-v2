import {
  ShieldCheck,
  LayoutDashboard,
  ScanLine,
  Globe,
  History,
  BrainCircuit,
  FileText,
  Settings,
  ChevronRight,
  X,
  LogOut,
} from "lucide-react";

import {
  NavLink,
  useNavigate,
} from "react-router-dom";

import { useAuth } from "../context/AuthContext";


const menuItems = [
  { name: "Overview", icon: LayoutDashboard, path: "/" },
  { name: "URL Scanner", icon: ScanLine, path: "/scanner" },
  { name: "Threat Intelligence", icon: Globe, path: "/threat-intel" },
  { name: "Scan History", icon: History, path: "/history" },
  { name: "ML Analytics", icon: BrainCircuit, path: "/analytics" },
  { name: "Reports", icon: FileText, path: "/reports" },
  { name: "Settings", icon: Settings, path: "/settings" },
];


export default function Sidebar({ isOpen, onClose }) {

  const { user, logout } = useAuth();

  const navigate = useNavigate();


  // Dynamic User Initials

  const initials = user?.full_name
    ?.trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((name) => name.charAt(0).toUpperCase())
    .join("") || "U";


  // Logout Function

  function handleLogout() {

    logout();

    onClose?.();

    navigate("/login", { replace: true });
  }


  return (

    <>

      {isOpen && (

        <div
          className="fixed inset-0 z-40 bg-black/60 lg:hidden"
          onClick={onClose}
        />

      )}


      <aside
        className={`fixed left-0 top-0 z-50 flex h-screen w-64
        flex-col border-r border-slate-800 bg-[#0d1522]
        transition-transform duration-300
        ${isOpen ? "translate-x-0" : "-translate-x-full"}
        lg:translate-x-0`}
      >

        {/* Logo */}

        <div className="flex items-center gap-3 border-b
          border-slate-800 px-5 py-7">

          <div className="rounded-xl border border-emerald-500/30
            bg-emerald-500/10 p-2.5">

            <ShieldCheck
              size={27}
              className="text-emerald-400"
            />

          </div>

          <div>

            <h1 className="text-lg font-bold tracking-tight text-white">
              PhishGuard AI
            </h1>

            <p className="text-[10px] font-semibold tracking-widest
              text-emerald-400">
              PROFESSIONAL 2.0
            </p>

          </div>

          <button
            onClick={onClose}
            aria-label="Close sidebar"
            className="ml-auto text-slate-400 lg:hidden"
          >

            <X size={20} />

          </button>

        </div>


        {/* Navigation */}

        <div className="flex-1 overflow-y-auto px-3 py-6">

          <p className="mb-4 px-3 text-[11px] font-semibold
            tracking-[0.2em] text-slate-500">

            WORKSPACE

          </p>


          <nav className="space-y-2">

            {menuItems.map(({ name, icon: Icon, path }) => (

              <NavLink
                key={path}
                to={path}
                end={path === "/"}
                onClick={onClose}
                className={({ isActive }) =>
                  `group flex items-center gap-3 rounded-lg
                  border px-3 py-3 text-sm font-medium
                  transition-all duration-200
                  ${
                    isActive
                      ? "border-emerald-500/20 bg-emerald-500/10 text-emerald-400"
                      : "border-transparent text-slate-400 hover:bg-slate-800/60 hover:text-white"
                  }`
                }
              >

                <Icon size={19} />

                <span className="flex-1">
                  {name}
                </span>

                <ChevronRight
                  size={14}
                  className="opacity-0 transition-opacity
                    group-hover:opacity-100"
                />

              </NavLink>

            ))}

          </nav>

        </div>


        {/* System Information */}

        <div className="mx-4 mb-4 rounded-xl border
          border-slate-800 bg-[#080d16] p-4">

          <div className="mb-2 flex items-center gap-2">

            <span className="h-2 w-2 animate-pulse
              rounded-full bg-amber-400" />

            <span className="text-xs font-medium text-amber-400">

              Development Mode

            </span>

          </div>

          <p className="text-xs leading-relaxed text-slate-500">

            AI-powered phishing detection platform.

          </p>

        </div>


        {/* Dynamic User Profile */}

        <div className="border-t border-slate-800 p-4">

          <div className="flex items-center gap-3">

            {/* User Avatar */}

            <div className="flex h-11 w-11 shrink-0
              items-center justify-center rounded-full
              border border-emerald-500/20
              bg-emerald-500/10 font-bold text-emerald-400">

              {initials}

            </div>


            {/* User Details */}

            <div className="min-w-0 flex-1">

              <p
                title={user?.full_name}
                className="truncate text-sm font-semibold text-white"
              >

                {user?.full_name || "User"}

              </p>

              <p
                title={user?.email}
                className="mt-1 truncate text-[11px] text-slate-500"
              >

                {user?.email || ""}

              </p>

              <div className="mt-1.5 flex items-center gap-1.5">

                <span className="h-1.5 w-1.5 rounded-full
                  bg-emerald-400" />

                <span className="text-[10px] text-emerald-400">

                  Authenticated

                </span>

              </div>

            </div>

          </div>


          {/* Logout Button */}

          <button
            type="button"
            onClick={handleLogout}
            className="mt-4 flex w-full items-center
              justify-center gap-2 rounded-lg
              border border-red-500/20 bg-red-500/5
              px-4 py-2.5 text-sm font-medium
              text-red-400 transition-all duration-200
              hover:border-red-500/40
              hover:bg-red-500/10"
          >

            <LogOut size={17} />

            Logout

          </button>

        </div>

      </aside>

    </>

  );
}