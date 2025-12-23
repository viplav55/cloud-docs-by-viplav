import React, { useRef, useEffect, useState } from "react";
import { useDraggable, useDroppable } from "@dnd-kit/core";
import { FileSystemItemWithChildren } from "../../lib/features/fileSystemSlice";
import {
  File as FileIcon,
  Folder as FolderIcon,
  Star,
  Trash2,
  Pencil,
  FileText,
  Image as ImageIcon,
  Music,
  Video,
} from "lucide-react";

interface FileItemProps {
  item: FileSystemItemWithChildren;
  viewMode: "grid" | "list";
  isSelected: boolean;
  isCut: boolean;
  isRenaming: boolean;
  isCreating?: boolean;
  onSelect: (id: string, event: React.MouseEvent | React.KeyboardEvent) => void;
  onNavigate: (folderId: string) => void;
  onRename: (id: string) => void;
  onDelete: (id: string) => void;
  onToggleStar: (id: string) => void;
  onRenameSubmit: (id: string, newName: string) => void;
  onRenameCancel: () => void;
  onPreview: (item: FileSystemItemWithChildren) => void;
  canRename?: boolean;
  canDelete?: boolean;
  canStar?: boolean;
}

export default function FileItem({
  item,
  viewMode,
  isSelected,
  isCut,
  isRenaming,
  isCreating,
  onSelect,
  onNavigate,
  onRename,
  onDelete,
  onToggleStar,
  onRenameSubmit,
  onRenameCancel,
  onPreview,
  canRename = true,
  canDelete = true,
  canStar = true,
}: FileItemProps) {
  const [renameValue, setRenameValue] = useState(item.name);
  const inputRef = useRef<HTMLInputElement>(null);

  // Track previous rename state to only reset on entry
  const prevIsRenaming = useRef(isRenaming);

  useEffect(() => {
    if (isRenaming && !prevIsRenaming.current) {
      // Defer state update to avoid synchronous render warning
      setTimeout(() => {
        setRenameValue(item.name);
        inputRef.current?.focus();
      }, 0);
    }
    prevIsRenaming.current = isRenaming;
  }, [isRenaming, item.name]);

  // Drag and Drop Hooks
  const {
    attributes,
    listeners,
    setNodeRef: setDragNodeRef,
    transform,
    isDragging,
  } = useDraggable({
    id: item.id,
    data: {
      type: item.type,
      item: item,
    },
    disabled: isRenaming || isCreating, // Disable drag when renaming
  });

  const { setNodeRef: setDropNodeRef, isOver } = useDroppable({
    id: item.id,
    data: { item },
    disabled: item.type !== "folder", // Only folders can accept drops
  });

  // Combine refs for folders (droppable + draggable)
  const setNodeRef = (node: HTMLElement | null) => {
    setDragNodeRef(node);
    if (item.type === "folder") {
      setDropNodeRef(node);
    }
  };

  const style = transform
    ? {
        transform: `translate3d(${transform.x}px, ${transform.y}px, 0)`,
        zIndex: isDragging ? 50 : undefined,
      }
    : undefined;

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter") {
      e.stopPropagation();
      onRenameSubmit(item.id, renameValue);
    } else if (e.key === "Escape") {
      e.stopPropagation();
      onRenameCancel();
    }
  };

  const handleClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    onSelect(item.id, e);
  };

  const handleDoubleClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (item.type === "folder") {
      onNavigate(item.id);
    } else {
      onPreview(item);
    }
  };

  const getIcon = () => {
    if (item.type === "folder")
      return (
        <FolderIcon className="w-full h-full text-blue-500 fill-blue-500/20" />
      );

    const ext = item.name.split(".").pop()?.toLowerCase();
    switch (ext) {
      case "png":
      case "jpg":
      case "jpeg":
      case "gif":
        return <ImageIcon className="w-full h-full text-purple-500" />;
      case "mp4":
      case "mov":
        return <Video className="w-full h-full text-red-500" />;
      case "mp3":
      case "wav":
        return <Music className="w-full h-full text-yellow-500" />;
      case "txt":
      case "md":
        return <FileText className="w-full h-full text-gray-500" />;
      default:
        return <FileIcon className="w-full h-full text-gray-400" />;
    }
  };

  const formatSize = (bytes?: number) => {
    if (bytes === undefined) return "--";
    if (bytes === 0) return "0 B";
    const k = 1024;
    const sizes = ["B", "KB", "MB", "GB"];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + " " + sizes[i];
  };

  const formatDate = (timestamp?: number) => {
    if (!timestamp) return "--";
    return new Date(timestamp).toLocaleDateString();
  };

  // Styles based on state
  const isDropTarget = isOver && item.type === "folder" && !isDragging;

  const baseClasses = `
    group relative select-none rounded-lg border transition-all duration-200
    ${
      isSelected
        ? "bg-blue-50 border-blue-400 dark:bg-blue-900/20 dark:border-blue-700"
        : "bg-white border-transparent hover:bg-gray-50 dark:bg-gray-800 dark:hover:bg-gray-700/50"
    }
    ${isCut ? "opacity-50" : "opacity-100"}
    ${
      isDragging
        ? "shadow-xl ring-2 ring-blue-400 rotate-2 z-50 opacity-80 cursor-grabbing"
        : "cursor-pointer"
    }
    ${
      isDropTarget
        ? "ring-2 ring-green-400 bg-green-50 dark:bg-green-900/10 scale-105"
        : ""
    }
  `;

  if (viewMode === "grid") {
    return (
      <div
        ref={setNodeRef}
        style={style}
        {...attributes}
        {...listeners}
        className={`${baseClasses} p-4 flex flex-col items-center justify-between aspect-[4/5] sm:aspect-square shadow-sm hover:shadow-md`}
        onClick={handleClick}
        onDoubleClick={handleDoubleClick}
      >
        <div className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity flex items-center gap-1">
          {!isRenaming && (
            <>
              {canStar && (
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    onToggleStar(item.id);
                  }}
                  className={`p-1.5 rounded-full transition-colors ${
                    item.starred
                      ? "text-yellow-400 hover:bg-yellow-50 dark:hover:bg-yellow-900/20"
                      : "text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-700 hover:text-yellow-400"
                  }`}
                >
                  <Star
                    className={`w-4 h-4 ${item.starred ? "fill-current" : ""}`}
                  />
                </button>
              )}

              {canRename && (
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    onRename(item.id);
                  }}
                  className="p-1.5 rounded-full text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-700 hover:text-zinc-900 dark:hover:text-zinc-100 transition-colors"
                >
                  <Pencil className="w-4 h-4" />
                </button>
              )}

              {canDelete && (
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    onDelete(item.id);
                  }}
                  className="p-1.5 rounded-full text-zinc-400 hover:bg-red-50 dark:hover:bg-red-900/20 hover:text-red-500 transition-colors"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              )}
            </>
          )}
        </div>

        {/* Start Icon (Always visible if starred) */}
        {item.starred && !isSelected && (
          <div className="absolute top-2 left-2 text-yellow-500">
            <Star className="w-4 h-4 fill-current" />
          </div>
        )}

        <div className="flex-1 w-16 h-16 my-2 flex items-center justify-center pointer-events-none">
          {getIcon()}
        </div>

        <div className="w-full text-center mt-2 h-10 flex items-center justify-center">
          {isRenaming ? (
            <input
              ref={inputRef}
              type="text"
              value={renameValue}
              onChange={(e) => setRenameValue(e.target.value)}
              onKeyDown={handleKeyDown}
              onBlur={() => onRenameSubmit(item.id, renameValue)}
              onClick={(e) => e.stopPropagation()}
              className="w-full text-sm text-center bg-white border border-blue-500 rounded px-1 py-0.5 focus:outline-none dark:bg-gray-700"
            />
          ) : (
            <span
              className="text-sm font-medium text-gray-700 dark:text-gray-200 truncate w-full block"
              title={item.name}
            >
              {item.name}
            </span>
          )}
        </div>
        <div className="text-xs text-muted-foreground mt-1 hidden sm:block">
          {item.type === "folder"
            ? formatDate(item.updatedAt || item.createdAt)
            : formatSize(item.size)}
        </div>
      </div>
    );
  }

  // List View
  return (
    <div
      ref={setNodeRef}
      style={style}
      {...attributes}
      {...listeners}
      className={`${baseClasses} px-4 py-3 flex items-center space-x-4 mb-2 mx-1/2`}
      onClick={handleClick}
      onDoubleClick={handleDoubleClick}
    >
      <div className="w-8 h-8 flex-shrink-0">{getIcon()}</div>

      <div className="flex-1 min-w-0 flex items-center">
        {isRenaming ? (
          <input
            ref={inputRef}
            type="text"
            value={renameValue}
            onChange={(e) => setRenameValue(e.target.value)}
            onKeyDown={handleKeyDown}
            onBlur={() => onRenameSubmit(item.id, renameValue)}
            onClick={(e) => e.stopPropagation()}
            className="flex-1 text-sm bg-white border border-blue-500 rounded px-2 py-1 focus:outline-none dark:bg-gray-700"
          />
        ) : (
          <span
            className="text-sm font-medium text-gray-700 dark:text-gray-200 truncate"
            title={item.name}
          >
            {item.name}
          </span>
        )}
      </div>

      {/* List Columns */}
      <div className="w-24 text-xs text-gray-500 hidden md:block">
        {item.type === "folder" ? "--" : formatSize(item.size)}
      </div>
      <div className="w-32 text-xs text-gray-500 hidden lg:block">
        {formatDate(item.updatedAt || item.createdAt)}
      </div>

      {/* Actions */}
      <div className="opacity-0 group-hover:opacity-100 transition-opacity flex items-center gap-1">
        {canStar && (
          <button
            onClick={(e) => {
              e.stopPropagation();
              onToggleStar(item.id);
            }}
            className={`p-1.5 rounded-full transition-colors ${
              item.starred
                ? "text-yellow-400 hover:bg-yellow-50 dark:hover:bg-yellow-900/20"
                : "text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-700 hover:text-yellow-400"
            }`}
          >
            <Star className={`w-4 h-4 ${item.starred ? "fill-current" : ""}`} />
          </button>
        )}

        {canRename && (
          <button
            onClick={(e) => {
              e.stopPropagation();
              onRename(item.id);
            }}
            className="p-1.5 rounded-full text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-700 hover:text-zinc-900 dark:hover:text-zinc-100 transition-colors"
          >
            <Pencil className="w-4 h-4" />
          </button>
        )}

        {canDelete && (
          <button
            onClick={(e) => {
              e.stopPropagation();
              onDelete(item.id);
            }}
            className="p-1.5 rounded-full text-zinc-400 hover:bg-red-50 dark:hover:bg-red-900/20 hover:text-red-500 transition-colors"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        )}
      </div>
      {/* Star indicator for list view if not hovered but starred */}
      {item.starred && (
        <div className="absolute top-1/2 -translate-y-1/2 left-2 text-yellow-500 opacity-100 group-hover:opacity-0 -ml-1">
          <div className="bg-yellow-400 w-1.5 h-1.5 rounded-full"></div>
        </div>
      )}
    </div>
  );
}
