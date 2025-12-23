import { createSlice, PayloadAction } from "@reduxjs/toolkit";

export interface UploadFile {
  id: string;
  file: File; // Non-serializable in Redux? Ideally we shouldn't store File objects in Redux if we want persistence, but for a runtime session it's often tolerated or we store metadata and keep the File in a separate context ref.
  // However, for this task, storing it here is the easiest path, acknowledging the serializability warning.
  // Alternatively, we use the slice for status/progress and a Ref in the Manager for the actual File objects.
  // Let's store metadata here and keep the file blob handling in the Manager to be Redux-pure?
  // No, to "simulate", we don't strictly need the blob content processed until the end.
  // Actually, we pass the File to the "Success" action.
  // We'll store it here but ignore serializability checks if needed, or just store the name/size and keep the File in the simulation runner.
  // For simplicity and "simulation", let's just store the name, size, type. The "File" object isn't strictly needed until "finish".
  // WAIT, the prompt says "Simulated file upload". Code usually needs the file to "upload" it.
  // Let's store the File object itself. Disable serializability check in store if needed.
  name: string;
  size: number;
  progress: number;
  status:
    | "pending"
    | "uploading"
    | "paused"
    | "completed"
    | "canceled"
    | "error";
  simulationSpeed: number; // Bytes per tick or similar
  targetParentId: string | null;
}

interface UploadState {
  items: UploadFile[];
  concurrencyLimit: number;
  isWidgetOpen: boolean;
}

const initialState: UploadState = {
  items: [],
  concurrencyLimit: 2,
  isWidgetOpen: false,
};

const uploadSlice = createSlice({
  name: "upload",
  initialState,
  reducers: {
    addUploads: (
      state,
      action: PayloadAction<{
        files: { id: string; name: string; size: number; file: File }[];
        targetParentId: string | null;
      }>
    ) => {
      const newItems = action.payload.files.map((f) => ({
        id: f.id,
        name: f.name,
        size: f.size,
        file: f.file, // Note: See thought above about serializability
        progress: 0,
        status: "pending" as const,
        simulationSpeed:
          Math.max(1024 * 1024, Math.floor(Math.random() * 5 * 1024 * 1024)) /
          10, // Random speed ~1-5MB/s divided by tick rate
        targetParentId: action.payload.targetParentId,
      }));
      state.items.push(...newItems);
      state.isWidgetOpen = true;
    },
    updateProgress: (
      state,
      action: PayloadAction<{ id: string; progress: number }>
    ) => {
      const item = state.items.find((i) => i.id === action.payload.id);
      if (item) {
        item.progress = action.payload.progress;
      }
    },
    setStatus: (
      state,
      action: PayloadAction<{ id: string; status: UploadFile["status"] }>
    ) => {
      const item = state.items.find((i) => i.id === action.payload.id);
      if (item) {
        item.status = action.payload.status;
        // If completed, ensure progress is 100
        if (action.payload.status === "completed") item.progress = 100;
      }
    },
    removeUpload: (state, action: PayloadAction<string>) => {
      state.items = state.items.filter((i) => i.id !== action.payload);
    },
    toggleWidget: (state) => {
      state.isWidgetOpen = !state.isWidgetOpen;
    },
    cancelUpload: (state, action: PayloadAction<string>) => {
      const item = state.items.find((i) => i.id === action.payload);
      if (item) {
        item.status = "canceled";
      }
    },
    pauseUpload: (state, action: PayloadAction<string>) => {
      const item = state.items.find((i) => i.id === action.payload);
      if (item && item.status === "uploading") {
        item.status = "paused";
      }
    },
    resumeUpload: (state, action: PayloadAction<string>) => {
      const item = state.items.find((i) => i.id === action.payload);
      if (item && item.status === "paused") {
        item.status = "pending"; // Put back to pending to be picked up by scheduler
      }
    },
    setConcurrencyLimit: (state, action: PayloadAction<number>) => {
      state.concurrencyLimit = Math.max(1, Math.min(action.payload, 10));
    },
  },
});

export const {
  addUploads,
  updateProgress,
  setStatus,
  removeUpload,
  toggleWidget,
  cancelUpload,
  pauseUpload,
  resumeUpload,
  setConcurrencyLimit,
} = uploadSlice.actions;

export default uploadSlice.reducer;
