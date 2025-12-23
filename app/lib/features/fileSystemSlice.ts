import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";
import { db, FileSystemItem } from "../db";
import { TreeUtils } from "../treeUtils";
import { RootState } from "../store"; // We might need RootState for getState, but let's see if we can infer or ignore for now. Actually usually we cast getState().

// Helper to build tree from flat list
const buildTree = (items: FileSystemItem[]): FileSystemItemWithChildren[] => {
  const itemMap = new Map<string, FileSystemItemWithChildren>();
  const roots: FileSystemItemWithChildren[] = [];

  // Create nodes
  items.forEach((item) => {
    itemMap.set(item.id, { ...item, children: [] });
  });

  // Connect nodes
  items.forEach((item) => {
    const node = itemMap.get(item.id)!;
    if (item.parentId && itemMap.has(item.parentId)) {
      itemMap.get(item.parentId)!.children!.push(node);
    } else {
      roots.push(node);
    }
  });

  return roots;
};

// Interface for State (Tree Structure)
export interface FileSystemItemWithChildren extends FileSystemItem {
  children?: FileSystemItemWithChildren[];
}

interface FileSystemState {
  items: FileSystemItemWithChildren[];
  status: "idle" | "loading" | "succeeded" | "failed";
  error: string | null;
}

const initialState: FileSystemState = {
  items: [],
  status: "idle",
  error: null,
};

// Thunks
export const initializeFileSystem = createAsyncThunk(
  "fileSystem/initialize",
  async () => {
    const allItems = await db.items.toArray();

    // Seed default data if empty (Optional, but preserving user experience)
    if (allItems.length === 0) {
      const MOCK_TIMESTAMP = 1703200000000;
      const defaults: FileSystemItem[] = [
        {
          id: "1",
          name: "Designs",
          type: "folder",
          createdAt: MOCK_TIMESTAMP,
          starred: true,
          parentId: null,
        },
        // ... (Simpler to just load empty or let the user upload. Let's load the user's previous mock data as defaults for improved UX)
        {
          id: "5",
          name: "Logo.png",
          type: "file",
          size: 1024 * 500,
          createdAt: MOCK_TIMESTAMP,
          parentId: "1",
        },
        {
          id: "6",
          name: "Mockups",
          type: "folder",
          createdAt: MOCK_TIMESTAMP,
          parentId: "1",
        },
        {
          id: "2",
          name: "Invoices",
          type: "folder",
          createdAt: MOCK_TIMESTAMP,
          parentId: null,
        },
        {
          id: "3",
          name: "Projects",
          type: "folder",
          createdAt: MOCK_TIMESTAMP,
          starred: true,
          parentId: null,
        },
        {
          id: "4",
          name: "Assets",
          type: "folder",
          createdAt: MOCK_TIMESTAMP,
          parentId: null,
        },
        {
          id: "7",
          name: "resume.pdf",
          type: "file",
          size: 1024 * 1024 * 1.2,
          createdAt: MOCK_TIMESTAMP,
          starred: true,
          parentId: null,
        },
        {
          id: "8",
          name: "photo.png",
          type: "file",
          size: 1024 * 2048,
          createdAt: MOCK_TIMESTAMP,
          parentId: null,
        },
        {
          id: "9",
          name: "notes.txt",
          type: "file",
          size: 1024 * 10,
          createdAt: MOCK_TIMESTAMP,
          parentId: null,
        },
        {
          id: "10",
          name: "budget_2024.xlsx",
          type: "file",
          size: 1024 * 25,
          createdAt: MOCK_TIMESTAMP,
          starred: true,
          parentId: null,
        },
        {
          id: "11",
          name: "presentation.pptx",
          type: "file",
          size: 1024 * 5000,
          createdAt: MOCK_TIMESTAMP,
          parentId: null,
        },
      ];
      await db.items.bulkAdd(defaults);
      return buildTree(defaults);
    }

    return buildTree(allItems);
  }
);

export const addItem = createAsyncThunk(
  "fileSystem/addItem",
  async (item: FileSystemItem) => {
    await db.items.add(item);
    return item;
  }
);

export const renameItem = createAsyncThunk(
  "fileSystem/renameItem",
  async ({ id, newName }: { id: string; newName: string }) => {
    await db.items.update(id, { name: newName, updatedAt: Date.now() });
    return { id, newName };
  }
);

export const toggleStarItem = createAsyncThunk(
  "fileSystem/toggleStar",
  async (id: string) => {
    const item = await db.items.get(id);
    if (item) {
      const newStarred = !item.starred;
      await db.items.update(id, { starred: newStarred });
      return { id, starred: newStarred };
    }
    throw new Error("Item not found");
  }
);

// Helper for recursive delete
const getAllDescendantIds = async (id: string): Promise<string[]> => {
  const children = await db.items.where("parentId").equals(id).toArray();
  let ids = children.map((c) => c.id);
  for (const child of children) {
    if (child.type === "folder") {
      const grandChildrenIds = await getAllDescendantIds(child.id);
      ids = [...ids, ...grandChildrenIds];
    }
  }
  return ids;
};

