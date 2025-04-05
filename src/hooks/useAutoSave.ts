
import { useState, useEffect, useRef } from "react";
import { useToast } from "@/hooks/use-toast";

interface UseAutoSaveOptions {
  onSave: () => Promise<boolean | void>;
  debounceMs?: number;
  successMessage?: string;
  errorMessage?: string;
}

export function useAutoSave({
  onSave,
  debounceMs = 2000,
  successMessage = "Changes saved automatically",
  errorMessage = "Failed to save changes automatically",
}: UseAutoSaveOptions) {
  const [isSaving, setIsSaving] = useState(false);
  const [isDirty, setIsDirty] = useState(false);
  const { toast } = useToast();
  const saveTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const lastSaveAttemptRef = useRef<number>(0);
  const savePromiseRef = useRef<Promise<boolean | void> | null>(null);

  // Mark the form as dirty
  const setDirty = () => {
    setIsDirty(true);
  };

  // Cancel any pending auto-save operation
  const cancelSave = () => {
    if (saveTimeoutRef.current) {
      clearTimeout(saveTimeoutRef.current);
      saveTimeoutRef.current = null;
    }
    setIsDirty(false);
  };

  // Handle the save action
  const handleSave = async () => {
    // Don't save if we're already saving or if the form isn't dirty
    if (isSaving || !isDirty) return;
    
    // Record when we started this save attempt
    const saveAttemptTime = Date.now();
    lastSaveAttemptRef.current = saveAttemptTime;
    
    setIsSaving(true);
    try {
      savePromiseRef.current = onSave();
      const result = await savePromiseRef.current;
      
      // Only show success and reset dirty if this is the latest save attempt
      if (saveAttemptTime === lastSaveAttemptRef.current) {
        toast({
          title: successMessage,
          duration: 2000,
        });
        setIsDirty(false);
      }
    } catch (error) {
      // Only show error if this is the latest save attempt
      if (saveAttemptTime === lastSaveAttemptRef.current) {
        toast({
          variant: "destructive",
          title: errorMessage,
          description: error instanceof Error ? error.message : "An unexpected error occurred",
        });
      }
    } finally {
      // Only reset saving state if this is the latest save attempt
      if (saveAttemptTime === lastSaveAttemptRef.current) {
        savePromiseRef.current = null;
        setIsSaving(false);
      }
    }
  };

  // Auto-save when form becomes dirty
  useEffect(() => {
    if (isDirty) {
      // Clear any existing timeout
      if (saveTimeoutRef.current) {
        clearTimeout(saveTimeoutRef.current);
      }
      
      // Set a new timeout to save after the debounce period
      saveTimeoutRef.current = setTimeout(() => {
        handleSave();
      }, debounceMs);
    }
    
    return () => {
      // Clean up the timeout on unmount
      if (saveTimeoutRef.current) {
        clearTimeout(saveTimeoutRef.current);
      }
    };
  }, [isDirty, debounceMs]);

  return {
    isSaving,
    isDirty,
    setDirty,
    handleSave,
    cancelSave,
  };
}
