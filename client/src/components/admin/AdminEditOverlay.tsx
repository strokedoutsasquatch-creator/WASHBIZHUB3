import { useState, useCallback } from "react";
import { useMutation } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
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
  Edit, Trash2, Eye, EyeOff, Star, StarOff, MoreVertical, 
  Copy, ExternalLink, Check, X, Loader2, GripVertical
} from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { useLocation } from "wouter";

interface AdminEditOverlayProps {
  children: React.ReactNode;
  itemId: string | number;
  itemType: "listing" | "blog" | "forum" | "equipment" | "course" | "vendor" | "template";
  editUrl?: string;
  isPublished?: boolean;
  isFeatured?: boolean;
  title?: string;
  onUpdate?: () => void;
  enableBulkSelect?: boolean;
  isSelected?: boolean;
  onSelectionChange?: (selected: boolean) => void;
  enableDrag?: boolean;
  className?: string;
}

const typeConfig = {
  listing: { 
    label: "Listing", 
    editPath: "/listing-form?edit=",
    apiPath: "/api/listings",
    queryKey: "/api/listings"
  },
  blog: { 
    label: "Post", 
    editPath: "/admin/blog/edit/",
    apiPath: "/api/blog",
    queryKey: "/api/blog"
  },
  forum: { 
    label: "Topic", 
    editPath: "/admin/forum?topic=",
    apiPath: "/api/forum/topics",
    queryKey: "/api/forum"
  },
  equipment: { 
    label: "Equipment", 
    editPath: "/list-equipment?edit=",
    apiPath: "/api/equipment",
    queryKey: "/api/equipment"
  },
  course: { 
    label: "Course", 
    editPath: "/admin/courses?edit=",
    apiPath: "/api/courses",
    queryKey: "/api/courses"
  },
  vendor: { 
    label: "Vendor", 
    editPath: "/admin/marketplace?vendor=",
    apiPath: "/api/vendors",
    queryKey: "/api/vendors"
  },
  template: { 
    label: "Template", 
    editPath: "/admin/resources?edit=",
    apiPath: "/api/templates",
    queryKey: "/api/templates"
  }
};