export const deleteItem = createAsyncThunk(
  "fileSystem/deleteItem",
  async (id: string) => {
    const idsToDelete = [id, ...(await getAllDescendantIds(id))];
    await db.items.bulkDelete(idsToDelete);
    return id; // We only need the root ID deleted to update the tree UI primarily, or trigger a re-fetch
  }
);

export const moveItem = createAsyncThunk(
  "fileSystem/moveItem",
  async (
    { id, newParentId }: { id: string; newParentId: string | null },
    { getState }
  ) => {
    // 1. Validation check
    const state = getState() as RootState;
    // In a real app we'd define RootState properly.
    // Assuming state.fileSystem.items holds the tree.
    const fileSystemItems = state.fileSystem.items;

    if (!TreeUtils.isValidMove(fileSystemItems, id, newParentId)) {
      throw new Error("Invalid move operation: Cycle detected or same parent.");
    }

    // 2. Update Dexie/DB
    await db.items.update(id, { parentId: newParentId, updatedAt: Date.now() });
    return { id, newParentId };
  }
);

export const pasteItems = createAsyncThunk(
  "fileSystem/pasteItems",
  async (
    {
      sourceItemIds,
      targetParentId,
    }: { sourceItemIds: string[]; targetParentId: string | null },
    { getState }
  ) => {
    // We need to fetch all items to be copied, including children of folders.
    // 1. Identify all items to copy (roots + descendants)
    const allItemsToCopy: FileSystemItem[] = [];
    const idMap = new Map<string, string>(); // oldId -> newId

    const processItem = async (itemId: string, isRoot: boolean) => {
      const item = await db.items.get(itemId);
      if (!item) return;

      // Create new ID
      const newId = Math.random().toString(36).substr(2, 9);
      idMap.set(itemId, newId);

      allItemsToCopy.push(item);

      if (item.type === "folder") {
        const children = await db.items
          .where("parentId")
          .equals(itemId)
          .toArray();
        for (const child of children) {
          await processItem(child.id, false);
        }
      }
    };

    for (const id of sourceItemIds) {
      await processItem(id, true);
    }

    // 2. Prepare new items with updated IDs and ParentIDs
    const newItems: FileSystemItem[] = allItemsToCopy.map((item) => {
      const newId = idMap.get(item.id)!;
      let newParentId = item.parentId;

      // If parent is also being copied, point to new parent ID
      if (item.parentId && idMap.has(item.parentId)) {
        newParentId = idMap.get(item.parentId)!;
      } else if (sourceItemIds.includes(item.id)) {
        // If this is one of the root items being pasted, reparent it to target
        newParentId = targetParentId;
      }

      // Handle naming collision / "Copy" suffix
      // Only for the root items being pasted, check if we need to rename (basic check)
      // For simplicity, if we are pasting into the SAME parent as the original, append " Copy"
      // But here item.parentId is the OLD parent.
      let newName = item.name;
      if (sourceItemIds.includes(item.id)) {
        // Check if we are pasting into the same folder the item came from
        if (item.parentId === targetParentId) {
          newName = `${item.name} - Copy`;
        }
      }

      return {
        ...item,
        id: newId,
        parentId: newParentId,
        name: newName,
        createdAt: Date.now(),
        updatedAt: Date.now(),
      };
    });

    // 3. Bulk Add
    await db.items.bulkAdd(newItems);

    return newItems;
  }
);

