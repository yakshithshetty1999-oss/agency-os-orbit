import { createFileRoute } from "@tanstack/react-router";
import { DecisionsPage } from "@/components/brand/RecordPages";
import { brandSeo } from "@/lib/brand/nav";
export const Route = createFileRoute("/brand/decisions")({
  head: () =>
    brandSeo(
      "Marketing Decision Log",
      "Link marketing observations, decisions, execution and outcomes.",
    ),
  component: DecisionsPage,
});
