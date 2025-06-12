import { useState } from "react";
import { useAuth } from "@/contexts/AuthContext";
import MainLayout from "@/components/layout/MainLayout";
import { EmptyState } from "@/components/ui/empty-state";
import { BookOpen } from "lucide-react";
import { useKnowledgeItems, useDeleteKnowledgeItem, KnowledgeItemType } from "@/hooks/knowledge/useKnowledgeItems";
import { useAgentList } from "@/hooks/agent/useAgentList";
import AddKnowledgeDropdown from "@/components/knowledge/AddKnowledgeDropdown";
import KnowledgeSection from "@/components/knowledge/KnowledgeSection";
import { useToast } from "@/hooks/use-toast";
import PageHeader from "@/components/layout/PageHeader";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
    FileText,
    File,
    Link as LinkIcon,
    ChevronRight
} from "lucide-react";
import { Button } from "@/components/ui/button";

type FilterType = "all" | "links" | "files" | "snippets";

const KnowledgeBase = () => {
  const { organization } = useAuth();
  const { toast } = useToast();
  
  // Get all knowledge items and agents
  const { items, isLoading, refetch } = useKnowledgeItems();
  const { agents, isLoading: agentsLoading } = useAgentList();
  const { deleteItem } = useDeleteKnowledgeItem();
  
  // Filter states for each section
  const [orgFilter, setOrgFilter] = useState<FilterType>("all");
  const [agentFilter, setAgentFilter] = useState<FilterType>("all");
  
  // Track accordion open state
  const [openSections, setOpenSections] = useState<string[]>(["organization-knowledge", "agent-specific-knowledge"]);

  // Split items into organization-level and agent-specific
  const orgItems = items.filter(item => !item.agent_id);
  const agentItems = items.filter(item => item.agent_id);
  
  // Group agent items by agent and only include agents that have items
  const agentItemsGrouped = agentItems.reduce((acc, item) => {
    if (item.agent_id) {
      if (!acc[item.agent_id]) {
        acc[item.agent_id] = [];
      }
      acc[item.agent_id].push(item);
    }
    return acc;
  }, {} as Record<string, typeof agentItems>);

  // Get agent details for agents that have items
  const agentsWithItems = agents.filter(agent => agentItemsGrouped[agent.id]);

  const handleAddSuccess = () => {
    refetch();
    toast({
      title: "Knowledge added",
      description: "Your knowledge item has been added successfully",
    });
  };

  const handleDelete = async (id: string, type: string, filePath?: string) => {
    const success = await deleteItem(id, type as KnowledgeItemType, filePath);
    if (success) {
      refetch();
      toast({
        title: "Item deleted",
        description: "The knowledge item has been deleted successfully",
      });
    }
    return success;
  };

  const toggleSection = (sectionId: string) => {
    setOpenSections(prev => 
        prev.includes(sectionId) 
            ? prev.filter(id => id !== sectionId)
            : [...prev, sectionId]
    );
  };

  const isOpen = (sectionId: string) => openSections.includes(sectionId);

  // Calculate total count of all knowledge items
  const totalKnowledgeItemsCount = orgItems.length + agentItems.length;

  if (!organization) {
    return (
      <MainLayout>
        <PageHeader title="Knowledge Base" />
        <div className="flex-1 overflow-auto">
          <div className="container mx-auto py-6">
            <EmptyState
              icon={BookOpen}
              title="Organization Required"
              description="You need to set up an organization before you can access the Knowledge Base."
            />
          </div>
        </div>
      </MainLayout>
    );
  }

  if (isLoading || agentsLoading) {
    return (
      <MainLayout>
        <PageHeader title="Knowledge Base" />
        <div className="flex-1 overflow-auto">
          <div className="container mx-auto py-6 max-w-4xl">
            <div className="flex items-center justify-center">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-[#8aa3d9] mx-auto mb-4"></div>
              <p className="text-gray-500 ml-4">Loading knowledge base...</p>
            </div>
          </div>
        </div>
      </MainLayout>
    );
  }

  return (
    <MainLayout>
      <PageHeader title="Knowledge Base" />
      <div className="flex-1 overflow-auto">
        <div className="container mx-auto py-6 max-w-4xl">
          <div className="space-y-6">
            {/* Header Row */}
            <div className="flex items-center justify-between">
              <div>
                <h1 className="text-2xl font-bold text-gray-900 mb-2">
                  Knowledge items{totalKnowledgeItemsCount > 0 ? ` (${totalKnowledgeItemsCount})` : ''}
                </h1>
                <p className="text-sm text-muted-foreground">
                  Train your agents on files, websites or text snippets
                </p>
              </div>
              <AddKnowledgeDropdown onSuccess={handleAddSuccess} />
            </div>

            {/* Accordion Sections */}
            <Accordion type="multiple" value={openSections} onValueChange={setOpenSections} className="w-full">
              {/* Organization knowledge section */}
              <AccordionItem value="organization-knowledge" className="border-0">
                <div className="flex items-center justify-between py-4 cursor-pointer" onClick={() => toggleSection("organization-knowledge")}>
                  <div className="flex items-center gap-3">
                    <ChevronRight 
                      className={`h-4 w-4 shrink-0 text-muted-foreground transition-transform duration-200 ${
                        isOpen("organization-knowledge") ? "rotate-90" : ""
                      }`} 
                    />
                    <div className="text-left">
                      <h3 className="text-base font-medium">Organization knowledge</h3>
                      <p className="text-sm text-muted-foreground font-normal">Accessible to all agents in your organization</p>
                    </div>
                  </div>
                  <div onClick={(e) => e.stopPropagation()}>
                    <Tabs value={orgFilter} onValueChange={(value) => setOrgFilter(value as FilterType)}>
                      <TabsList className="h-8">
                        <TabsTrigger value="all" className="text-xs px-2 py-1">
                          <BookOpen className="mr-1 h-3 w-3" />
                          All ({orgItems.length})
                        </TabsTrigger>
                        <TabsTrigger value="links" className="text-xs px-2 py-1">
                          <LinkIcon className="mr-1 h-3 w-3" />
                          Links ({orgItems.filter(item => item.type === "link").length})
                        </TabsTrigger>
                        <TabsTrigger value="files" className="text-xs px-2 py-1">
                          <File className="mr-1 h-3 w-3" />
                          Files ({orgItems.filter(item => item.type === "file").length})
                        </TabsTrigger>
                        <TabsTrigger value="snippets" className="text-xs px-2 py-1">
                          <FileText className="mr-1 h-3 w-3" />
                          Snippets ({orgItems.filter(item => item.type === "snippet").length})
                        </TabsTrigger>
                      </TabsList>
                    </Tabs>
                  </div>
                </div>
                <AccordionContent className="pt-0">
                  <KnowledgeSection
                    title=""
                    subtitle=""
                    items={orgItems}
                    isLoading={false}
                    activeFilter={orgFilter}
                    agentId={null}
                    showAddButton={false}
                    showRefreshButton={false}
                    onDelete={handleDelete}
                    onEdit={refetch}
                    onRefresh={refetch}
                  />
                </AccordionContent>
              </AccordionItem>

              {/* Agent-specific knowledge section */}
              {agentsWithItems.length > 0 && (
                <AccordionItem value="agent-specific-knowledge" className="border-0">
                  <div className="flex items-center justify-between py-4 cursor-pointer" onClick={() => toggleSection("agent-specific-knowledge")}>
                    <div className="flex items-center gap-3">
                      <ChevronRight 
                        className={`h-4 w-4 shrink-0 text-muted-foreground transition-transform duration-200 ${
                          isOpen("agent-specific-knowledge") ? "rotate-90" : ""
                        }`} 
                      />
                      <div className="text-left">
                        <h3 className="text-base font-medium">Agent-specific knowledge</h3>
                        <p className="text-sm text-muted-foreground font-normal">Knowledge items assigned to specific agents</p>
                      </div>
                    </div>
                    <div onClick={(e) => e.stopPropagation()}>
                      <Tabs value={agentFilter} onValueChange={(value) => setAgentFilter(value as FilterType)}>
                        <TabsList className="h-8">
                          <TabsTrigger value="all" className="text-xs px-2 py-1">
                            <BookOpen className="mr-1 h-3 w-3" />
                            All ({agentItems.length})
                          </TabsTrigger>
                          <TabsTrigger value="links" className="text-xs px-2 py-1">
                            <LinkIcon className="mr-1 h-3 w-3" />
                            Links ({agentItems.filter(item => item.type === "link").length})
                          </TabsTrigger>
                          <TabsTrigger value="files" className="text-xs px-2 py-1">
                            <File className="mr-1 h-3 w-3" />
                            Files ({agentItems.filter(item => item.type === "file").length})
                          </TabsTrigger>
                          <TabsTrigger value="snippets" className="text-xs px-2 py-1">
                            <FileText className="mr-1 h-3 w-3" />
                            Snippets ({agentItems.filter(item => item.type === "snippet").length})
                          </TabsTrigger>
                        </TabsList>
                      </Tabs>
                    </div>
                  </div>
                  <AccordionContent className="pt-0">
                    <div className="space-y-6">
                      {agentsWithItems.map((agent) => {
                        const agentKnowledgeItems = agentItemsGrouped[agent.id];
                        return (
                          <div key={agent.id} className="space-y-3">
                            {/* Agent name header */}
                            <h4 className="text-sm font-medium text-muted-foreground">
                              {agent.agent_name ? `${agent.agent_name} • ${agent.title}` : agent.title}
                            </h4>
                            {/* Knowledge items for this agent */}
                            <KnowledgeSection
                              title=""
                              subtitle=""
                              items={agentKnowledgeItems}
                              isLoading={false}
                              activeFilter={agentFilter}
                              agentId={agent.id}
                              showAddButton={false}
                              showRefreshButton={false}
                              showEmptyState={false}
                              onDelete={handleDelete}
                              onEdit={refetch}
                              onRefresh={refetch}
                            />
                          </div>
                        );
                      })}
                    </div>
                  </AccordionContent>
                </AccordionItem>
              )}
            </Accordion>

            {/* Empty state when no knowledge items exist */}
            {totalKnowledgeItemsCount === 0 && (
              <EmptyState
                icon={BookOpen}
                title="No knowledge items yet"
                description="Add your first knowledge item using the 'Add Knowledge' button above."
              />
            )}
          </div>
        </div>
      </div>
    </MainLayout>
  );
};

export default KnowledgeBase;