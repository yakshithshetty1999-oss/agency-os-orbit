import { createFileRoute, redirect } from "@tanstack/react-router";
export const Route = createFileRoute("/assistant/chat/")({
  beforeLoad: () => { throw redirect({ to: "/ai" }); },
});
