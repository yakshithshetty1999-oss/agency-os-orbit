import type { Workspace } from "./model";
import { brandId } from "./store";
export function recordInvoicePayment(
  w: Workspace,
  invoiceId: string,
  method: string,
  reference: string,
  at: string,
): Workspace {
  const invoice = w.invoices.find((i) => i.id === invoiceId);
  if (!invoice || invoice.status === "Paid") return w;
  return {
    ...w,
    invoices: w.invoices.map((i) => (i.id === invoiceId ? { ...i, status: "Paid" } : i)),
    payments: [
      {
        ...invoice,
        id: brandId("payment"),
        status: "Paid",
        date: at.slice(0, 10),
        category: method,
        description: `${reference} · demo payment recorded, no money moved`,
      },
      ...w.payments,
    ],
  };
}
