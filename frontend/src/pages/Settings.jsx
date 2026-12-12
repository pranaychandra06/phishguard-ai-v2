import { useState, useEffect, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

import {
  Settings as SettingsIcon,
  User,
  Mail,
  CalendarDays,
  ShieldCheck,
  Shield,
  LockKeyhole,
  Database,
  Save,
  Trash2,
  RefreshCw,
  Loader2,
  CheckCircle2,
  AlertCircle,
  AlertTriangle,
  Fingerprint,
  Eye,
  EyeOff,
} from "lucide-react";

import {
  getSettings,
  updateSettings,
  deleteScanHistory,
  changePassword,
} from "../services/api";


function getErrorMessage(error, fallback) {
  if (error.response?.status === 401) {
    return "Session expired. Please sign in again.";
  }

  const detail = error.response?.data?.detail;

  return typeof detail === "string"
    ? detail
    : fallback;
}


export default function Settings() {
  const navigate = useNavigate();
  const { logout } = useAuth();
  const [passwords, setPasswords] = useState({
    current_password: "", new_password: "", confirm_password: "",
  });
  const [visible, setVisible] = useState({});
  const [changingPassword, setChangingPassword] = useState(false);
  const [passwordError, setPasswordError] = useState("");
  const validLength = passwords.new_password.length >= 12 && passwords.new_password.length <= 128;
  const different = Boolean(passwords.current_password && passwords.new_password && passwords.current_password !== passwords.new_password);
  const matching = Boolean(passwords.new_password && passwords.new_password === passwords.confirm_password);
  const passwordValid = validLength && different && matching && passwords.current_password.length <= 128;

  async function handlePasswordChange(event) {
    event.preventDefault();
    if (!passwordValid || busy) return;
    setChangingPassword(true);
    setPasswordError("");
    try {
      await changePassword(passwords);
    } catch (err) {
      const code = err.response?.status;
      setPasswordError(code === 400 ? "Current password is incorrect or new password is invalid." :
        code === 401 || code === 409 ? "Session is no longer valid. Please sign in again." :
        code === 422 ? "Please check the password requirements." :
        "Unable to confirm password change. If the request timed out, try signing in with your new password.");
      setChangingPassword(false);
      return;
    }
    setPasswords({ current_password: "", new_password: "", confirm_password: "" });
    setVisible({});
    logout();
    navigate("/login", { replace: true });
  }


  const [settings, setSettings] = useState(null);
  const [saveHistory, setSaveHistory] = useState(true);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");


  // Load Account Settings

  const loadSettings = useCallback(async () => {

    setLoading(true);
    setError("");
    setSuccess("");

    try {

      const data = await getSettings();

      setSettings(data);
      setSaveHistory(data.save_history);

    } catch (err) {

      setSettings(null);

      setError(
        getErrorMessage(
          err,
          "Unable to retrieve account settings."
        )
      );

    } finally {

      setLoading(false);

    }

  }, []);


  useEffect(() => {

    loadSettings();

  }, [loadSettings]);


  // Save Privacy Preferences

  async function handleSave() {

    if (!settings || busy) {
      return;
    }

    setSaving(true);
    setError("");
    setSuccess("");

    try {

      const response = await updateSettings({
        save_history: saveHistory,
      });

      setSettings((previous) => ({
        ...previous,
        save_history: response.save_history,
        updated_at: response.updated_at,
      }));

      setSaveHistory(response.save_history);

      setSuccess(
        "Privacy preferences saved successfully."
      );

    } catch (err) {

      setError(
        getErrorMessage(
          err,
          "Unable to save privacy preferences."
        )
      );

    } finally {

      setSaving(false);

    }

  }


  // Permanently Delete Scan History

  async function handleDeleteHistory() {

    if (busy || !settings) {
      return;
    }

    const confirmed = window.confirm(
      "Are you sure you want to permanently delete " +
      "ALL saved scan history from your account? " +
      "This action cannot be undone."
    );

    if (!confirmed) return;

    setDeleting(true);
    setError("");
    setSuccess("");

    try {

      const response = await deleteScanHistory();

      setSuccess(
        `${response.deleted ?? 0} scan records deleted successfully.`
      );

    } catch (err) {

      setError(
        getErrorMessage(
          err,
          "Unable to delete scan history."
        )
      );

    } finally {

      setDeleting(false);

    }

  }


  // Format Account Dates

  function formatDate(value) {

    if (!value) return "Unavailable";

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) {
      return "Unavailable";
    }

    return date.toLocaleString("en-IN", {
      day: "numeric",
      month: "long",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });

  }


  const busy = loading || saving || deleting || changingPassword;

  const hasChanges =
    settings !== null &&
    saveHistory !== settings.save_history;


  const securityFeatures = [

    {
      title: "JWT Authentication",
      description:
        "Authenticated access using signed access tokens.",
      icon: ShieldCheck,
    },

    {
      title: "Argon2 Password Hashing",
      description:
        "Passwords are stored as secure hashes.",
      icon: Fingerprint,
    },

    {
      title: "PostgreSQL Database",
      description:
        "Saved scan records are linked to your account.",
      icon: Database,
    },

    {
      title: "Protected API Endpoints",
      description:
        "Private endpoints require authentication.",
      icon: LockKeyhole,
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

            <SettingsIcon size={17} />

            ACCOUNT & SECURITY

          </div>

          <h1 className="text-3xl font-bold
            text-white md:text-4xl">

            Settings

          </h1>

          <p className="mt-2 text-sm text-slate-400">

            Manage your account, privacy and security
            preferences.

          </p>

        </div>

        <button
          onClick={loadSettings}
          disabled={busy}
          className="flex items-center gap-2
          rounded-xl border border-slate-700
          bg-[#101b2b] px-4 py-3 text-sm
          text-slate-300 hover:text-emerald-400
          disabled:opacity-40"
        >

          <RefreshCw
            size={17}
            className={loading ? "animate-spin" : ""}
          />

          Refresh Settings

        </button>

      </div>


      {/* Success Message */}

      {success && (

        <div
          role="status"
          className="flex items-center gap-3
          rounded-xl border border-emerald-500/20
          bg-emerald-500/10 p-4
          text-sm text-emerald-400"
        >

          <CheckCircle2 size={20} />

          {success}

        </div>

      )}


      {/* Error Message */}

      {error && (

        <div
          role="alert"
          className="flex items-center gap-3
          rounded-xl border border-rose-500/20
          bg-rose-500/10 p-4
          text-sm text-rose-400"
        >

          <AlertCircle size={20} />

          {error}

        </div>

      )}


      {/* Loading State */}

      {loading && (

        <div className="flex min-h-[40vh]
          flex-col items-center justify-center gap-4">

          <Loader2
            size={40}
            className="animate-spin text-emerald-400"
          />

          <p className="text-sm text-slate-400">

            Loading account settings...

          </p>

        </div>

      )}


      {!loading && !settings && (

        <div className="rounded-2xl border
          border-slate-800 bg-[#101b2b] p-8
          text-center text-slate-400">

          Account settings unavailable.
          Please refresh or sign in again.

        </div>

      )}


      {!loading && settings && (

        <>

          <div className="grid gap-5 xl:grid-cols-2">

            {/* Account Information */}

            <section className="rounded-2xl border
              border-slate-800 bg-[#101b2b] p-6">

              <div className="flex items-center gap-3">

                <div className="rounded-xl
                  bg-emerald-500/10 p-3">

                  <User
                    size={23}
                    className="text-emerald-400"
                  />

                </div>

                <div>

                  <h2 className="text-lg font-bold
                    text-white">

                    Account Information

                  </h2>

                  <p className="text-xs text-slate-500">

                    Your registered profile details

                  </p>

                </div>

              </div>


              <div className="mt-6 space-y-4">

                {/* Full Name */}

                <div className="rounded-xl
                  bg-[#080d16] p-4">

                  <p className="mb-2 flex items-center
                    gap-2 text-xs text-slate-500">

                    <User size={15} />

                    Full Name

                  </p>

                  <p className="break-all font-medium
                    text-white">

                    {settings.full_name}

                  </p>

                </div>


                {/* Email Address */}

                <div className="rounded-xl
                  bg-[#080d16] p-4">

                  <p className="mb-2 flex items-center
                    gap-2 text-xs text-slate-500">

                    <Mail size={15} />

                    Email Address

                  </p>

                  <p className="break-all text-sm
                    text-white">

                    {settings.email}

                  </p>

                </div>


                {/* Member Since */}

                <div className="rounded-xl
                  bg-[#080d16] p-4">

                  <p className="mb-2 flex items-center
                    gap-2 text-xs text-slate-500">

                    <CalendarDays size={15} />

                    Member Since

                  </p>

                  <p className="text-sm text-white">

                    {formatDate(settings.created_at)}

                  </p>

                </div>


                {/* Account Status */}

                <div className="flex items-center
                  justify-between rounded-xl
                  bg-[#080d16] p-4">

                  <span className="text-sm
                    text-slate-400">

                    Account Status

                  </span>

                  <span className={`flex items-center
                    gap-2 rounded-full px-3 py-1.5
                    text-xs ${
                      settings.is_active
                        ? "bg-emerald-500/10 text-emerald-400"
                        : "bg-rose-500/10 text-rose-400"
                    }`}>

                    <CheckCircle2 size={15} />

                    {settings.is_active
                      ? "Active Account"
                      : "Inactive Account"}

                  </span>

                </div>

              </div>

            </section>


            {/* Privacy Preferences */}

            <section className="rounded-2xl border
              border-slate-800 bg-[#101b2b] p-6">

              <div className="flex items-center gap-3">

                <div className="rounded-xl
                  bg-sky-500/10 p-3">

                  <Shield
                    size={23}
                    className="text-sky-400"
                  />

                </div>

                <div>

                  <h2 className="text-lg font-bold
                    text-white">

                    Privacy Preferences

                  </h2>

                  <p className="text-xs text-slate-500">

                    Control how scan records are stored

                  </p>

                </div>

              </div>


              <div className="mt-6 rounded-xl
                bg-[#080d16] p-5">

                <div className="flex items-center
                  justify-between gap-4">

                  <div>

                    <h3 className="font-medium
                      text-white">

                      Save Scan History

                    </h3>

                    <p className="mt-2 text-xs
                      leading-relaxed text-slate-400">

                      Store domain names and scan results
                      in your private PostgreSQL account.

                    </p>

                  </div>


                  {/* Toggle Switch */}

                  <button
                    type="button"
                    role="switch"
                    aria-label="Save Scan History"
                    aria-checked={saveHistory}
                    disabled={busy}
                    onClick={() =>
                      setSaveHistory((previous) => !previous)
                    }
                    className={`relative h-7 w-12
                    shrink-0 rounded-full transition
                    disabled:opacity-40 ${
                      saveHistory
                        ? "bg-emerald-500"
                        : "bg-slate-700"
                    }`}
                  >

                    <span className={`absolute left-1
                      top-1 h-5 w-5 rounded-full
                      bg-white transition-transform ${
                        saveHistory
                          ? "translate-x-5"
                          : "translate-x-0"
                      }`}
                    />

                  </button>

                </div>


                <div className={`mt-5 rounded-lg
                  p-3 text-xs ${
                    saveHistory
                      ? "bg-emerald-500/10 text-emerald-400"
                      : "bg-amber-500/10 text-amber-400"
                  }`}>

                  {saveHistory
                    ? "New scans will be saved after you apply this preference."
                    : "New scans will not be saved after you apply this preference."}

                </div>

              </div>


              {/* Privacy Notice */}

              <div className="mt-5 flex items-start
                gap-3 rounded-xl border
                border-slate-800 p-4">

                <ShieldCheck
                  size={20}
                  className="shrink-0 text-emerald-400"
                />

                <p className="text-xs leading-relaxed
                  text-slate-400">

                  Disabling scan history does not delete
                  existing records. URL analysis will
                  continue to work normally.

                </p>

              </div>


              <button
                onClick={handleSave}
                disabled={busy || !hasChanges}
                className="mt-5 flex w-full
                items-center justify-center gap-2
                rounded-xl bg-emerald-400
                px-4 py-3 text-sm font-bold
                text-slate-950 hover:bg-emerald-300
                disabled:opacity-40"
              >

                {saving ? (

                  <Loader2
                    size={18}
                    className="animate-spin"
                  />

                ) : (

                  <Save size={18} />

                )}

                {saving
                  ? "Saving..."
                  : "Save Preferences"}

              </button>


              <p className="mt-4 text-xs
                text-slate-500">

                Last updated:{" "}
                {formatDate(settings.updated_at)}

              </p>

            </section>

          </div>


          {/* Change Password */}
          <section className="rounded-2xl border border-slate-800 bg-[#101b2b] p-6">
            <div className="flex items-center gap-3">
              <div className="rounded-xl bg-emerald-500/10 p-3">
                <LockKeyhole size={23} className="text-emerald-400" />
              </div>
              <div>
                <h2 className="text-lg font-bold text-white">Change Password</h2>
                <p className="text-xs text-slate-400">Securely update your account credentials.</p>
              </div>
            </div>
            <form onSubmit={handlePasswordChange} className="mt-6 max-w-xl space-y-4">
              {[
                ["current_password", "Current Password"],
                ["new_password", "New Password"],
                ["confirm_password", "Confirm New Password"],
              ].map(([key, label]) => (
                <div key={key}>
                  <label htmlFor={key} className="mb-2 block text-sm font-medium text-slate-300">{label}</label>
                  <div className="relative">
                    <input id={key} name={key} type={visible[key] ? "text" : "password"}
                      autoComplete={key === "current_password" ? "current-password" : "new-password"}
                      required maxLength={128} minLength={key === "current_password" ? 1 : 12}
                      disabled={busy} value={passwords[key]}
                      onChange={(event) => {
                        setPasswords(previous => ({ ...previous, [key]: event.target.value }));
                        setPasswordError("");
                      }}
                      className="w-full rounded-xl border border-slate-700 bg-[#080d16] p-3 pr-12 text-white outline-none focus:border-emerald-400 disabled:opacity-50"
                    />
                    <button type="button" disabled={busy}
                      aria-label={`${visible[key] ? "Hide" : "Show"} ${label}`}
                      onClick={() => setVisible(previous => ({ ...previous, [key]: !previous[key] }))}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white">
                      {visible[key] ? <EyeOff size={19} /> : <Eye size={19} />}
                    </button>
                  </div>
                </div>
              ))}
              <div className="space-y-2 rounded-xl bg-[#080d16] p-4">
                {[[validLength, "12–128 characters"], [different, "Different from current password"], [matching, "New passwords match"]].map(([valid, label]) => (
                  <div key={label} className={`flex items-center gap-2 text-xs ${valid ? "text-emerald-400" : "text-slate-400"}`}>
                    {valid ? <CheckCircle2 size={16} /> : <AlertCircle size={16} />}{label}
                  </div>
                ))}
              </div>
              {passwordError && <p role="alert" className="rounded-xl bg-rose-500/10 p-3 text-sm text-rose-400">{passwordError}</p>}
              <p className="text-xs leading-relaxed text-slate-400">After a successful password change, all existing access tokens will be invalidated and you will be redirected to sign in again.</p>
              <button type="submit" disabled={busy || !passwordValid}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-400 px-4 py-3 text-sm font-bold text-slate-950 hover:bg-emerald-300 disabled:opacity-40">
                {changingPassword ? <Loader2 size={18} className="animate-spin" /> : <ShieldCheck size={18} />}
                {changingPassword ? "Updating Password..." : "Update Password"}
              </button>
            </form>
          </section>

          {/* Security Information */}

          <section className="rounded-2xl border
            border-slate-800 bg-[#101b2b] p-6">

            <div className="flex items-center gap-3">

              <div className="rounded-xl
                bg-emerald-500/10 p-3">

                <LockKeyhole
                  size={23}
                  className="text-emerald-400"
                />

              </div>

              <div>

                <h2 className="text-lg font-bold
                  text-white">

                  Security Information

                </h2>

                <p className="text-xs text-slate-500">

                  Application security architecture

                </p>

              </div>

            </div>


            <div className="mt-6 grid gap-4
              md:grid-cols-2">

              {securityFeatures.map((feature) => {

                const Icon = feature.icon;

                return (

                  <div
                    key={feature.title}
                    className="flex items-start gap-4
                    rounded-xl bg-[#080d16] p-5"
                  >

                    <div className="rounded-lg
                      bg-emerald-500/10 p-3">

                      <Icon
                        size={22}
                        className="text-emerald-400"
                      />

                    </div>

                    <div>

                      <h3 className="text-sm
                        font-semibold text-white">

                        {feature.title}

                      </h3>

                      <p className="mt-2 text-xs
                        leading-relaxed text-slate-400">

                        {feature.description}

                      </p>

                    </div>

                  </div>

                );

              })}

            </div>

          </section>


          {/* Danger Zone */}

          <section className="rounded-2xl border
            border-rose-500/20 bg-[#101b2b] p-6">

            <div className="flex items-center gap-3">

              <div className="rounded-xl
                bg-rose-500/10 p-3">

                <AlertTriangle
                  size={23}
                  className="text-rose-400"
                />

              </div>

              <div>

                <h2 className="text-lg font-bold
                  text-rose-400">

                  Danger Zone

                </h2>

                <p className="text-xs text-slate-500">

                  Permanent account data actions

                </p>

              </div>

            </div>


            <div className="mt-6 flex flex-wrap
              items-center justify-between gap-5
              rounded-xl bg-[#080d16] p-5">

              <div>

                <h3 className="font-semibold
                  text-white">

                  Delete Scan History

                </h3>

                <p className="mt-2 text-xs
                  leading-relaxed text-slate-400">

                  Permanently remove all saved scan
                  records belonging to your account.
                  Previously downloaded reports will
                  not be deleted.

                </p>

              </div>


              <button
                onClick={handleDeleteHistory}
                disabled={busy}
                className="flex items-center gap-2
                rounded-xl border border-rose-500/30
                bg-rose-500/10 px-4 py-3
                text-sm font-medium text-rose-400
                hover:bg-rose-500/20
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

                {deleting
                  ? "Deleting..."
                  : "Delete Scan History"}

              </button>

            </div>

          </section>

        </>

      )}

    </div>

  );

}