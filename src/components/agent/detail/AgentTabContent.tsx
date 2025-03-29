
import { ReactNode } from "react";
import { TabsContent } from "@/components/ui/tabs";

type AgentTabContentProps = {
  value: string;
  isFullWidth?: boolean;
  children: ReactNode;
  description?: string;
};

const AgentTabContent = ({ value, isFullWidth = false, description, children }: AgentTabContentProps) => {
  return (
    <TabsContent value={value} className={`mt-4 ${value === "preview" ? "w-full" : (isFullWidth ? "w-full" : "max-w-3xl")}`}>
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
