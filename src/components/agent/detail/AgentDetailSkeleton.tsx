
import { Loader2 } from "lucide-react";
import MainLayout from "@/components/layout/MainLayout";

const AgentDetailSkeleton = () => {
  return (
    <MainLayout>
      <div className="flex items-center justify-center h-64">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    </MainLayout>
  );
};

export default AgentDetailSkeleton;
