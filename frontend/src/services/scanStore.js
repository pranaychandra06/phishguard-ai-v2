const STORAGE_KEY = "phishguard_scan_history";

export function getScans() {
  try {
    const data = JSON.parse(
      sessionStorage.getItem(STORAGE_KEY) || "[]"
    );

    return Array.isArray(data) ? data : [];
  } catch {
    return [];
  }
}

export function saveScan(result) {
  const scans = getScans();

  const newScan = {
    id: crypto.randomUUID(),
    domain: result.domain,
    risk_score: result.risk_score,
    classification: result.classification,
    risk_level: result.risk_level,
    model: result.model,
    timestamp:
      result.timestamp || new Date().toISOString(),
  };

  const updatedScans = [newScan, ...scans].slice(0, 500);

  sessionStorage.setItem(
    STORAGE_KEY,
    JSON.stringify(updatedScans)
  );

  return newScan;
}

export function clearScans() {
  sessionStorage.removeItem(STORAGE_KEY);
}

export function getStatistics() {
  const scans = getScans();

  return {
    total: scans.length,

    phishing: scans.filter(
      (scan) => scan.classification === "Phishing"
    ).length,

    safe: scans.filter(
      (scan) => scan.classification === "Likely Safe"
    ).length,

    suspicious: scans.filter(
      (scan) => scan.classification === "Suspicious"
    ).length,
  };
}