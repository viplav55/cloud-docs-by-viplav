import Dexie, { Table } from "dexie";

export interface FileSystemItem {
  id: string;
  name: string;
  type: "file" | "folder";
  size?: number;
  createdAt: number;
  updatedAt?: number;
  starred?: boolean;
  parentId?: string | null;
  content?: string; // Stored as data URL or text
  // children is not stored in DB, strictly generated at runtime
}

export class DriveDatabase extends Dexie {
  items!: Table<FileSystemItem>;

  constructor() {
    super("DriveManagerDB");
    this.version(1).stores({
      items: "id, parentId, starred, type",
    });
  }
}

export const db = new DriveDatabase();
