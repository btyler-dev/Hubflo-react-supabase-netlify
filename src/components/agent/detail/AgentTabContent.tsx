
import { ReactNode } from "react";
import { TabsContent } from "@/components/ui/tabs";

type AgentTabContentProps = {
  value: string;
  children: ReactNode;
  description?: string;
};

const AgentTabContent = ({ value, description, children }: AgentTabContentProps) => {
  return (
    <TabsContent value={value} className="mt-4 w-full">
      {description && (
        <p className="text-sm text-muted-foreground mb-4">
          {description}
        </p>
      )}
      {children}
    </TabsContent>
  );
};

export default AgentTabContent;
