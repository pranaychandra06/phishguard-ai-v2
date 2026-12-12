import {
  BrowserRouter,
  Routes,
  Route,
} from "react-router-dom";

import { Construction } from "lucide-react";

import { AuthProvider } from "./context/AuthContext";

import ProtectedRoute from "./components/ProtectedRoute";

import DashboardLayout from "./layouts/DashboardLayout";

import Dashboard from "./pages/Dashboard";
import Scanner from "./pages/Scanner";
import History from "./pages/History";
import Analytics from "./pages/Analytics";
import ThreatIntel from "./pages/ThreatIntel";
import Reports from "./pages/Reports";
import Settings from "./pages/Settings";

import Login from "./pages/Login";
import Register from "./pages/Register";


function ComingSoon({ title }) {

  return (

    <div className="flex min-h-[65vh] flex-col items-center justify-center text-center">

      <div className="mb-6 rounded-2xl border border-emerald-500/20 bg-emerald-500/10 p-6">

        <Construction
          size={48}
          className="text-emerald-400"
        />

      </div>

      <h1 className="text-3xl font-bold text-white">
        {title}
      </h1>

      <p className="mt-3 text-sm text-slate-400">
        The requested page could not be found.
      </p>

    </div>
  );
}


export default function App() {

  return (

    <BrowserRouter>

      <AuthProvider>

        <Routes>

          {/* Public Routes */}

          <Route
            path="/login"
            element={<Login />}
          />

          <Route
            path="/register"
            element={<Register />}
          />


          {/* Protected Routes */}

          <Route element={<ProtectedRoute />}>

            <Route element={<DashboardLayout />}>

              <Route
                index
                element={<Dashboard />}
              />

              <Route
                path="scanner"
                element={<Scanner />}
              />

              <Route
                path="history"
                element={<History />}
              />

              <Route
                path="analytics"
                element={<Analytics />}
              />

              <Route
                path="threat-intel"
                element={<ThreatIntel />}
              />

              <Route
                path="reports"
                element={<Reports />}
              />

              <Route
                path="settings"
                element={<Settings />}
              />

              <Route
                path="*"
                element={
                  <ComingSoon title="Page Not Found" />
                }
              />

            </Route>

          </Route>

        </Routes>

      </AuthProvider>

    </BrowserRouter>
  );
}