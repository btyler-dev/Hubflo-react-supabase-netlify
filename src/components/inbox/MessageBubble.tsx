import React from 'react';
import ReactMarkdown from 'react-markdown';
import { format } from 'date-fns';
import { removeSourcesFooter } from '@/utils/messageFilters';

// Define a set of vibrant, modern colors for UI elements
const colors = {
    agentBubble: "bg-blue-50 border-blue-200",
    agentText: "text-blue-800",
    agentIcon: "bg-blue-100 text-blue-600",
    userBubble: "bg-indigo-600",
    userText: "text-white",
    userIcon: "bg-indigo-700 text-white",
    systemBubble: "bg-muted/50",
    systemText: "text-muted-foreground",
};

export type MessageSender = 'user' | 'agent' | 'system';

interface MessageBubbleProps {
    content: string;
    sender: MessageSender;
    timestamp: string;
    isConsecutive?: boolean;
    agentName?: string;
    userName?: string;
}

const MessageBubble: React.FC<MessageBubbleProps> = ({
    content,
    sender,
    timestamp,
    isConsecutive = false,
    agentName = "AI",
    userName = "You"
}) => {
    // System messages (notifications, etc.)
    if (sender === 'system') {
        return (
            <div className="flex justify-center my-4">
                <div className={`${colors.systemBubble} ${colors.systemText} rounded-md px-3 py-1 text-xs`}>
                    {content}
                </div>
            </div>
        );
    }

    const isAgent = sender === 'agent';

    // Filter out source references for agent messages
    const displayContent = isAgent ? removeSourcesFooter(content) : content;

    return (
        <div className={`flex ${isAgent ? "justify-start" : "justify-end"}`}>
            {/* Agent avatar - only shown for agent messages */}
            {isAgent && !isConsecutive && (
                <div className={`w-8 h-8 rounded-full ${colors.agentIcon} flex items-center justify-center mr-2 mt-2`}>
                    <span className="text-xs font-medium">{agentName.substring(0, 1).toUpperCase()}</span>
                </div>
            )}
            {isAgent && isConsecutive && <div className="w-8 mr-2"></div>}

            {/* Message bubble */}
            <div
                className={`relative px-4 py-2 rounded-2xl max-w-[85%] shadow-sm ${isAgent
                    ? `${colors.agentBubble} border ${colors.agentText} rounded-tl-none`
                    : `${colors.userBubble} ${colors.userText} rounded-tr-none`
                    } ${isConsecutive ? 'mt-1' : 'mt-4'}`}
            >
                {!isConsecutive && (
                    <div className={`absolute ${isAgent ? "-top-4 left-0" : "-top-4 right-0"} text-xs ${isAgent ? "text-blue-500" : "text-indigo-300"}`}>
                        {isAgent ? agentName : userName}
                    </div>
                )}

                <div className="whitespace-pre-wrap text-sm">
                    {isAgent ? (
                        <div className="prose prose-sm max-w-none prose-headings:text-blue-800 prose-a:text-blue-600">
                            <ReactMarkdown
                                components={{
                                    a: ({ node, ...props }) => (
                                        <a {...props} target="_blank" rel="noopener noreferrer" />
                                    ),
                                }}
                            >
                                {displayContent}
                            </ReactMarkdown>
                        </div>
                    ) : (
                        displayContent
                    )}
                </div>

                <div className={`text-[10px] mt-1 text-right ${isAgent ? "text-blue-400" : "text-indigo-200"}`}>
                    {format(new Date(timestamp), 'h:mm a')}
                </div>

                {/* Chat bubble tail */}
                <div
                    className={`absolute ${isAgent
                            ? `bottom-0 left-0 w-0 h-0 border-r-8 border-r-transparent border-t-8 ${colors.agentBubble.includes('bg-blue-50') ? 'border-t-blue-50' : 'border-t-gray-100'}`
                            : `bottom-0 right-0 w-0 h-0 border-l-8 border-l-transparent border-t-8 ${colors.userBubble.includes('bg-indigo-600') ? 'border-t-indigo-600' : 'border-t-blue-500'}`
                        } ${isConsecutive ? 'hidden' : ''}`}
                />
            </div>

            {/* User avatar */}
            {!isAgent && !isConsecutive && (
                <div className={`w-8 h-8 rounded-full ${colors.userIcon} ml-2 flex items-center justify-center mt-2`}>
                    <span className="text-xs font-medium">{userName.substring(0, 1).toUpperCase()}</span>
                </div>
            )}
            {!isAgent && isConsecutive && <div className="w-8 ml-2"></div>}
        </div>
    );
};

export default MessageBubble;
