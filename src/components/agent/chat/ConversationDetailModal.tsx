import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogDescription,
    DialogFooter
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { format } from "date-fns";
import { Spinner } from "@/components/ui/spinner";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Calendar, Clock, ClipboardList } from "lucide-react";
import { inboxService } from "@/services/inboxService";

interface Message {
    id: string;
    created_at: string;
    sender_type: "user" | "ai";
    content: string;
}

interface FormField {
    field_id: string;
    title: string;
    value: string;
}

interface ConversationDetailModalProps {
    conversationId: string | null;
    onClose: () => void;
    agentName?: string;
}

const ConversationDetailModal = ({
    conversationId,
    onClose,
    agentName = "Agent"
}: ConversationDetailModalProps) => {
    const [messages, setMessages] = useState<Message[]>([]);
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [conversationInfo, setConversationInfo] = useState<any>(null);
    const [formFields, setFormFields] = useState<FormField[]>([]);

    useEffect(() => {
        const fetchConversationData = async () => {
            if (!conversationId) return;

            setIsLoading(true);
            setError(null);

            try {
                // Use the inboxService to fetch conversation details
                const { data, error: fetchError } = await inboxService.getConversationDetails(conversationId);

                if (fetchError) throw fetchError;
                if (!data) throw new Error("No data returned");

                setConversationInfo(data.conversation);
                setMessages(data.messages || []);
                setFormFields(data.formFields || []);
            } catch (err: any) {
                console.error("Error fetching conversation data:", err);
                setError(err.message || "Failed to load conversation");
            } finally {
                setIsLoading(false);
            }
        };

        fetchConversationData();
    }, [conversationId]);

    if (!conversationId) return null;

    return (
        <Dialog open={!!conversationId} onOpenChange={() => onClose()}>
            <DialogContent className="sm:max-w-[700px] max-h-[80vh] flex flex-col">
                <DialogHeader>
                    <DialogTitle>Conversation Detail</DialogTitle>
                    {conversationInfo && (
                        <DialogDescription className="flex items-center justify-between">
                            <div className="flex items-center gap-4 text-sm">
                                <div className="flex items-center gap-1">
                                    <Calendar className="h-3 w-3" />
                                    <span>{format(new Date(conversationInfo.created_at), 'MMM d, yyyy')}</span>
                                </div>
                                <div className="flex items-center gap-1">
                                    <Clock className="h-3 w-3" />
                                    <span>{format(new Date(conversationInfo.created_at), 'h:mm a')}</span>
                                </div>
                            </div>
                            <div className="text-sm">
                                {messages.length} messages
                            </div>
                        </DialogDescription>
                    )}
                </DialogHeader>

                {isLoading ? (
                    <div className="flex justify-center py-12">
                        <Spinner size="lg" />
                    </div>
                ) : error ? (
                    <div className="text-center py-8 text-destructive">
                        {error}
                    </div>
                ) : (
                    <>
                        {formFields.length > 0 && (
                            <div className="mb-4">
                                <div className="flex items-center gap-1 mb-2 text-sm font-medium">
                                    <ClipboardList className="h-4 w-4" />
                                    <span>Collected Information</span>
                                </div>
                                <div className="grid grid-cols-2 gap-2 p-3 border rounded-md bg-muted/30">
                                    {formFields.map((field) => (
                                        <div key={field.field_id} className="text-sm">
                                            <span className="font-medium">{field.title}:</span>{" "}
                                            <span className="text-muted-foreground">{field.value}</span>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        )}

                        <ScrollArea className="flex-1 p-4 mb-4 border rounded-md">
                            <div className="space-y-4">
                                {messages.map((message) => (
                                    <div
                                        key={message.id}
                                        className={`flex ${message.sender_type === "ai" ? "justify-start" : "justify-end"}`}
                                    >
                                        <div
                                            className={`max-w-[80%] px-4 py-2 rounded-lg ${message.sender_type === "ai"
                                                ? "bg-primary/10 text-foreground"
                                                : "bg-primary text-primary-foreground"
                                                }`}
                                        >
                                            <div className="text-xs mb-1 opacity-70">
                                                {message.sender_type === "ai" ? agentName : "User"}
                                            </div>
                                            <div className="whitespace-pre-wrap">{message.content}</div>
                                            <div className="text-[10px] mt-1 opacity-70 text-right">
                                                {format(new Date(message.created_at), 'h:mm a')}
                                            </div>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </ScrollArea>
                    </>
                )}

                <DialogFooter>
                    {conversationInfo?.summary && (
                        <div className="w-full text-sm bg-muted p-3 rounded-md mb-3">
                            <strong>Summary:</strong> {conversationInfo.summary}
                        </div>
                    )}
                    <Button onClick={onClose}>Close</Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
};

export default ConversationDetailModal; 