import { configureStore } from "@reduxjs/toolkit";
import fileSystemReducer from "./features/fileSystemSlice";
import uploadReducer from "./features/uploadSlice";
import authReducer from "./features/authSlice";

export const store = configureStore({
  reducer: {
    fileSystem: fileSystemReducer,
    upload: uploadReducer,
    auth: authReducer,
  },
  middleware: (getDefaultMiddleware) =>
    getDefaultMiddleware({
      serializableCheck: {
        // Ignore these action types
        ignoredActions: ["upload/addUploads"],
        // Ignore these field paths in all actions
        ignoredActionPaths: ["payload.files.file", "payload.file"],
        // Ignore these paths in the state
        ignoredPaths: ["upload.items.file"],
      },
    }),
});

export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;
