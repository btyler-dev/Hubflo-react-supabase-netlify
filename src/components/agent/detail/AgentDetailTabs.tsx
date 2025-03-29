
import { TabsList, TabsTrigger } from "@/components/ui/tabs";

type AgentDetailTabsProps = {
  activeTab: string;
};

const AgentDetailTabs = ({ activeTab }: AgentDetailTabsProps) => {
  return (
    <TabsList className="w-full h-auto flex-wrap justify-start border-b rounded-none p-0 mb-4">
      <TabsTrigger
        value="settings"
        className="rounded-none data-[state=active]:border-primary data-[state=active]:border-b-2 border-b-2 border-transparent px-4 py-2"
      >
        Settings
      </TabsTrigger>
      <TabsTrigger
        value="preview"
        className="rounded-none data-[state=active]:border-primary data-[state=active]:border-b-2 border-b-2 border-transparent px-4 py-2"
      >
        Preview
      </TabsTrigger>
      <TabsTrigger
        value="knowledge"
        className="rounded-none data-[state=active]:border-primary data-[state=active]:border-b-2 border-b-2 border-transparent px-4 py-2"
      >
        Knowledge
      </TabsTrigger>
      <TabsTrigger
        value="chat-history"
        className="rounded-none data-[state=active]:border-primary data-[state=active]:border-b-2 border-b-2 border-transparent px-4 py-2"
      >
        Chat History
      </TabsTrigger>
      <TabsTrigger
        value="usage-stats"
        className="rounded-none data-[state=active]:border-primary data-[state=active]:border-b-2 border-b-2 border-transparent px-4 py-2"
      >
        Usage Stats
      </TabsTrigger>
      <TabsTrigger
        value="publish"
        className="rounded-none data-[state=active]:border-primary data-[state=active]:border-b-2 border-b-2 border-transparent px-4 py-2"
      >
        Publish
      </TabsTrigger>
    </TabsList>
  );
};

export default AgentDetailTabs;
