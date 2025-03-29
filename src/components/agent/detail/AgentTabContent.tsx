
import { ReactNode } from "react";
import { TabsContent } from "@/components/ui/tabs";

type AgentTabContentProps = {
  value: string;
  children: ReactNode;
  description?: string;
  fullHeight?: boolean;
};

const AgentTabContent = ({ value, description, children, fullHeight }: AgentTabContentProps) => {
  return (
    <TabsContent value={value} className={`mt-4 w-full ${fullHeight ? 'h-full' : ''}`}>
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
