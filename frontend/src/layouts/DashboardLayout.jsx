import { useState } from "react";
import { Outlet } from "react-router-dom";
import Sidebar from "../components/Sidebar";
import Navbar from "../components/Navbar";

export default function DashboardLayout() {
  const [sidebarOpen, setSidebarOpen] = useState(false);

  return (
    <div className="min-h-screen bg-[#080d16] text-slate-200">

      <Sidebar
        isOpen={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
      />

      <div className="min-h-screen lg:ml-64">

        <Navbar
          onMenuClick={() => setSidebarOpen(true)}
        />

        <main className="mx-auto max-w-[1600px] p-4 md:p-8">
          <Outlet />
        </main>

        <footer className="border-t border-slate-800
          px-6 py-5 text-center text-xs text-slate-500">

          PhishGuard AI 2.0 · Developed by Kankala Pranay Chandra

        </footer>

      </div>
    </div>
  );
}