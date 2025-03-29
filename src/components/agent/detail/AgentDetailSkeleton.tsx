
import MainLayout from "@/components/layout/MainLayout";
import { Spinner } from "@/components/ui/spinner";

const AgentDetailSkeleton = () => {
  return (
    <MainLayout>
      <div className="flex items-center justify-center h-64">
        <Spinner size="lg" className="text-muted-foreground" />
      </div>
    </MainLayout>
  );
};

export default AgentDetailSkeleton;
