import { useState } from "react";
import {
  ChevronRight,
  ChevronDown,
  Folder,
  File as FileIcon,
} from "lucide-react";
import { FileSystemItemWithChildren } from "../../lib/features/fileSystemSlice";

interface FileTreeProps {
  items: FileSystemItemWithChildren[];
  currentFolderId: string | null;
  onNavigate: (folderId: string) => void;
  className?: string;
}

export default function FileTree({
  items,
  currentFolderId,
  onNavigate,
  className = "",
}: FileTreeProps) {
  return (
    <div className={`space-y-1 ${className}`}>
      {items.map((item) => (
        <FileTreeNode
          key={item.id}
          item={item}
          currentFolderId={currentFolderId}
          onNavigate={onNavigate}
          depth={0}
        />
      ))}
    </div>
  );
}

function FileTreeNode({
  item,
  currentFolderId,
  onNavigate,
  depth,
}: {
  item: FileSystemItemWithChildren;
  currentFolderId: string | null;
  onNavigate: (id: string) => void;
  depth: number;
}) {
  const [isOpen, setIsOpen] = useState(false);
  const isActive = currentFolderId === item.id;

  // Only show folders in the sidebar tree usually, or maybe files too?
  // User asked for "recursive rendering". Usually sidebars show folder structure.
  // Let's assume we render everything but give different icons.

  const hasChildren = item.children && item.children.length > 0;
  const isFolder = item.type === "folder";

  // Auto-expand if current folder is inside this folder (path tracing)
  // This would require checking if currentFolderId is a descendant.
  // We can use TreeUtils if we passed the full tree, but locally we only know children.
  // A context or simple check might work.
  // For now, manual expansion.

  const handleToggle = (e: React.MouseEvent) => {
    e.stopPropagation();
    setIsOpen(!isOpen);
  };

  const handleClick = () => {
    if (isFolder) {
      onNavigate(item.id);
    }
  };

  return (
    <div>
      <div
        className={`
          flex items-center gap-2 px-2 py-1.5 rounded-lg cursor-pointer text-sm transition-colors select-none
          ${
            isActive
              ? "text-primary bg-primary/10"
              : "text-muted-foreground hover:text-foreground hover:bg-muted/50"
          }
        `}
        style={{ paddingLeft: `${depth * 12 + 8}px` }}
        onClick={handleClick}
      >
        <button
          className={`p-0.5 rounded-sm hover:bg-muted/80 text-muted-foreground transition-colors ${
            !hasChildren || !isFolder ? "invisible" : ""
          }`}
          onClick={handleToggle}
        >
          {isOpen ? (
            <ChevronDown className="w-3.5 h-3.5" />
          ) : (
            <ChevronRight className="w-3.5 h-3.5" />
          )}
        </button>

        {isFolder ? (
          <Folder
            className={`w-4 h-4 ${
              isActive ? "text-primary fill-primary/20" : "text-sky-500/80"
            }`}
          />
        ) : (
          <FileIcon className="w-4 h-4 text-muted-foreground" />
        )}

        <span className="truncate">{item.name}</span>
      </div>

      {isOpen && hasChildren && (
        <div>
          {item.children!.map((child) => (
            <FileTreeNode
              key={child.id}
              item={child}
              currentFolderId={currentFolderId}
              onNavigate={onNavigate}
              depth={depth + 1}
            />
          ))}
        </div>
      )}
    </div>
  );
}
