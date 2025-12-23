import { LayoutGrid, List } from "lucide-react";

interface ViewToggleProps {
  view: "grid" | "list";
  setView: (view: "grid" | "list") => void;
}

export default function ViewToggle({ view, setView }: ViewToggleProps) {
  return (
    <div className="flex bg-secondary p-1 rounded-lg border border-border">
      <button
        onClick={() => setView("grid")}
        className={`p-1.5 shadow-sm rounded-md transition-all ${
          view === "grid"
            ? "bg-background text-foreground shadow-sm"
            : "text-muted-foreground hover:text-foreground hover:bg-background/50 shadow-none"
        }`}
      >
        <LayoutGrid className="w-4 h-4" />
      </button>
      <button
        onClick={() => setView("list")}
        className={`p-1.5 rounded-md transition-all ml-1 ${
          view === "list"
            ? "bg-background text-foreground shadow-sm"
            : "text-muted-foreground hover:text-foreground hover:bg-background/50 shadow-none"
        }`}
      >
        <List className="w-4 h-4" />
      </button>
    </div>
  );
}
