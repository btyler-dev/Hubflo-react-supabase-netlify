import { Loader2 } from "lucide-react";

export const SplashScreen = () => {
  return (
    <div className="fixed inset-0 flex items-center justify-center bg-background">
      <div className="flex flex-col items-center gap-4">
        <div className="flex items-center justify-center h-20 w-20 rounded-full bg-gradient-to-r from-amber-400 to-yellow-500">
          <Loader2 className="h-10 w-10 animate-spin text-white" />
        </div>
        <p className="text-lg font-medium text-muted-foreground">Loading...</p>
      </div>
    </div>
  );
}; 