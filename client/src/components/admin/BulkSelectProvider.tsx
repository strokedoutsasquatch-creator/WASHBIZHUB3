import { createContext, useContext, useState, useCallback, ReactNode } from "react";
import { useMutation } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { 
  Trash2, Eye, EyeOff, Star, StarOff, ChevronDown, 
  Loader2, CheckSquare, Square, X
} from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";

interface BulkSelectContextType {
  selectedIds: Set<string>;
  isSelecting: boolean;
  toggleSelection: (id: string) => void;
  selectAll: (ids: string[]) => void;
  clearSelection: () => void;
  isSelected: (id: string) => boolean;
  startSelecting: () => void;
  stopSelecting: () => void;
}

const BulkSelectContext = createContext<BulkSelectContextType | null>(null);

export function useBulkSelect() {
  const context = useContext(BulkSelectContext);
  if (!context) {
    throw new Error("useBulkSelect must be used within a BulkSelectProvider");
  }
  return context;
}

interface BulkSelectProviderProps {
  children: ReactNode;
  itemType: "listing" | "blog" | "forum" | "equipment" | "course" | "vendor" | "template";
  allItemIds?: string[];
}

const typeConfig = {
  listing: { apiPath: "/api/listings", queryKey: "/api/listings", label: "listings" },
  blog: { apiPath: "/api/blog", queryKey: "/api/blog", label: "posts" },
  forum: { apiPath: "/api/forum/topics", queryKey: "/api/forum", label: "topics" },
  equipment: { apiPath: "/api/equipment", queryKey: "/api/equipment", label: "equipment" },
  course: { apiPath: "/api/courses", queryKey: "/api/courses", label: "courses" },
  vendor: { apiPath: "/api/vendors", queryKey: "/api/vendors", label: "vendors" },
  template: { apiPath: "/api/templates", queryKey: "/api/templates", label: "templates" },
};

