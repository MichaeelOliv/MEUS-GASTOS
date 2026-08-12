import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import { formatBRL, formatDate, type Expense } from "./expenses";

export function exportExpensesPdf(expenses: Expense[], periodLabel: string, income = 0) {
  const doc = new jsPDF({ unit: "pt", format: "a4" });
  const total = expenses.reduce((s, e) => s + e.amount, 0);
  const balance = income - total;

  doc.setFillColor(16, 46, 38);
  doc.rect(0, 0, doc.internal.pageSize.getWidth(), 90, "F");
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(20);
  doc.text("Relatório de Gastos", 40, 42);
  doc.setFontSize(11);
  doc.text(periodLabel, 40, 64);

  doc.setTextColor(30, 30, 30);
  doc.setFontSize(12);
  doc.text(`Renda: ${formatBRL(income)}`, 40, 122);
  doc.text(`Gastos: ${formatBRL(total)}`, 40, 140);
  if (balance < 0) doc.setTextColor(180, 40, 30);
  doc.text(`${balance < 0 ? "Déficit" : "Sobra"}: ${formatBRL(balance)}`, 40, 158);
  doc.setTextColor(30, 30, 30);
  doc.setFontSize(10);
  doc.text(`${expenses.length} lançamento(s)`, 40, 176);

  autoTable(doc, {
    startY: 196,

    head: [["Data", "Descrição", "Categoria", "Valor"]],
    body: expenses.map((e) => [
      formatDate(e.date),
      e.description,
      e.category,
      formatBRL(e.amount),
    ]),
    foot: [["", "", "Total", formatBRL(total)]],
    styles: { fontSize: 10, cellPadding: 6 },
    headStyles: { fillColor: [16, 46, 38], textColor: 255 },
    footStyles: { fillColor: [238, 240, 236], textColor: 20, fontStyle: "bold" },
    columnStyles: { 3: { halign: "right" } },
  });

  const byCat = new Map<string, number>();
  expenses.forEach((e) => byCat.set(e.category, (byCat.get(e.category) ?? 0) + e.amount));
  if (byCat.size) {
    const y = ((doc as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY ?? 200) + 30;
    doc.setFontSize(13);
    doc.text("Resumo por categoria", 40, y);
    autoTable(doc, {
      startY: y + 12,
      head: [["Categoria", "Valor", "%"]],
      body: [...byCat.entries()]
        .sort((a, b) => b[1] - a[1])
        .map(([c, v]) => [c, formatBRL(v), `${((v / total) * 100).toFixed(1)}%`]),
      styles: { fontSize: 10, cellPadding: 6 },
      headStyles: { fillColor: [16, 46, 38], textColor: 255 },
      columnStyles: { 1: { halign: "right" }, 2: { halign: "right" } },
    });
  }

  doc.save(`gastos-${new Date().toISOString().slice(0, 10)}.pdf`);
}
