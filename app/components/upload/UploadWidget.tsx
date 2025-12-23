import React from "react";
import { useSelector, useDispatch } from "react-redux";
import { RootState } from "../../lib/store";
import {
  toggleWidget,
  cancelUpload,
  pauseUpload,
  resumeUpload,
  setConcurrencyLimit,
  UploadFile,
} from "../../lib/features/uploadSlice";
import {
  X,
  Minimize2,
  Maximize2,
  Play,
  Pause,
  AlertCircle,
  CheckCircle2,
  File as FileIcon,
  Settings2,
} from "lucide-react";
import { AppDispatch } from "../../lib/store";

export default function UploadWidget() {
  const dispatch = useDispatch<AppDispatch>();
  const { items, isWidgetOpen, concurrencyLimit } = useSelector(
    (state: RootState) => state.upload
  );
  const [showSettings, setShowSettings] = React.useState(false);

  if (items.length === 0) return null;

  const uploadingCount = items.filter((i) => i.status === "uploading").length;
  const pendingCount = items.filter((i) => i.status === "pending").length;
  const completedCount = items.filter((i) => i.status === "completed").length;

  const title =
    completedCount === items.length
      ? "Uploads complete"
      : `Uploading ${uploadingCount} items (${pendingCount} pending)`;

  if (!isWidgetOpen) {
    return (
      <div className="fixed bottom-6 right-8 z-50">
        <button
          onClick={() => dispatch(toggleWidget())}
          className="bg-zinc-900 text-white dark:bg-zinc-50 dark:text-black px-4 py-3 rounded-full shadow-xl flex items-center gap-3 hover:scale-105 transition-transform"
        >
          <div className="relative">
            <div className="absolute -top-1 -right-1 w-3 h-3 bg-green-500 rounded-full animate-pulse" />
            <Maximize2 className="w-5 h-5" />
          </div>
          <span className="font-medium text-sm">
            Uploads ({items.length - completedCount} left)
          </span>
        </button>
      </div>
    );
  }

  return (
    <div className="fixed bottom-6 right-8 w-96 bg-white dark:bg-zinc-900 rounded-xl shadow-2xl border border-zinc-200 dark:border-zinc-800 z-50 flex flex-col overflow-hidden animate-in slide-in-from-bottom-10 fade-in duration-300">
      {/* Header */}
      <div className="bg-zinc-900 text-white dark:bg-zinc-800 px-4 py-3 flex items-center justify-between">
        <h3 className="font-medium text-sm">{title}</h3>
        <div className="flex items-center gap-2">
          <button
            onClick={() => setShowSettings(!showSettings)}
            className={`p-1 hover:bg-white/10 rounded transition-colors ${
              showSettings ? "bg-white/20" : ""
            }`}
            title="Settings"
          >
            <Settings2 className="w-4 h-4" />
          </button>
          <button
            onClick={() => dispatch(toggleWidget())}
            className="p-1 hover:bg-white/10 rounded transition-colors"
          >
            <Minimize2 className="w-4 h-4" />
          </button>
          <button
            onClick={() => {
              // Determine logic: if all done, clear all. Else maybe minimize?
              // Usually X means close widget, effectively hiding it or clearing finished.
              // Let's hide it (toggle). User can explicitly clear items individually?
              dispatch(toggleWidget());
            }}
            className="p-1 hover:bg-white/10 rounded transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Settings Panel */}
      {showSettings && (
        <div className="bg-zinc-100 dark:bg-zinc-800/50 px-4 py-2 border-b border-zinc-200 dark:border-zinc-700 flex items-center justify-between text-xs">
          <span className="text-zinc-600 dark:text-zinc-400 font-medium">
            Concurrency Limit
          </span>
          <div className="flex items-center gap-2">
            <input
              type="range"
              min="1"
              max="5"
              step="1"
              value={concurrencyLimit}
              onChange={(e) =>
                dispatch(setConcurrencyLimit(parseInt(e.target.value)))
              }
              className="w-24 h-1 bg-zinc-300 rounded-lg appearance-none cursor-pointer dark:bg-zinc-600"
            />
            <span className="w-3 text-center font-mono">
              {concurrencyLimit}
            </span>
          </div>
        </div>
      )}

      {/* List */}
      <div className="overflow-y-auto max-h-80 p-2 space-y-2">
        {items.map((item) => (
          <UploadItem key={item.id} item={item} dispatch={dispatch} />
        ))}
      </div>
    </div>
  );
}

function UploadItem({
  item,
  dispatch,
}: {
  item: UploadFile;
  dispatch: AppDispatch;
}) {
  const isFinished =
    item.status === "completed" ||
    item.status === "error" ||
    item.status === "canceled";

  return (
    <div className="group flex items-center gap-3 p-3 bg-zinc-50 dark:bg-zinc-800/50 rounded-lg border border-transparent hover:border-zinc-200 dark:hover:border-zinc-700 transition-colors">
      <div className="h-10 w-10 flex items-center justify-center bg-zinc-100 dark:bg-zinc-800 rounded text-zinc-500">
        <FileIcon className="w-5 h-5" />
      </div>

      <div className="flex-1 min-w-0">
        <div className="flex items-center justify-between mb-1">
          <p
            className="text-sm font-medium truncate pr-2 dark:text-zinc-200"
            title={item.name}
          >
            {item.name}
          </p>
          <div className="flex items-center gap-1">
            {!isFinished && (
              <>
                {item.status === "uploading" && (
                  <button
                    onClick={() => dispatch(pauseUpload(item.id))}
                    className="p-1 hover:bg-zinc-200 dark:hover:bg-zinc-700 rounded text-zinc-500"
                    title="Pause"
                  >
                    <Pause className="w-3 h-3" />
                  </button>
                )}
                {(item.status === "paused" || item.status === "pending") && (
                  <button
                    onClick={() => dispatch(resumeUpload(item.id))}
                    className="p-1 hover:bg-zinc-200 dark:hover:bg-zinc-700 rounded text-zinc-500"
                    title="Resume"
                  >
                    <Play className="w-3 h-3" />
                  </button>
                )}
                <button
                  onClick={() => dispatch(cancelUpload(item.id))}
                  className="p-1 hover:bg-zinc-200 dark:hover:bg-zinc-700 rounded text-zinc-500"
                  title="Cancel"
                >
                  <X className="w-3 h-3" />
                </button>
              </>
            )}
            {item.status === "completed" && (
              <CheckCircle2 className="w-4 h-4 text-green-500" />
            )}
            {item.status === "error" && (
              <AlertCircle className="w-4 h-4 text-red-500" />
            )}
            {item.status === "canceled" && (
              <span className="text-xs text-zinc-400">Canceled</span>
            )}
          </div>
        </div>

        {/* Progress Bar */}
        <div className="w-full h-1 bg-zinc-200 dark:bg-zinc-700 rounded-full overflow-hidden">
          <div
            className={`h-full transition-all duration-300 ${
              item.status === "error"
                ? "bg-red-500"
                : item.status === "completed"
                ? "bg-green-500"
                : item.status === "paused"
                ? "bg-yellow-500"
                : "bg-blue-500"
            }`}
            style={{ width: `${item.progress}%` }}
          />
        </div>
        <div className="flex justify-between mt-1">
          <span className="text-[10px] text-zinc-500 uppercase font-semibold tracking-wider">
            {item.status}
          </span>
          <span className="text-[10px] text-zinc-500">
            {Math.round(item.progress)}%
          </span>
        </div>
      </div>
    </div>
  );
}
