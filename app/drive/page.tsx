"use client";

import { useState, useEffect, useCallback, useMemo } from "react";
import { useRouter } from "next/navigation";
import { useSelector, useDispatch } from "react-redux";
import { RootState, AppDispatch } from "../lib/store";
import {
  initializeFileSystem,
  addItem,
  renameItem,
  deleteItem,
  toggleStarItem,
  moveItem,
  pasteItems,
  FileSystemItemWithChildren,
} from "../lib/features/fileSystemSlice";
import { addUploads } from "../lib/features/uploadSlice";
import UploadManager from "../components/upload/UploadManager";
import {
  DndContext,
  DragEndEvent,
  useSensor,
  useSensors,
  PointerSensor,
  closestCenter,
} from "@dnd-kit/core";

import dynamic from "next/dynamic";

import Sidebar, { FilterType } from "../components/layout/Sidebar";
import TopBar from "../components/layout/TopBar";
import FileGrid from "../components/file-manager/FileGrid";
const PreviewModal = dynamic(
  () => import("../components/file-manager/PreviewModal"),
  {
    ssr: false,
  }
);
import { FileSystemItem } from "../lib/db";
import { TreeUtils } from "../lib/treeUtils";

// Re-export type for compatibility if needed, but preferably use shared type
export type { FileSystemItem } from "../lib/db";

export type SortField = "name" | "size" | "date";
export type SortOrder = "asc" | "desc";

