import { FileSystemItemWithChildren } from "../../lib/features/fileSystemSlice";
import FileItem from "./FileItem";

interface FileGridProps {
  viewMode: "grid" | "list";
  files: FileSystemItemWithChildren[];
  folders: FileSystemItemWithChildren[];
  onRename: (id: string) => void;
  onDelete: (id: string) => void;
  onNavigate: (folderId: string) => void;
  onToggleStar: (id: string) => void;
  selectedItemIds: Set<string>;
  onSelect: (id: string, event: React.MouseEvent | React.KeyboardEvent) => void;
  cutItemIds: Set<string>;
  renamingId: string | null;
  isCreatingFolder: boolean;
  onRenameSubmit: (id: string, newName: string) => void;
  onRenameCancel: () => void;
  onPreview: (item: FileSystemItemWithChildren) => void;
  onCreateFolderSubmit: (name: string) => void;
  onCreateFolderCancel: () => void;
  canRename?: boolean;
  canDelete?: boolean;
  canStar?: boolean;
}

export default function FileGrid({
  viewMode,
  files,
  folders,
  onRename,
  onDelete,
  onNavigate,
  onToggleStar,
  selectedItemIds,
  onSelect,
  cutItemIds,
  renamingId,
  isCreatingFolder,
  onRenameSubmit,
  onRenameCancel,
  onPreview,
  onCreateFolderSubmit,
  onCreateFolderCancel,
  canRename = true,
  canDelete = true,
  canStar = true,
}: FileGridProps) {
  const containerClasses =
    viewMode === "grid"
      ? "grid grid-cols-2 gap-4 p-8 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6"
      : "flex flex-col gap-1 p-4";

  return (
    <div
      className={`flex-1 overflow-auto ${containerClasses}`}
      onClick={(e) => e.stopPropagation()}
    >
      {/* Folders Section */}
      {folders.length > 0 && viewMode === "grid" && (
        <div className="col-span-full mb-2">
          <h3 className="font-medium text-sm text-muted-foreground mb-4">
            Folders
          </h3>
        </div>
      )}

      {folders.map((folder) => (
        <FileItem
          key={folder.id}
          item={folder}
          viewMode={viewMode}
          isSelected={selectedItemIds.has(folder.id)}
          isCut={cutItemIds.has(folder.id)}
          isRenaming={renamingId === folder.id}
          onSelect={onSelect}
          onNavigate={onNavigate}
          onRename={onRename}
          onDelete={onDelete}
          onToggleStar={onToggleStar}
          onRenameSubmit={onRenameSubmit}
          onRenameCancel={onRenameCancel}
          onPreview={onPreview}
          canRename={canRename}
          canDelete={canDelete}
          canStar={canStar}
        />
      ))}

      {/* Creating New Folder Item */}
      {isCreatingFolder && (
        <FileItem
          item={{
            id: "temp-folder-creation",
            name: "New Folder",
            type: "folder",
            createdAt: 0,
            updatedAt: 0,
            size: 0,
            starred: false,
            parentId: null, // Placeholder
          }}
          viewMode={viewMode}
          isSelected={false}
          isCut={false}
          isRenaming={true} // Force rename mode for creation
          isCreating={true} // Flag to indicate creation mode
          onSelect={() => {}}
          onNavigate={() => {}}
          onRename={() => {}}
          onDelete={() => onCreateFolderCancel()}
          onToggleStar={() => {}}
          // Redirect callback to create handlers for this specific fake item
          onRenameSubmit={(_: string, name: string) =>
            onCreateFolderSubmit(name)
          }
          onRenameCancel={onCreateFolderCancel}
          onPreview={() => {}}
        />
      )}

      {/* Files Section */}
      {(folders.length > 0 || isCreatingFolder) &&
        viewMode === "grid" &&
        files.length > 0 && (
          <div className="col-span-full mt-6 mb-2">
            <h3 className="font-medium text-sm text-muted-foreground mb-4">
              Files
            </h3>
          </div>
        )}

      {files.map((file) => (
        <FileItem
          key={file.id}
          item={file}
          viewMode={viewMode}
          isSelected={selectedItemIds.has(file.id)}
          isCut={cutItemIds.has(file.id)}
          isRenaming={renamingId === file.id}
          onSelect={onSelect}
          onNavigate={onNavigate}
          onRename={onRename}
          onDelete={onDelete}
          onToggleStar={onToggleStar}
          onRenameSubmit={onRenameSubmit}
          onRenameCancel={onRenameCancel}
          onPreview={onPreview}
        />
      ))}

      {files.length === 0 && folders.length === 0 && !isCreatingFolder && (
        <div className="col-span-full flex flex-col items-center justify-center h-64 text-muted-foreground">
          <p>No files found</p>
        </div>
      )}
    </div>
  );
}
