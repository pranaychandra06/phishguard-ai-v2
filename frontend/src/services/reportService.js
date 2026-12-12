import { jsPDF } from "jspdf";
import autoTable from "jspdf-autotable";

export function generatePDF(scans, title) {
  const doc = new jsPDF();

  const total = scans.length;

  const phishing = scans.filter(
    (s) => s.classification === "Phishing"
  ).length;

  const suspicious = scans.filter(
    (s) => s.classification === "Suspicious"
  ).length;

  const safe = scans.filter(
    (s) => s.classification === "Likely Safe"
  ).length;

  // Header
  doc.setFillColor(8, 13, 22);
  doc.rect(0, 0, 210, 38, "F");

  doc.setTextColor(0, 211, 155);
  doc.setFontSize(24);
  doc.text("PhishGuard AI", 14, 17);

  doc.setTextColor(255, 255, 255);
  doc.setFontSize(10);
  doc.text("PROFESSIONAL SECURITY REPORT | V2.0", 14, 27);

  // Report title
  doc.setTextColor(20, 30, 45);
  doc.setFontSize(17);

  const titleLines = doc.splitTextToSize(
    title || "Security Assessment Report",
    182
  );

  doc.text(titleLines, 14, 50);

  let y = 50 + titleLines.length * 8;

  doc.setFontSize(10);
  doc.setTextColor(100, 116, 139);

  doc.text(
    `Generated: ${new Date().toLocaleString()}`,
    14,
    y
  );

  y += 12;

  // Executive summary
  doc.setTextColor(20, 30, 45);
  doc.setFontSize(15);
  doc.text("Executive Summary", 14, y);

  autoTable(doc, {
    startY: y + 5,

    head: [["Security Metric", "Count"]],

    body: [
      ["Total URLs Analyzed", total],
      ["Phishing Threats", phishing],
      ["Suspicious URLs", suspicious],
      ["Likely Safe URLs", safe],
      ["Other Classifications",
        total - phishing - suspicious - safe],
    ],

    theme: "striped",

    headStyles: {
      fillColor: [15, 118, 110],
    },

    styles: {
      fontSize: 10,
      cellPadding: 4,
    },
  });

  // Detailed scan results
  y = doc.lastAutoTable.finalY + 15;

  doc.setFontSize(15);
  doc.text("Detailed Scan Results", 14, y);

  autoTable(doc, {
    startY: y + 5,

    head: [[
      "Domain",
      "Risk Score",
      "Classification",
      "Risk Level",
    ]],

    body: scans.map((scan) => [
      scan.domain || "Unavailable",
      scan.risk_score ?? "N/A",
      scan.classification || "Unknown",
      scan.risk_level || "Unknown",
    ]),

    theme: "grid",

    headStyles: {
      fillColor: [15, 23, 42],
    },

    styles: {
      fontSize: 9,
      cellPadding: 3,
      overflow: "linebreak",
    },

    didParseCell(data) {
      if (
        data.section === "body" &&
        data.column.index === 2
      ) {
        const value = data.cell.raw;

        if (value === "Phishing") {
          data.cell.styles.textColor = [220, 38, 38];
        } else if (value === "Suspicious") {
          data.cell.styles.textColor = [180, 110, 0];
        } else if (value === "Likely Safe") {
          data.cell.styles.textColor = [5, 150, 105];
        }
      }
    },
  });

  // Recommendations
  y = doc.lastAutoTable.finalY + 15;

  if (y > 210) {
    doc.addPage();
    y = 20;
  }

  doc.setFontSize(15);
  doc.setTextColor(20, 30, 45);
  doc.text("Security Recommendations", 14, y);

  y += 9;

  const recommendations = [
    "Avoid opening URLs classified as phishing.",
    "Investigate suspicious domains before accessing them.",
    "Verify website identity before entering credentials.",
    "Use multi-factor authentication whenever possible.",
    "Do not treat low-risk predictions as proof of safety.",
  ];

  doc.setFontSize(10);

  recommendations.forEach((item, index) => {
    const lines = doc.splitTextToSize(
      `${index + 1}. ${item}`,
      180
    );

    if (y + lines.length * 5 > 270) {
      doc.addPage();
      y = 20;
    }

    doc.text(lines, 14, y);
    y += lines.length * 5 + 3;
  });

  // Disclaimer
  if (y > 245) {
    doc.addPage();
    y = 20;
  }

  doc.setFontSize(9);
  doc.setTextColor(100, 116, 139);

  doc.text(
    doc.splitTextToSize(
      "Disclaimer: This report contains machine learning " +
      "predictions and is intended for educational security " +
      "analysis. Results do not guarantee website safety.",
      180
    ),
    14,
    y + 5
  );

  // Footer on every page
  const pageCount = doc.getNumberOfPages();

  for (let i = 1; i <= pageCount; i++) {
    doc.setPage(i);

    doc.setDrawColor(200, 210, 220);
    doc.line(14, 280, 196, 280);

    doc.setFontSize(8);
    doc.setTextColor(100, 116, 139);

    doc.text(
      "PhishGuard AI | Security Assessment",
      14,
      286
    );

    doc.text(
      `Page ${i} of ${pageCount}`,
      196,
      286,
      { align: "right" }
    );
  }

  doc.save(
    `PhishGuard-Report-${Date.now()}.pdf`
  );
}


// CSV injection protection
function escapeCSV(value) {
  let text = String(value ?? "");

  if (
    /^\s*[=+\-@]/.test(text) ||
    /^[\t\r\n]/.test(text)
  ) {
    text = "'" + text;
  }

  return `"${text.replaceAll('"', '""')}"`;
}


export function generateCSV(scans) {
  const rows = [
    [
      "Domain",
      "Risk Score",
      "Classification",
      "Risk Level",
      "Model",
      "Timestamp",
    ],

    ...scans.map((scan) => [
      scan.domain,
      scan.risk_score,
      scan.classification,
      scan.risk_level,
      scan.model,
      scan.timestamp,
    ]),
  ];

  const csv = rows
    .map((row) => row.map(escapeCSV).join(","))
    .join("\r\n");

  const blob = new Blob(
    ["\uFEFF", csv],
    { type: "text/csv;charset=utf-8;" }
  );

  const url = URL.createObjectURL(blob);

  const link = document.createElement("a");

  link.href = url;
  link.download = `PhishGuard-Report-${Date.now()}.csv`;

  document.body.appendChild(link);
  link.click();
  link.remove();

  setTimeout(() => URL.revokeObjectURL(url), 1000);
}