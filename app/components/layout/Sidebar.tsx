import {
  FileText,
  Image as ImageIcon,
  Folder,
  Star,
  Clock,
  Cloud,
} from "lucide-react";
import { FileSystemItemWithChildren } from "../../lib/features/fileSystemSlice";
import FileTree from "../file-manager/FileTree";

export type FilterType = "all" | "documents" | "images" | "starred" | "recent";

interface SidebarProps {
  activeFilter: FilterType;
  onFilterChange: (filter: FilterType) => void;
  items: FileSystemItemWithChildren[];
  currentFolderId: string | null;
  onNavigate: (folderId: string) => void;
}

export default function Sidebar({
  activeFilter,
  onFilterChange,
  items,
  currentFolderId,
  onNavigate,
}: SidebarProps) {
  return (
    <aside className="w-64 bg-card text-card-foreground border-r border-border flex flex-col h-full shadow-sm transition-all duration-300">
      <div className="p-6 flex items-center gap-3">
        <div className="p-2 bg-primary/10 rounded-lg">
          <Cloud className="w-6 h-6 text-primary" />
        </div>
        <span className="text-xl font-bold tracking-tight text-foreground">
          CloudDrive
        </span>
      </div>

      <nav className="flex-1 px-4 py-4 space-y-1 overflow-y-auto scrollbar-thin">
        <div className="px-2 pb-2">
          <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2">
            My Drive
          </h3>
        </div>

        <SidebarItem
          icon={<Folder className="w-4 h-4" />}
          label="All Files"
          active={activeFilter === "all" && currentFolderId === null}
          onClick={() => onFilterChange("all")}
        />
        <SidebarItem
          icon={<FileText className="w-4 h-4" />}
          label="Documents"
          active={activeFilter === "documents"}
          onClick={() => onFilterChange("documents")}
        />
        <SidebarItem
          icon={<ImageIcon className="w-4 h-4" />}
          label="Images"
          active={activeFilter === "images"}
          onClick={() => onFilterChange("images")}
        />
        <SidebarItem
          icon={<Star className="w-4 h-4" />}
          label="Starred"
          active={activeFilter === "starred"}
          onClick={() => onFilterChange("starred")}
        />
        <SidebarItem
          icon={<Clock className="w-4 h-4" />}
          label="Recent"
          active={activeFilter === "recent"}
          onClick={() => onFilterChange("recent")}
        />

        <div className="mt-8 px-2 pb-2">
          <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2">
            Folders
          </h3>
        </div>

        {/* Recursive File Tree */}
        <FileTree
          items={items}
          currentFolderId={currentFolderId}
          onNavigate={onNavigate}
          className="pl-2"
        />
      </nav>

      <div className="p-4 m-4 bg-muted/50 rounded-xl border border-border">
        <div className="flex items-center justify-between mb-2">
          <span className="text-xs font-medium text-muted-foreground">
            Storage
          </span>
          <span className="text-xs font-semibold text-foreground">75%</span>
        </div>
        <div className="h-2 bg-secondary rounded-full overflow-hidden">
          <div className="h-full bg-primary w-[75%] rounded-full" />
        </div>
        <p className="text-[10px] text-muted-foreground mt-2">
          15 GB of 20 GB used
        </p>
      </div>
    </aside>
  );
}

function SidebarItem({
  icon,
  label,
  active = false,
  onClick,
}: {
  icon: React.ReactNode;
  label: string;
  active?: boolean;
  onClick?: () => void;
}) {
  return (
    <div
      onClick={onClick}
      className={`flex items-center gap-3 px-3 py-2.5 rounded-lg cursor-pointer text-sm font-medium transition-colors ${
        active
          ? "bg-primary/10 text-primary"
          : "text-muted-foreground hover:bg-accent hover:text-accent-foreground"
      }`}
    >
      {icon}
      <span>{label}</span>
    </div>
  );
}
