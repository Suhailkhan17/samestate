import { createFileRoute } from "@tanstack/react-router";
import { StoryComposer } from "@/components/story-composer";

export const Route = createFileRoute("/_app/feed/new")({
  head: () => ({ meta: [{ title: "Share · SameState" }] }),
  component: NewStory,
});

function NewStory() {
  return <StoryComposer />;
}