export function BulkSelectProvider({ children, itemType, allItemIds = [] }: BulkSelectProviderProps) {
  const { user, isAuthenticated } = useAuth();
  const { toast } = useToast();
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [isSelecting, setIsSelecting] = useState(false);
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);

  const config = typeConfig[itemType];
  const isAdmin = isAuthenticated && user?.isAdmin;

  const toggleSelection = useCallback((id: string) => {
    setSelectedIds(prev => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  }, []);

  const selectAll = useCallback((ids: string[]) => {
    setSelectedIds(new Set(ids));
  }, []);

  const clearSelection = useCallback(() => {
    setSelectedIds(new Set());
  }, []);

  const isSelected = useCallback((id: string) => {
    return selectedIds.has(id);
  }, [selectedIds]);

  const startSelecting = useCallback(() => {
    setIsSelecting(true);
  }, []);

  const stopSelecting = useCallback(() => {
    setIsSelecting(false);
    clearSelection();
  }, [clearSelection]);

  const bulkPublishMutation = useMutation({
    mutationFn: async (publish: boolean) => {
      const promises = Array.from(selectedIds).map(id =>
        apiRequest("PATCH", `${config.apiPath}/${id}`, {
          published: publish,
          status: publish ? "published" : "draft"
        })
      );
      return Promise.all(promises);
    },
    onSuccess: (_, publish) => {
      queryClient.invalidateQueries({ queryKey: [config.queryKey] });
      toast({
        title: publish ? "Published" : "Unpublished",
        description: `${selectedIds.size} ${config.label} ${publish ? "published" : "unpublished"}.`
      });
      clearSelection();
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive"
      });
    }
  });

  const bulkFeatureMutation = useMutation({
    mutationFn: async (featured: boolean) => {
      const promises = Array.from(selectedIds).map(id =>
        apiRequest("PATCH", `${config.apiPath}/${id}`, { featured })
      );
      return Promise.all(promises);
    },
    onSuccess: (_, featured) => {
      queryClient.invalidateQueries({ queryKey: [config.queryKey] });
      toast({
        title: featured ? "Featured" : "Unfeatured",
        description: `${selectedIds.size} ${config.label} ${featured ? "featured" : "unfeatured"}.`
      });
      clearSelection();
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive"
      });
    }
  });

  const bulkDeleteMutation = useMutation({
    mutationFn: async () => {
      const promises = Array.from(selectedIds).map(id =>
        apiRequest("DELETE", `${config.apiPath}/${id}`)
      );
      return Promise.all(promises);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [config.queryKey] });
      toast({
        title: "Deleted",
        description: `${selectedIds.size} ${config.label} deleted.`
      });
      clearSelection();
      setShowDeleteDialog(false);
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive"
      });
    }
  });

  const isPending = bulkPublishMutation.isPending || bulkFeatureMutation.isPending || bulkDeleteMutation.isPending;

  if (!isAdmin) {
    return <>{children}</>;
  }

  return (
    <BulkSelectContext.Provider
      value={{
        selectedIds,
        isSelecting,
        toggleSelection,
        selectAll,
        clearSelection,
        isSelected,
        startSelecting,
        stopSelecting
      }}
    >
      {children}

      {/* Bulk Actions Toolbar - Fixed at bottom when items selected */}
      {selectedIds.size > 0 && (
        <div className="fixed bottom-4 left-1/2 -translate-x-1/2 z-50 bg-background border rounded-lg shadow-lg p-3 flex items-center gap-3">
          <div className="flex items-center gap-2">
            <Checkbox
              checked={selectedIds.size === allItemIds.length && allItemIds.length > 0}
              onCheckedChange={(checked) => {
                if (checked) {
                  selectAll(allItemIds);
                } else {
                  clearSelection();
                }
              }}
              data-testid="checkbox-select-all"
            />
            <span className="text-sm font-medium">
              {selectedIds.size} selected
            </span>
          </div>

          <div className="h-6 w-px bg-border" />

          <div className="flex items-center gap-1">
            <Button
              size="sm"
              variant="ghost"
              onClick={() => bulkPublishMutation.mutate(true)}
              disabled={isPending}
              data-testid="button-bulk-publish"
            >
              {bulkPublishMutation.isPending ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Eye className="w-4 h-4 mr-1" />
              )}
              Publish
            </Button>

            <Button
              size="sm"
              variant="ghost"
              onClick={() => bulkPublishMutation.mutate(false)}
              disabled={isPending}
              data-testid="button-bulk-unpublish"
            >
              <EyeOff className="w-4 h-4 mr-1" />
              Unpublish
            </Button>

            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button size="sm" variant="ghost" disabled={isPending}>
                  More
                  <ChevronDown className="w-4 h-4 ml-1" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent>
                <DropdownMenuItem onClick={() => bulkFeatureMutation.mutate(true)}>
                  <Star className="w-4 h-4 mr-2" />
                  Mark Featured
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => bulkFeatureMutation.mutate(false)}>
                  <StarOff className="w-4 h-4 mr-2" />
                  Remove Featured
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem 
                  onClick={() => setShowDeleteDialog(true)}
                  className="text-destructive focus:text-destructive"
                >
                  <Trash2 className="w-4 h-4 mr-2" />
                  Delete Selected
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>

          <div className="h-6 w-px bg-border" />

          <Button
            size="icon"
            variant="ghost"
            onClick={clearSelection}
            className="h-8 w-8"
            data-testid="button-clear-selection"
          >
            <X className="w-4 h-4" />
          </Button>
        </div>
      )}

      {/* Bulk Delete Confirmation */}
      <AlertDialog open={showDeleteDialog} onOpenChange={setShowDeleteDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete {selectedIds.size} {config.label}?</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete {selectedIds.size} {config.label}? This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={bulkDeleteMutation.isPending}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => bulkDeleteMutation.mutate()}
              disabled={bulkDeleteMutation.isPending}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {bulkDeleteMutation.isPending ? (
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
              ) : (
                <Trash2 className="w-4 h-4 mr-2" />
              )}
              Delete All
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </BulkSelectContext.Provider>
  );
}

export default BulkSelectProvider;