const fileSystemSlice = createSlice({
  name: "fileSystem",
  initialState,
  reducers: {},
  extraReducers: (builder) => {
    builder
      // Initialize
      .addCase(initializeFileSystem.pending, (state) => {
        state.status = "loading";
      })
      .addCase(initializeFileSystem.fulfilled, (state, action) => {
        state.status = "succeeded";
        state.items = action.payload;
      })
      .addCase(initializeFileSystem.rejected, (state, action) => {
        state.status = "failed";
        state.error = action.error.message || "Failed to load";
      })
      // Add Item
      .addCase(addItem.fulfilled, (state, action) => {
        const newItem: FileSystemItemWithChildren = {
          ...action.payload,
          children: [],
        };
        // Recursive inserter
        const insert = (items: FileSystemItemWithChildren[]): boolean => {
          // If parent is null, add to root
          if (!newItem.parentId) {
            items.unshift(newItem);
            return true;
          }
          // Try to find parent
          for (const item of items) {
            if (item.id === newItem.parentId) {
              item.children = [newItem, ...(item.children || [])];
              return true;
            }
            if (item.children && insert(item.children)) return true;
          }
          return false;
        };
        // If not found in tree (might be separate state issue), we just attempt insert
        if (!insert(state.items) && !newItem.parentId) {
          state.items.unshift(newItem);
        }
      })
      // Rename
      .addCase(renameItem.fulfilled, (state, action) => {
        const { id, newName } = action.payload;
        const update = (items: FileSystemItemWithChildren[]) => {
          for (const item of items) {
            if (item.id === id) {
              item.name = newName;
              item.updatedAt = Date.now();
              return;
            }
            if (item.children) update(item.children);
          }
        };
        update(state.items);
      })
      // Toggle Star
      .addCase(toggleStarItem.fulfilled, (state, action) => {
        const { id, starred } = action.payload;
        const update = (items: FileSystemItemWithChildren[]) => {
          for (const item of items) {
            if (item.id === id) {
              item.starred = starred;
              return;
            }
            if (item.children) update(item.children);
          }
        };
        update(state.items);
      })
      // Delete
      .addCase(deleteItem.fulfilled, (state, action) => {
        const id = action.payload;
        const remove = (
          items: FileSystemItemWithChildren[]
        ): FileSystemItemWithChildren[] => {
          return items.filter((i) => {
            if (i.id === id) return false;
            if (i.children) {
              i.children = remove(i.children);
            }
            return true;
          });
        };
        state.items = remove(state.items);
      })
      // Move Item
      .addCase(moveItem.fulfilled, (state, action) => {
        const { id, newParentId } = action.payload;

        // Helper to find and remove node
        let movedNode: FileSystemItemWithChildren | null = null;

        // Remove from old location
        // We have to be careful not to mutate state.items in place if we return a new array
        // effectively replacing the state. Toolkit uses Immer, so we can mutate.
        // But the recursive function above returns a new array for the children.
        // Let's do a strict DFS to find/remove to be safe with Immer.

        const findAndRemove = (list: FileSystemItemWithChildren[]) => {
          for (let i = 0; i < list.length; i++) {
            if (list[i].id === id) {
              movedNode = list[i];
              list.splice(i, 1);
              return true;
            }
            if (list[i].children && findAndRemove(list[i].children!)) {
              return true;
            }
          }
          return false;
        };

        findAndRemove(state.items);

        if (movedNode) {
          // Explicitly assert it's an object to avoid spread error, though FileSystemItemWithChildren is an object type.
          // The issue might be related to Immer's proxy wrapping.
          // Let's manually reconstruct if needed, or just casting.
          const nodeToInsert: FileSystemItemWithChildren = {
            ...(movedNode as FileSystemItemWithChildren),
            parentId: newParentId,
          };

          // Insert into new location
          if (newParentId === null) {
            state.items.push(nodeToInsert);
          } else {
            const insertNode = (list: FileSystemItemWithChildren[]) => {
              for (const item of list) {
                if (item.id === newParentId) {
                  if (!item.children) item.children = [];
                  item.children.push(nodeToInsert);
                  return true;
                }
                if (item.children && insertNode(item.children)) return true;
              }
              return false;
            };
            insertNode(state.items);
          }
        }
      })
      // Paste Items
      .addCase(pasteItems.fulfilled, (state, action) => {
        const newItems = action.payload;
        let pending = [...newItems];
        let lastPendingCount = -1;

        // Iteratively insert items into the tree.
        // We do this because a child might be processed before its parent.
        while (pending.length > 0 && pending.length !== lastPendingCount) {
          lastPendingCount = pending.length;
          const nextPending: typeof newItems = [];

          for (const newItem of pending) {
            const newItemWithChildren: FileSystemItemWithChildren = {
              ...newItem,
              children: [],
            };

            const insert = (items: FileSystemItemWithChildren[]): boolean => {
              // If root interaction
              if (
                !newItem.parentId ||
                (newItem.parentId &&
                  !state.items.find((i) => i.id === newItem.parentId) && // Parent not in root (simplified check)
                  !items.find((i) => i.id === newItem.parentId)) // Checking standard items array
              ) {
                // This check is insufficient for deep trees.
                // Correct logic:
                // If parentId is null, it is root.
                if (!newItem.parentId) {
                  items.unshift(newItemWithChildren);
                  return true;
                }
              }

              // Standard recursive search for parent
              for (const item of items) {
                if (item.id === newItem.parentId) {
                  if (!item.children) item.children = [];
                  item.children.push(newItemWithChildren);
                  return true;
                }
                if (item.children && insert(item.children)) return true;
              }
              return false;
            };

            // If insert succeeds, great. If not, it means parent not found yet.
            // Special case: if parentId is null, insert should catch it.
            // But my insert function has a logic flaw above.
            // Let's rely on the simpler logic:

            const tryInsert = (
              items: FileSystemItemWithChildren[]
            ): boolean => {
              if (!newItem.parentId) {
                items.push(newItemWithChildren);
                return true;
              }
              for (const item of items) {
                if (item.id === newItem.parentId) {
                  if (!item.children) item.children = [];
                  item.children.push(newItemWithChildren);
                  return true;
                }
                if (item.children && tryInsert(item.children)) return true;
              }
              return false;
            };

            if (tryInsert(state.items)) {
              // injected
            } else {
              nextPending.push(newItem);
            }
          }
          pending = nextPending;
        }
      });
  },
});

export default fileSystemSlice.reducer;