export function AdminEditOverlay({
  children,
  itemId,
  itemType,
  editUrl,
  isPublished = true,
  isFeatured = false,
  title,
  onUpdate,
  enableBulkSelect = false,
  isSelected = false,
  onSelectionChange,
  enableDrag = false,
  className = ""
}: AdminEditOverlayProps) {
  const { user, isAuthenticated } = useAuth();
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  const [isHovered, setIsHovered] = useState(false);

  const config = typeConfig[itemType];
  const finalEditUrl = editUrl || `${config.editPath}${itemId}`;

  const isAdmin = isAuthenticated && user?.isAdmin;

  const togglePublishMutation = useMutation({
    mutationFn: async () => {
      const response = await apiRequest("PATCH", `${config.apiPath}/${itemId}`, {
        published: !isPublished,
        status: !isPublished ? "published" : "draft"
      });
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [config.queryKey] });
      toast({
        title: isPublished ? "Unpublished" : "Published",
        description: `${config.label} has been ${isPublished ? "unpublished" : "published"}.`
      });
      onUpdate?.();
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive"
      });
    }
  });

  const toggleFeatureMutation = useMutation({
    mutationFn: async () => {
      const response = await apiRequest("PATCH", `${config.apiPath}/${itemId}`, {
        featured: !isFeatured
      });
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [config.queryKey] });
      toast({
        title: isFeatured ? "Unfeatured" : "Featured",
        description: `${config.label} has been ${isFeatured ? "removed from" : "added to"} featured.`
      });
      onUpdate?.();
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive"
      });
    }
  });

  const deleteMutation = useMutation({
    mutationFn: async () => {
      const response = await apiRequest("DELETE", `${config.apiPath}/${itemId}`);
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [config.queryKey] });
      toast({
        title: "Deleted",
        description: `${config.label} has been deleted.`
      });
      setShowDeleteDialog(false);
      onUpdate?.();
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive"
      });
    }
  });

  const duplicateMutation = useMutation({
    mutationFn: async () => {
      const response = await apiRequest("POST", `${config.apiPath}/${itemId}/duplicate`);
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [config.queryKey] });
      toast({
        title: "Duplicated",
        description: `${config.label} has been duplicated.`
      });
      onUpdate?.();
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive"
      });
    }
  });

  if (!isAdmin) {
    return <>{children}</>;
  }

  const isPending = togglePublishMutation.isPending || toggleFeatureMutation.isPending || 
                    deleteMutation.isPending || duplicateMutation.isPending;

  return (
    <>
      <div 
        className={`relative group/admin ${className}`}
        onMouseEnter={() => setIsHovered(true)}
        onMouseLeave={() => setIsHovered(false)}
        data-testid={`admin-overlay-${itemType}-${itemId}`}
      >
        {children}

        {/* Admin Overlay - appears on hover */}
        <div 
          className={`absolute inset-0 bg-black/40 backdrop-blur-[1px] transition-opacity duration-200 pointer-events-none z-10 ${
            isHovered ? "opacity-100" : "opacity-0"
          }`}
        />

        {/* Bulk Select Checkbox */}
        {enableBulkSelect && (
          <div 
            className={`absolute top-2 left-2 z-20 transition-opacity duration-200 ${
              isHovered || isSelected ? "opacity-100" : "opacity-0"
            }`}
          >
            <div className="bg-background/90 backdrop-blur rounded p-1">
              <Checkbox
                checked={isSelected}
                onCheckedChange={(checked) => onSelectionChange?.(!!checked)}
                data-testid={`checkbox-select-${itemType}-${itemId}`}
              />
            </div>
          </div>
        )}

        {/* Drag Handle */}
        {enableDrag && (
          <div 
            className={`absolute top-2 ${enableBulkSelect ? "left-10" : "left-2"} z-20 transition-opacity duration-200 cursor-grab ${
              isHovered ? "opacity-100" : "opacity-0"
            }`}
          >
            <div className="bg-background/90 backdrop-blur rounded p-1">
              <GripVertical className="w-4 h-4 text-muted-foreground" />
            </div>
          </div>
        )}

        {/* Status Badges */}
        <div 
          className={`absolute top-2 right-2 z-20 flex items-center gap-1 transition-opacity duration-200 ${
            isHovered ? "opacity-100" : "opacity-0"
          }`}
        >
          {!isPublished && (
            <Badge variant="secondary" className="bg-amber-500/90 text-white text-xs">
              Draft
            </Badge>
          )}
          {isFeatured && (
            <Badge variant="secondary" className="bg-accent/90 text-accent-foreground text-xs">
              <Star className="w-3 h-3 mr-1 fill-current" />
              Featured
            </Badge>
          )}
        </div>

        {/* Quick Action Buttons - Bottom */}
        <div 
          className={`absolute bottom-2 left-2 right-2 z-20 flex items-center justify-between gap-2 transition-all duration-200 ${
            isHovered ? "opacity-100 translate-y-0" : "opacity-0 translate-y-2"
          }`}
        >
          {/* Primary Actions */}
          <div className="flex items-center gap-1">
            <Button
              size="sm"
              variant="secondary"
              className="h-8 bg-background/90 backdrop-blur hover:bg-background"
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                setLocation(finalEditUrl);
              }}
              disabled={isPending}
              data-testid={`button-edit-${itemType}-${itemId}`}
            >
              <Edit className="w-3.5 h-3.5 mr-1" />
              Edit
            </Button>

            <Button
              size="sm"
              variant="secondary"
              className={`h-8 bg-background/90 backdrop-blur hover:bg-background ${
                isPublished ? "" : "text-green-600"
              }`}
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                togglePublishMutation.mutate();
              }}
              disabled={isPending}
              data-testid={`button-publish-${itemType}-${itemId}`}
            >
              {togglePublishMutation.isPending ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : isPublished ? (
                <>
                  <EyeOff className="w-3.5 h-3.5 mr-1" />
                  Unpublish
                </>
              ) : (
                <>
                  <Eye className="w-3.5 h-3.5 mr-1" />
                  Publish
                </>
              )}
            </Button>
          </div>

          {/* More Actions Dropdown */}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                size="icon"
                variant="secondary"
                className="h-8 w-8 bg-background/90 backdrop-blur hover:bg-background"
                onClick={(e) => e.stopPropagation()}
                data-testid={`button-more-${itemType}-${itemId}`}
              >
                <MoreVertical className="w-4 h-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-48">
              <DropdownMenuItem
                onClick={(e) => {
                  e.stopPropagation();
                  toggleFeatureMutation.mutate();
                }}
                disabled={isPending}
              >
                {isFeatured ? (
                  <>
                    <StarOff className="w-4 h-4 mr-2" />
                    Remove Featured
                  </>
                ) : (
                  <>
                    <Star className="w-4 h-4 mr-2" />
                    Mark Featured
                  </>
                )}
              </DropdownMenuItem>
              
              <DropdownMenuItem
                onClick={(e) => {
                  e.stopPropagation();
                  duplicateMutation.mutate();
                }}
                disabled={isPending}
              >
                <Copy className="w-4 h-4 mr-2" />
                Duplicate
              </DropdownMenuItem>

              <DropdownMenuItem
                onClick={(e) => {
                  e.stopPropagation();
                  window.open(`/${itemType}/${itemId}`, "_blank");
                }}
              >
                <ExternalLink className="w-4 h-4 mr-2" />
                View Live
              </DropdownMenuItem>

              <DropdownMenuSeparator />

              <DropdownMenuItem
                onClick={(e) => {
                  e.stopPropagation();
                  setShowDeleteDialog(true);
                }}
                className="text-destructive focus:text-destructive"
                disabled={isPending}
              >
                <Trash2 className="w-4 h-4 mr-2" />
                Delete
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>

      {/* Delete Confirmation Dialog */}
      <AlertDialog open={showDeleteDialog} onOpenChange={setShowDeleteDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete {config.label}?</AlertDialogTitle>
            <AlertDialogDescription>
              {title ? (
                <>Are you sure you want to delete "<strong>{title}</strong>"? This action cannot be undone.</>
              ) : (
                <>Are you sure you want to delete this {config.label.toLowerCase()}? This action cannot be undone.</>
              )}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deleteMutation.isPending}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => deleteMutation.mutate()}
              disabled={deleteMutation.isPending}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {deleteMutation.isPending ? (
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
              ) : (
                <Trash2 className="w-4 h-4 mr-2" />
              )}
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}

export default AdminEditOverlay;
