export async function downloadPdf(title: string, lines: string[]) {
  const { jsPDF } = await import("jspdf");
  const doc = new jsPDF();
  doc.setFontSize(20);
  doc.text("Brand OS", 18, 20);
  doc.setFontSize(14);
  doc.text(title.replaceAll("₹", "INR "), 18, 33);
  doc.setFontSize(10);
  let y = 45;
  for (const line of ["DEMO DATA — not verified live metrics", ...lines]) {
    const wrapped = doc.splitTextToSize(
      line.replaceAll("₹", "INR ").replaceAll("–", "-"),
      172,
    ) as string[];
    if (y + wrapped.length * 6 > 280) {
      doc.addPage();
      y = 20;
    }
    doc.text(wrapped, 18, y);
    y += wrapped.length * 6 + 5;
  }
  doc.save(title.replace(/[^a-z0-9]/gi, "_") + ".pdf");
}
