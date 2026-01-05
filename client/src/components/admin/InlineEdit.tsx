import { useState, useRef, useEffect } from "react";
import { useMutation } from "@tanstack/react-query";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Check, X, Loader2, Pencil } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";

interface InlineEditProps {
  value: string;
  itemId: string | number;
  itemType: "listing" | "blog" | "forum" | "equipment" | "course" | "vendor";
  field: string;
  apiPath?: string;
  queryKey?: string;
  multiline?: boolean;
  className?: string;
  displayClassName?: string;
  placeholder?: string;
  onUpdate?: () => void;
  maxLength?: number;
  as?: "h1" | "h2" | "h3" | "h4" | "p" | "span";
}

const typeConfig = {
  listing: { apiPath: "/api/listings", queryKey: "/api/listings" },
  blog: { apiPath: "/api/blog", queryKey: "/api/blog" },
  forum: { apiPath: "/api/forum/topics", queryKey: "/api/forum" },
  equipment: { apiPath: "/api/equipment", queryKey: "/api/equipment" },
  course: { apiPath: "/api/courses", queryKey: "/api/courses" },
  vendor: { apiPath: "/api/vendors", queryKey: "/api/vendors" },
};

export function InlineEdit({
  value,
  itemId,
  itemType,
  field,
  apiPath,
  queryKey,
  multiline = false,
  className = "",
  displayClassName = "",
  placeholder = "Click to edit...",
  onUpdate,
  maxLength,
  as: Component = "span",
}: InlineEditProps) {
  const { user, isAuthenticated } = useAuth();
  const { toast } = useToast();
  const [isEditing, setIsEditing] = useState(false);
  const [editValue, setEditValue] = useState(value);
  const [isHovered, setIsHovered] = useState(false);
  const inputRef = useRef<HTMLInputElement | HTMLTextAreaElement>(null);

  const config = typeConfig[itemType];
  const finalApiPath = apiPath || config.apiPath;
  const finalQueryKey = queryKey || config.queryKey;

  const isAdmin = isAuthenticated && user?.isAdmin;

  useEffect(() => {
    setEditValue(value);
  }, [value]);

  useEffect(() => {
    if (isEditing && inputRef.current) {
      inputRef.current.focus();
      inputRef.current.select();
    }
  }, [isEditing]);

  const saveMutation = useMutation({
    mutationFn: async (newValue: string) => {
      const response = await apiRequest("PATCH", `${finalApiPath}/${itemId}`, {
        [field]: newValue,
      });
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [finalQueryKey] });
      setIsEditing(false);
      toast({
        title: "Saved",
        description: `${field} updated successfully.`,
      });
      onUpdate?.();
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const handleSave = () => {
    if (editValue !== value) {
      saveMutation.mutate(editValue);
    } else {
      setIsEditing(false);
    }
  };

  const handleCancel = () => {
    setEditValue(value);
    setIsEditing(false);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !multiline) {
      e.preventDefault();
      handleSave();
    }
    if (e.key === "Escape") {
      handleCancel();
    }
  };

  if (!isAdmin) {
    return (
      <Component className={cn(displayClassName, className)}>
        {value || placeholder}
      </Component>
    );
  }

  if (isEditing) {
    return (
      <div className={cn("flex items-center gap-1", className)}>
        {multiline ? (
          <Textarea
            ref={inputRef as React.RefObject<HTMLTextAreaElement>}
            value={editValue}
            onChange={(e) => setEditValue(e.target.value)}
            onKeyDown={handleKeyDown}
            maxLength={maxLength}
            className="min-h-[60px] text-sm"
            disabled={saveMutation.isPending}
          />
        ) : (
          <Input
            ref={inputRef as React.RefObject<HTMLInputElement>}
            value={editValue}
            onChange={(e) => setEditValue(e.target.value)}
            onKeyDown={handleKeyDown}
            maxLength={maxLength}
            className="h-8 text-sm"
            disabled={saveMutation.isPending}
          />
        )}
        <div className="flex gap-0.5">
          <Button
            size="icon"
            variant="ghost"
            className="h-7 w-7 text-green-600 hover:text-green-700 hover:bg-green-50"
            onClick={handleSave}
            disabled={saveMutation.isPending}
          >
            {saveMutation.isPending ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Check className="w-3.5 h-3.5" />
            )}
          </Button>
          <Button
            size="icon"
            variant="ghost"
            className="h-7 w-7 text-muted-foreground hover:text-foreground"
            onClick={handleCancel}
            disabled={saveMutation.isPending}
          >
            <X className="w-3.5 h-3.5" />
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div
      className={cn(
        "group/inline-edit relative inline-flex items-center gap-1 cursor-pointer rounded px-1 -mx-1 transition-colors",
        "hover:bg-accent/50",
        className
      )}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      onClick={() => setIsEditing(true)}
      data-testid={`inline-edit-${itemType}-${itemId}-${field}`}
    >
      <Component className={displayClassName}>
        {value || <span className="text-muted-foreground italic">{placeholder}</span>}
      </Component>
      <Pencil
        className={cn(
          "w-3 h-3 text-muted-foreground transition-opacity flex-shrink-0",
          isHovered ? "opacity-100" : "opacity-0"
        )}
      />
    </div>
  );
}

export default InlineEdit;
