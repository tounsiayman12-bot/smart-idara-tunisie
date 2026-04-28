import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import { format } from "date-fns";
import { fr } from "date-fns/locale";

export interface ReportLog {
  timestamp: string;
  administration: string;
  status: "certifie" | "en_attente" | "litige";
  cev_hash: string | null;
  coursiers: { name: string } | null;
}

export interface ReportData {
  cabinetName: string;
  month: number;
  year: number;
  logs: ReportLog[];
  certified: number;
  litiges: number;
  topAdministrations: Array<{ name: string; count: number }>;
  topCoursiers: Array<{ name: string; count: number }>;
}

const STATUS_LABEL: Record<ReportLog["status"], string> = {
  certifie: "Certifié",
  en_attente: "En attente",
  litige: "Litige",
};

export function exportReportPDF(data: ReportData) {
  const doc = new jsPDF();
  const monthLabel = format(new Date(data.year, data.month, 1), "MMMM yyyy", {
    locale: fr,
  });

  // Header band
  doc.setFillColor(27, 58, 107); // navy
  doc.rect(0, 0, 210, 32, "F");
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(18);
  doc.setFont("helvetica", "bold");
  doc.text("Smart Idara", 14, 14);
  doc.setFontSize(10);
  doc.setFont("helvetica", "normal");
  doc.text("Rapport mensuel des démarches certifiées", 14, 22);

  // Gold accent
  doc.setFillColor(201, 168, 76);
  doc.rect(0, 32, 210, 1.5, "F");

  // Cabinet info
  doc.setTextColor(34, 34, 34);
  doc.setFontSize(14);
  doc.setFont("helvetica", "bold");
  doc.text(data.cabinetName, 14, 46);
  doc.setFontSize(10);
  doc.setFont("helvetica", "normal");
  doc.setTextColor(100, 100, 100);
  doc.text(`Période : ${monthLabel}`, 14, 52);

  // Stats summary
  doc.setTextColor(34, 34, 34);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(11);
  doc.text("Synthèse", 14, 64);

  const stats = [
    ["Total démarches", String(data.logs.length)],
    ["Logs certifiés", String(data.certified)],
    ["Dossiers litiges", String(data.litiges)],
    [
      "Taux de certification",
      data.logs.length
        ? `${Math.round((data.certified / data.logs.length) * 100)} %`
        : "—",
    ],
  ];
  autoTable(doc, {
    startY: 68,
    head: [],
    body: stats,
    theme: "grid",
    styles: { fontSize: 9, cellPadding: 3 },
    columnStyles: { 0: { fontStyle: "bold", fillColor: [245, 247, 250] } },
  });

  let nextY = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 8;

  if (data.topAdministrations.length) {
    doc.setFont("helvetica", "bold");
    doc.setFontSize(11);
    doc.text("Top administrations", 14, nextY);
    autoTable(doc, {
      startY: nextY + 3,
      head: [["Administration", "Démarches"]],
      body: data.topAdministrations.map((a) => [a.name, String(a.count)]),
      theme: "striped",
      headStyles: { fillColor: [27, 58, 107] },
      styles: { fontSize: 9 },
    });
    nextY = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 8;
  }

  if (data.topCoursiers.length) {
    doc.setFont("helvetica", "bold");
    doc.setFontSize(11);
    doc.text("Top coursiers", 14, nextY);
    autoTable(doc, {
      startY: nextY + 3,
      head: [["Coursier", "Démarches"]],
      body: data.topCoursiers.map((c) => [c.name, String(c.count)]),
      theme: "striped",
      headStyles: { fillColor: [27, 58, 107] },
      styles: { fontSize: 9 },
    });
    nextY = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 8;
  }

  // Detailed logs
  doc.setFont("helvetica", "bold");
  doc.setFontSize(11);
  doc.text("Détail des démarches", 14, nextY);
  autoTable(doc, {
    startY: nextY + 3,
    head: [["Date", "Administration", "Coursier", "Statut", "CEV"]],
    body: data.logs.map((l) => [
      format(new Date(l.timestamp), "dd/MM/yy HH:mm"),
      l.administration,
      l.coursiers?.name ?? "—",
      STATUS_LABEL[l.status],
      l.cev_hash ? l.cev_hash.slice(0, 10) + "…" : "—",
    ]),
    theme: "grid",
    headStyles: { fillColor: [27, 58, 107] },
    styles: { fontSize: 8, cellPadding: 2 },
  });

  // Footer
  const pageCount = doc.getNumberOfPages();
  for (let i = 1; i <= pageCount; i++) {
    doc.setPage(i);
    doc.setFontSize(8);
    doc.setTextColor(140, 140, 140);
    doc.text(
      `Smart Idara · Rapport généré le ${format(new Date(), "dd/MM/yyyy HH:mm")} · Page ${i}/${pageCount}`,
      14,
      290,
    );
  }

  doc.save(`rapport-smart-idara-${monthLabel.replace(" ", "-").toLowerCase()}.pdf`);
}
