
import { TabsList, TabsTrigger } from "@/components/ui/tabs";

type AgentDetailTabsProps = {
  activeTab: string;
};

const AgentDetailTabs = ({ activeTab }: AgentDetailTabsProps) => {
  return (
    <TabsList className="w-full h-auto flex-wrap justify-start border-b rounded-none p-0 mb-4 bg-transparent">
      <TabsTrigger
        value="settings"
        className="rounded-none data-[state=active]:border-white data-[state=active]:border-b-2 border-b-2 border-transparent px-4 py-2 hover:bg-[#2f2f2f] data-[state=active]:bg-[#2f2f2f]"
      >
        Settings
      </TabsTrigger>
      <TabsTrigger
        value="preview"
        className="rounded-none data-[state=active]:border-white data-[state=active]:border-b-2 border-b-2 border-transparent px-4 py-2 hover:bg-[#2f2f2f] data-[state=active]:bg-[#2f2f2f]"
      >
        Preview
      </TabsTrigger>
      <TabsTrigger
        value="form"
        className="rounded-none data-[state=active]:border-white data-[state=active]:border-b-2 border-b-2 border-transparent px-4 py-2 hover:bg-[#2f2f2f] data-[state=active]:bg-[#2f2f2f]"
      >
        Form Fields
      </TabsTrigger>
      <TabsTrigger
        value="publish"
        className="rounded-none data-[state=active]:border-white data-[state=active]:border-b-2 border-b-2 border-transparent px-4 py-2 hover:bg-[#2f2f2f] data-[state=active]:bg-[#2f2f2f]"
      >
        Publish
      </TabsTrigger>
    </TabsList>
  );
};

export default AgentDetailTabs;
