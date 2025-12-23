import { useEffect, useRef } from "react";
import { useSelector, useDispatch } from "react-redux";
import { RootState, AppDispatch } from "../../lib/store";
import { updateProgress, setStatus } from "../../lib/features/uploadSlice";
import { addItem } from "../../lib/features/fileSystemSlice";
import UploadWidget from "./UploadWidget";

export default function UploadManager() {
  const dispatch = useDispatch<AppDispatch>();
  const { items, concurrencyLimit } = useSelector(
    (state: RootState) => state.upload
  );

  // Use a ref to access latest state inside intervals without re-creating them constantly
  const itemsRef = useRef(items);

  useEffect(() => {
    itemsRef.current = items;
  }, [items]);

  useEffect(() => {
    const TICK_RATE = 30; // ms

    const interval = setInterval(() => {
      const currentItems = itemsRef.current;

      // 1. Scheduler: Promote pending to uploading if under limit
      const uploading = currentItems.filter((i) => i.status === "uploading");
      const pending = currentItems.filter((i) => i.status === "pending");

      if (uploading.length < concurrencyLimit && pending.length > 0) {
        const slotsAvailable = concurrencyLimit - uploading.length;
        const toPromote = pending.slice(0, slotsAvailable);
        toPromote.forEach((item) => {
          dispatch(setStatus({ id: item.id, status: "uploading" }));
        });
      }

      // 2. Simulator: Advance progress for uploading items
      uploading.forEach((item) => {
        const bytesPerTick = item.simulationSpeed * (TICK_RATE / 1000);
        const size = Math.max(item.size, 1);
        const progressIncrement = (bytesPerTick / size) * 100;
        const newProgress = Math.min(item.progress + progressIncrement, 100);

        if (newProgress >= 100) {
          // Complete
          dispatch(updateProgress({ id: item.id, progress: 100 }));
          dispatch(setStatus({ id: item.id, status: "completed" }));

          // Read file content for previewing
          const reader = new FileReader();
          reader.onload = (e) => {
            const content = e.target?.result as string;
            dispatch(
              addItem({
                id: item.id,
                name: item.name,
                type: "file",
                size: item.size,
                createdAt: Date.now(),
                updatedAt: Date.now(),
                starred: false,
                parentId: item.targetParentId,
                content: content,
              })
            );
          };

          const isText = /\.(txt|js|ts|tsx|json|md|html|css|py|rs|go)$/i.test(
            item.name
          );
          if (isText) {
            reader.readAsText(item.file);
          } else {
            reader.readAsDataURL(item.file);
          }
        } else {
          dispatch(updateProgress({ id: item.id, progress: newProgress }));
        }
      });
    }, TICK_RATE);

    return () => clearInterval(interval);
  }, [dispatch, concurrencyLimit]);

  return <UploadWidget />;
}
