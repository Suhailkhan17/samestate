import { createFileRoute } from "@tanstack/react-router";
import { StoryComposer } from "@/components/story-composer";

export const Route = createFileRoute("/_app/share")({
  head: () => ({ meta: [{ title: "Share · SameState" }] }),
  component: SharePage,
});

function SharePage() {
  return <StoryComposer />;
}