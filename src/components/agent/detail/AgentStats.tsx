import { useMemo } from "react";
import { useAgentConversations } from "@/hooks/chat/useAgentConversations";
import { differenceInDays } from "date-fns";

type AgentStatsProps = {
  agentId: string;
};

const AgentStats = ({ agentId }: AgentStatsProps) => {
  const { conversations, isLoading } = useAgentConversations(agentId);
  
  const stats = useMemo(() => {
    if (isLoading || !conversations) {
      return {
        total: 0,
        last30Days: 0
      };
    }

    // Filter out conversations without a valid agent_chat_user_id
    const validConversations = conversations.filter(conv => 
      conv.agent_chat_user_id && 
      typeof conv.agent_chat_user_id === 'string' && 
      conv.agent_chat_user_id.trim() !== ''
    );
    
    const totalConversations = validConversations.length;
    
    // Count conversations in the last 30 days
    const now = new Date();
    const last30DaysConversations = validConversations.filter(conv => {
      const createdAt = new Date(conv.created_at);
      return differenceInDays(now, createdAt) <= 30;
    }).length;

    return {
      total: totalConversations,
      last30Days: last30DaysConversations
    };
  }, [conversations, isLoading]);

  return (
    <div className="flex items-center gap-2">
      <div className="flex divide-x divide-gray-200 bg-white rounded-lg border border-gray-100 shadow-sm">
        <div className="px-6 py-3 text-center">
          <p className="text-sm text-gray-500 font-medium">Conversations</p>
          <p className="text-3xl font-semibold mt-1">{isLoading ? "-" : stats.total}</p>
        </div>
        <div className="px-6 py-3 text-center">
          <p className="text-sm text-gray-500 font-medium">Last 30 days</p>
          <p className="text-3xl font-semibold mt-1">{isLoading ? "-" : stats.last30Days}</p>
        </div>
      </div>
    </div>
  );
};

export default AgentStats; 