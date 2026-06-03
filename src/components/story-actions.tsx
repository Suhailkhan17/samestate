import { MoreHorizontal, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

export function StoryActions({
  storyId,
  onDeleted,
}: {
  storyId: string;
  onDeleted: () => void;
}) {
  const deleteStory = async () => {
    const ok = window.confirm("Delete this story? This cannot be undone.");
    if (!ok) return;

    const { error } = await supabase.from("stories").delete().eq("id", storyId);
    if (error) {
      toast.error(error.message);
      return;
    }

    toast.success("Story deleted.");
    onDeleted();
  };

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon" aria-label="Story options">
          <MoreHorizontal className="h-4 w-4" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuItem onClick={() => void deleteStory()} className="text-destructive focus:text-destructive">
          <Trash2 className="h-4 w-4" />
          Delete story
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}