export default function DrivePage() {
  const [viewMode, setViewMode] = useState<"grid" | "list">("grid");
  const [activeFilter, setActiveFilter] = useState<FilterType>("all");
  const [currentFolderId, setCurrentFolderId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [debouncedSearchQuery, setDebouncedSearchQuery] = useState("");
  const [sortField, setSortField] = useState<SortField>("name");
  const [sortOrder, setSortOrder] = useState<SortOrder>("asc");
  const [previewItem, setPreviewItem] =
    useState<FileSystemItemWithChildren | null>(null);

  // Debounce Search
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearchQuery(searchQuery);
    }, 300);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  // Selection & Clipboard
  const [selectedItemIds, setSelectedItemIds] = useState<Set<string>>(
    new Set()
  );
  const [lastSelectedId, setLastSelectedId] = useState<string | null>(null);
  const [clipboard, setClipboard] = useState<{
    ids: string[];
    operation: "copy" | "cut";
  } | null>(null);

  // Renaming & Creating
  const [renamingId, setRenamingId] = useState<string | null>(null);
  const [isCreatingFolder, setIsCreatingFolder] = useState(false);

  const dispatch = useDispatch<AppDispatch>();
  const { items, status } = useSelector((state: RootState) => state.fileSystem);
  const { user, isAuthenticated } = useSelector(
    (state: RootState) => state.auth
  );
  const router = useRouter();

  useEffect(() => {
    // Basic protection: if not authenticated and we are on the client, redirect
    if (!isAuthenticated && typeof window !== "undefined") {
      router.push("/");
    }
  }, [isAuthenticated, router]);

  const canModify = user?.role === "owner" || user?.role === "editor";
  const canDelete = user?.role === "owner";

  useEffect(() => {
    if (status === "idle") {
      dispatch(initializeFileSystem());
    }
  }, [status, dispatch]);

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: {
        distance: 8,
      },
    })
  );

  const handleDragEnd = (event: DragEndEvent) => {
    // Only Owners and Editors can move files
    if (!canModify) return;

    const { active, over } = event;

    if (!over) return;

    if (active.id !== over.id) {
      // active.id is the dragged item ID
      // over.id is the target folder ID (if dropped on a folder)

      // Check if we dropped ON a folder.
      // In our setup, droppable IDs are always folder IDs.
      const droppedItemId = active.id as string;
      const targetFolderId = over.id as string;

      // Dispatch move
      const isValid = TreeUtils.isValidMove(
        items,
        droppedItemId,
        targetFolderId
      );

      if (isValid) {
        dispatch(moveItem({ id: droppedItemId, newParentId: targetFolderId }));
      } else {
        console.warn(
          "Invalid move: Cannot move folder into itself or its children."
        );
      }
    }
  };

  const { filteredFiles, filteredFolders } = useMemo(() => {
    let filteredFiles: FileSystemItemWithChildren[] = [];
    let filteredFolders: FileSystemItemWithChildren[] = [];

    if (activeFilter === "all") {
      let currentFolderChildren = items;
      if (currentFolderId) {
        const currentFolder = TreeUtils.findNode(items, currentFolderId);
        currentFolderChildren = currentFolder?.children || [];
      }
      filteredFiles = currentFolderChildren.filter((i) => i.type === "file");
      filteredFolders = currentFolderChildren.filter(
        (i) => i.type === "folder"
      );
    } else if (debouncedSearchQuery.trim()) {
      const allItems = TreeUtils.search(items, () => true);
      const query = debouncedSearchQuery.toLowerCase();
      const matches = allItems.filter((item) =>
        item.name.toLowerCase().includes(query)
      );
      filteredFiles = matches.filter((i) => i.type === "file");
      filteredFolders = matches.filter((i) => i.type === "folder");
    } else {
      const allItems = TreeUtils.search(items, () => true);
      switch (activeFilter) {
        case "documents":
          filteredFiles = allItems.filter(
            (f) =>
              f.type === "file" && /\.(pdf|txt|docx|xlsx|pptx)$/i.test(f.name)
          );
          break;
        case "images":
          filteredFiles = allItems.filter(
            (f) =>
              f.type === "file" &&
              /\.(png|jpg|jpeg|gif|svg|webp)$/i.test(f.name)
          );
          break;
        case "starred":
          filteredFiles = allItems.filter(
            (f) => f.type === "file" && f.starred
          );
          filteredFolders = allItems.filter(
            (f) => f.type === "folder" && f.starred
          );
          break;
        case "recent":
          filteredFiles = allItems
            .filter((f) => f.type === "file")
            .sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0))
            .slice(0, 5);
          break;
      }
    }

    // Sorting logic
    const sortItems = (items: FileSystemItemWithChildren[]) => {
      return [...items].sort((a, b) => {
        let comparison = 0;
        if (sortField === "name") {
          comparison = a.name.localeCompare(b.name);
        } else if (sortField === "size") {
          comparison = (a.size || 0) - (b.size || 0);
        } else if (sortField === "date") {
          const dateA = a.updatedAt || a.createdAt || 0;
          const dateB = b.updatedAt || b.createdAt || 0;
          comparison = dateA - dateB;
        }
        return sortOrder === "asc" ? comparison : -comparison;
      });
    };

    return {
      filteredFiles: sortItems(filteredFiles),
      filteredFolders: sortItems(filteredFolders),
    };
  }, [
    activeFilter,
    currentFolderId,
    debouncedSearchQuery,
    items,
    sortField,
    sortOrder,
  ]);

  const handleUpload = (file: File) => {
    // Dispatch to Upload Manager instead of direct DB add
    dispatch(
      addUploads({
        files: [
          {
            id: Math.random().toString(36).substr(2, 9),
            name: file.name,
            size: file.size,
            file: file,
          },
        ],
        targetParentId: currentFolderId,
      })
    );
  };

  const handleCreateFolder = () => {
    setIsCreatingFolder(true);
  };

  const handleCreateFolderCommit = (name: string) => {
    if (name.trim()) {
      const newFolder: FileSystemItem = {
        id: Math.random().toString(36).substr(2, 9),
        name: name.trim(),
        type: "folder",
        createdAt: Date.now(),
        updatedAt: Date.now(),
        starred: false,
        parentId: currentFolderId,
      };
      dispatch(addItem(newFolder));
    }
    setIsCreatingFolder(false);
  };

  const handleCreateFolderCancel = () => {
    setIsCreatingFolder(false);
  };

  const handleRename = useCallback((id: string) => {
    setRenamingId(id);
  }, []);

  const handleRenameCommit = (id: string, newName: string) => {
    if (newName.trim()) {
      dispatch(renameItem({ id, newName: newName.trim() }));
    }
    setRenamingId(null);
  };

  const handleRenameCancel = () => {
    setRenamingId(null);
  };

  const handleDelete = (id: string) => {
    if (!canDelete) {
      alert("Only owners can delete items.");
      return;
    }
    if (window.confirm("Are you sure you want to delete this item?")) {
      dispatch(deleteItem(id));
      if (selectedItemIds.has(id)) {
        const newSelected = new Set(selectedItemIds);
        newSelected.delete(id);
        setSelectedItemIds(newSelected);
      }
    }
  };

  const handleDeleteSelected = useCallback(() => {
    if (selectedItemIds.size === 0) return;
    if (
      window.confirm(
        `Are you sure you want to delete ${selectedItemIds.size} items?`
      )
    ) {
      selectedItemIds.forEach((id) => {
        dispatch(deleteItem(id));
      });
      setSelectedItemIds(new Set());
    }
  }, [selectedItemIds, dispatch]);

  const handleToggleStar = (id: string) => {
    dispatch(toggleStarItem(id));
  };

  // Selection Logic
  const handleSelectItem = (
    id: string,
    event: React.MouseEvent | React.KeyboardEvent
  ) => {
    const isMultiSelect =
      (event as React.MouseEvent).ctrlKey ||
      (event as React.MouseEvent).metaKey;
    const isRangeSelect = (event as React.MouseEvent).shiftKey;

    if (isRangeSelect && lastSelectedId) {
      const allVisible = [...filteredFolders, ...filteredFiles];
      const idx1 = allVisible.findIndex((i) => i.id === lastSelectedId);
      const idx2 = allVisible.findIndex((i) => i.id === id);

      if (idx1 !== -1 && idx2 !== -1) {
        const start = Math.min(idx1, idx2);
        const end = Math.max(idx1, idx2);
        const rangeIds = allVisible.slice(start, end + 1).map((i) => i.id);

        const newSet = new Set(selectedItemIds); // Keep existing if Ctrl also held? usually Shift means "extend selection from anchor".
        // Standard behavior: Shift+Click extends from 'lastSelectedId'.
        // Often clears previous selection unless Ctrl used.
        // Let's adopt: Shift adds range.
        rangeIds.forEach((rid) => newSet.add(rid));
        setSelectedItemIds(newSet);
      }
    } else if (isMultiSelect) {
      const newSet = new Set(selectedItemIds);
      if (newSet.has(id)) {
        newSet.delete(id);
      } else {
        newSet.add(id);
      }
      setSelectedItemIds(newSet);
      setLastSelectedId(id);
    } else {
      // Single select
      setSelectedItemIds(new Set([id]));
      setLastSelectedId(id);
    }
  };

  const clearSelection = useCallback(() => {
    setSelectedItemIds(new Set());
    setLastSelectedId(null);
  }, []);

  // Global Keyboard Shortcuts
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Check if input/textarea is focused
      if (
        document.activeElement?.tagName === "INPUT" ||
        document.activeElement?.tagName === "TEXTAREA"
      ) {
        return;
      }

      if (e.key === "Delete") {
        if (selectedItemIds.size > 0) {
          handleDeleteSelected();
        }
      } else if (e.key === "F2") {
        if (selectedItemIds.size === 1) {
          handleRename(Array.from(selectedItemIds)[0]);
        }
      } else if (e.key === "Escape") {
        clearSelection();
      } else if ((e.ctrlKey || e.metaKey) && e.key === "x") {
        // Cut
        if (selectedItemIds.size > 0) {
          e.preventDefault();
          setClipboard({
            ids: Array.from(selectedItemIds),
            operation: "cut",
          });
          // Optional: Show toast "Cut to clipboard"
        }
      } else if ((e.ctrlKey || e.metaKey) && e.key === "c") {
        // Copy
        if (selectedItemIds.size > 0) {
          e.preventDefault();
          setClipboard({
            ids: Array.from(selectedItemIds),
            operation: "copy",
          });
          // Optional: Show toast "Copied to clipboard"
        }
      } else if ((e.ctrlKey || e.metaKey) && e.key === "v") {
        // Paste
        if (clipboard && clipboard.ids.length > 0) {
          e.preventDefault();

          if (clipboard.operation === "cut") {
            // Move items
            clipboard.ids.forEach((id) => {
              dispatch(moveItem({ id, newParentId: currentFolderId }));
            });
            setClipboard(null);
            clearSelection();
          } else {
            // Copy items
            dispatch(
              pasteItems({
                sourceItemIds: clipboard.ids,
                targetParentId: currentFolderId,
              })
            );
          }
          // Optional: Show toast "Pasted"
        }
      } else if ((e.ctrlKey || e.metaKey) && e.key === "a") {
        e.preventDefault();
        // Select all visible
        const allIds = [...filteredFolders, ...filteredFiles].map((i) => i.id);
        setSelectedItemIds(new Set(allIds));
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [
    selectedItemIds,
    clipboard,
    currentFolderId,
    items,
    viewMode,
    filteredFiles,
    filteredFolders,
    handleDeleteSelected,
    handleRename,
    clearSelection,
    dispatch,
  ]); // Dependencies important for getFilteredData if used inside

  const handleNavigate = (folderId: string) => {
    setCurrentFolderId(folderId);
    setActiveFilter("all");
    setSearchQuery(""); // Clear search on navigation
  };

  const handlePreview = (item: FileSystemItemWithChildren) => {
    setPreviewItem(item);
  };

  const currentFolder = currentFolderId
    ? TreeUtils.findNode(items, currentFolderId)
    : null;

  if (status === "loading") {
    return (
      <div className="flex h-screen items-center justify-center text-muted-foreground">
        Loading Drive...
      </div>
    );
  }

  return (
    <div className="flex h-screen" onClick={clearSelection}>
      <Sidebar
        activeFilter={activeFilter}
        onFilterChange={(filter) => {
          setActiveFilter(filter);
          setCurrentFolderId(null);
        }}
        items={items}
        currentFolderId={currentFolderId}
        onNavigate={handleNavigate}
      />

      <div className="flex flex-col flex-1">
        <TopBar
          view={viewMode}
          setView={setViewMode}
          onUpload={handleUpload}
          onCreateFolder={handleCreateFolder}
          searchQuery={searchQuery}
          onSearch={setSearchQuery}
          canUpload={canModify}
          canCreateFolder={canModify}
          sortField={sortField}
          setSortField={setSortField}
          sortOrder={sortOrder}
          setSortOrder={setSortOrder}
        />

        {activeFilter === "all" && !debouncedSearchQuery && currentFolderId && (
          <div className="px-8 pt-4 flex items-center text-sm text-muted-foreground">
            <button
              onClick={() => setCurrentFolderId(null)}
              className="hover:text-foreground"
            >
              My Drive
            </button>
            <span className="mx-2">/</span>
            <span className="font-semibold text-foreground">
              {currentFolder?.name}
            </span>
          </div>
        )}

        {debouncedSearchQuery && (
          <div className="px-8 pt-4 flex items-center text-sm text-muted-foreground">
            <span className="font-semibold text-foreground">
              Search Results for &quot;{debouncedSearchQuery}&quot;
            </span>
          </div>
        )}

        <DndContext
          sensors={sensors}
          collisionDetection={closestCenter}
          onDragEnd={handleDragEnd}
        >
          <FileGrid
            viewMode={viewMode}
            files={filteredFiles}
            folders={filteredFolders}
            onRename={handleRename}
            onDelete={handleDelete}
            onNavigate={handleNavigate}
            onToggleStar={handleToggleStar}
            selectedItemIds={selectedItemIds}
            onSelect={handleSelectItem}
            onPreview={handlePreview}
            cutItemIds={
              clipboard?.operation === "cut"
                ? new Set(clipboard.ids)
                : new Set()
            }
            renamingId={renamingId}
            isCreatingFolder={isCreatingFolder}
            onRenameSubmit={handleRenameCommit}
            onRenameCancel={handleRenameCancel}
            onCreateFolderSubmit={handleCreateFolderCommit}
            onCreateFolderCancel={handleCreateFolderCancel}
            // Pass role capabilities for context menu/actions
            canRename={canModify}
            canDelete={canDelete}
            canStar={canModify}
          />
        </DndContext>
        <UploadManager />
        <PreviewModal item={previewItem} onClose={() => setPreviewItem(null)} />
      </div>
    </div>
  );
}
