import { createFileRoute, redirect } from "@tanstack/react-router";
export const Route = createFileRoute("/assistant/chat/$threadId")({
  beforeLoad: ({ params }) => { throw redirect({ to: "/ai", search: { t: params.threadId } }); },
});
