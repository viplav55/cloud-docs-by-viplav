import {
  Search,
  Plus,
  Upload,
  Bell,
  Settings,
  User,
  LogOut,
  Shield,
  ArrowUp,
  ArrowDown,
} from "lucide-react";
import ViewToggle from "../file-manager/ViewToggle";
import React, { useState, useRef, useEffect } from "react";
import { useSelector, useDispatch } from "react-redux";
import { RootState } from "../../lib/store";
import { setRole, logout, UserRole } from "../../lib/features/authSlice";
import { AppDispatch } from "../../lib/store";
import { useRouter } from "next/navigation";
import { SortField, SortOrder } from "../../drive/page";

interface TopBarProps {
  view: "grid" | "list";
  setView: (view: "grid" | "list") => void;
  onUpload: (file: File) => void;
  onCreateFolder: () => void;
  searchQuery: string;
  onSearch: (query: string) => void;
  canUpload?: boolean;
  canCreateFolder?: boolean;
  sortField: SortField;
  setSortField: (field: SortField) => void;
  sortOrder: SortOrder;
  setSortOrder: (order: SortOrder) => void;
}

export default function TopBar({
  view,
  setView,
  onUpload,
  onCreateFolder,
  searchQuery,
  onSearch,
  canUpload = true,
  canCreateFolder = true,
  sortField,
  setSortField,
  sortOrder,
  setSortOrder,
}: TopBarProps) {
  const dispatch = useDispatch<AppDispatch>();
  const router = useRouter();
  const { user } = useSelector((state: RootState) => state.auth);
  const [showProfileMenu, setShowProfileMenu] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setShowProfileMenu(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleLogout = () => {
    dispatch(logout());
    router.push("/");
  };

  return (
    <div className="flex items-center justify-between bg-background/80 backdrop-blur-md border-b border-border sticky top-0 z-10 px-6 py-3">
      <div className="relative group">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground group-focus-within:text-primary transition-colors" />
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => onSearch(e.target.value)}
          placeholder="Search files, folders..."
          className="pl-10 pr-4 py-2 w-72 bg-secondary/50 border border-transparent focus:bg-background focus:border-ring focus:ring-2 focus:ring-ring/20 rounded-full text-sm outline-none transition-all placeholder:text-muted-foreground"
        />
      </div>

      <div className="flex items-center gap-2">
        <div className="flex gap-2">
          {canCreateFolder && (
            <button
              onClick={onCreateFolder}
              className="flex items-center gap-2 px-4 py-2 bg-zinc-100 text-zinc-900 rounded-lg hover:bg-zinc-200 transition-colors font-medium text-sm dark:bg-zinc-800 dark:text-zinc-100"
            >
              <Plus className="w-4 h-4" />
              New Folder
            </button>
          )}

          {canUpload && (
            <button className="flex items-center gap-2 px-4 py-2 bg-zinc-900 text-white rounded-lg hover:bg-zinc-800 transition-colors font-medium text-sm dark:bg-zinc-50 dark:text-black hover:scale-105 active:scale-95 duration-200 shadow-sm relative">
              <Upload className="w-4 h-4" />
              <label htmlFor="file-upload" className="cursor-pointer">
                Upload
              </label>
              <input
                id="file-upload"
                type="file"
                className="hidden"
                onChange={(e) => {
                  if (e.target.files && e.target.files[0]) {
                    onUpload(e.target.files[0]);
                  }
                }}
              />
            </button>
          )}
        </div>

        <div className="h-6 w-px bg-border mx-1" />

        <div className="flex items-center gap-1 bg-secondary/50 rounded-lg p-1">
          <select
            value={sortField}
            onChange={(e) => setSortField(e.target.value as SortField)}
            className="bg-black text-white text-xs font-medium outline-none px-2 cursor-pointer h-7"
          >
            <option value="name">Name</option>
            <option value="size">Size</option>
            <option value="date">Date</option>
          </select>
          <button
            onClick={() => setSortOrder(sortOrder === "asc" ? "desc" : "asc")}
            className="p-1 hover:bg-background rounded transition-colors"
            title={sortOrder === "asc" ? "Sort Ascending" : "Sort Descending"}
          >
            {sortOrder === "asc" ? (
              <ArrowUp className="w-3.5 h-3.5" />
            ) : (
              <ArrowDown className="w-3.5 h-3.5" />
            )}
          </button>
        </div>

        <div className="h-6 w-px bg-border mx-1" />

        <ViewToggle view={view} setView={setView} />

        <div className="flex items-center gap-2 ml-1 relative" ref={menuRef}>
          <IconButton icon={<Bell className="w-5 h-5" />} />
          <IconButton icon={<Settings className="w-5 h-5" />} />
          <div
            onClick={() => setShowProfileMenu(!showProfileMenu)}
            className="ml-2 w-8 h-8 rounded-full bg-gradient-to-tr from-primary to-purple-500 p-[2px] cursor-pointer hover:scale-105 active:scale-95 transition-all shadow-sm flex items-center justify-center overflow-hidden"
          >
            <div className="w-full h-full rounded-full bg-background flex items-center justify-center">
              <User className="w-4 h-4 text-primary" />
            </div>
          </div>

          {/* Profile Dropdown */}
          {showProfileMenu && user && (
            <div className="absolute top-full right-0 mt-3 w-64 bg-white dark:bg-zinc-900 rounded-xl shadow-2xl border border-border overflow-hidden animate-in fade-in zoom-in duration-200 z-50">
              <div className="p-4 border-b border-border bg-zinc-50/50 dark:bg-zinc-800/50">
                <p className="text-sm font-semibold truncate">{user.name}</p>
                <p className="text-xs text-muted-foreground truncate">
                  {user.email}
                </p>
              </div>

              <div className="p-2 pt-3">
                <div className="px-3 py-1 flex items-center justify-between">
                  <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider">
                    Access Role
                  </span>
                  <Shield className="w-3 h-3 text-primary" />
                </div>

                <div className="p-1 space-y-1">
                  {(["owner", "editor", "viewer"] as UserRole[]).map((r) => (
                    <button
                      key={r}
                      onClick={() => {
                        dispatch(setRole(r));
                        setShowProfileMenu(false);
                      }}
                      className={`w-full flex items-center justify-between px-3 py-2 rounded-lg text-sm transition-colors ${
                        user.role === r
                          ? "bg-primary/10 text-primary font-medium"
                          : "hover:bg-zinc-100 dark:hover:bg-zinc-800 text-zinc-600 dark:text-zinc-400"
                      }`}
                    >
                      <span className="capitalize">{r}</span>
                      {user.role === r && (
                        <div className="w-1.5 h-1.5 rounded-full bg-primary" />
                      )}
                    </button>
                  ))}
                </div>
              </div>

              <div className="p-2 border-t border-border bg-zinc-50/50 dark:bg-zinc-800/50">
                <button
                  onClick={handleLogout}
                  className="w-full flex items-center gap-2 px-3 py-2 text-sm text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-lg transition-colors font-medium"
                >
                  <LogOut className="w-4 h-4" />
                  Logout
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function IconButton({ icon }: { icon: React.ReactNode }) {
  return (
    <button className="p-2 text-muted-foreground hover:bg-secondary hover:text-foreground rounded-full transition-colors">
      {icon}
    </button>
  );
}
