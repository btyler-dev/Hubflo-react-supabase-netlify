import { ScrollArea } from "@/components/ui/scroll-area";
import { Conversation } from "@/pages/Inbox";
import { useState, useEffect } from "react";
import { Badge } from "@/components/ui/badge";
import { ClipboardList, User, Mail, Calendar, Phone } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { format } from "date-fns";

// Helper function to format field values for display
function formatFieldValue(value: any): string {
  if (value === null || value === undefined || value === '') {
    return '-';
  }
  
  if (Array.isArray(value)) {
    return value.join(', ');
  }
  
  if (typeof value === 'object') {
    // Extract meaningful value from objects
    if (value.value !== undefined) return String(value.value);
    if (value.name !== undefined) return String(value.name);
    // Fallback to readable object representation
    return Object.entries(value)
      .map(([k, v]) => `${k}: ${v}`)
      .join(', ');
  }
  
  return String(value);
}

interface ConversationFormFieldsProps {
  conversation: Conversation | null;
}

const ConversationFormFields = ({ conversation }: ConversationFormFieldsProps) => {
  const [formFields, setFormFields] = useState<{ key: string; title: string; value: string; field_type: string }[]>([]);
  const [preSessionFields, setPreSessionFields] = useState<{ key: string; title: string; value: string; field_type: string }[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  
  useEffect(() => {
    const fetchFormFields = async () => {
      if (!conversation) return;
      
      setIsLoading(true);
      try {
        // Fetch form field values for the selected conversation
        const { data, error } = await supabase
          .from('conversation_field_values')
          .select(`
            value,
            field_id,
            form_fields (
              id,
              title,
              field_type
            )
          `)
          .eq('conversation_id', conversation.id);
          
        if (error) throw error;
        
        const formattedFields = data?.map(item => {
          // Use type assertion to handle the form_fields type
          const formField = item.form_fields as any;
          return {
            key: item.field_id || '',
            title: formField?.title || 'Unknown Field',
            value: item.value || '',
            field_type: formField?.field_type || 'in_conversation'
          };
        }) || [];
        
        setFormFields(formattedFields);
        
        // Fetch pre-session fields from agent_chat_users table
        const { data: userData, error: userError } = await supabase
          .from('agent_chat_users')
          .select('pre_session_fields')
          .eq('id', conversation.agent_chat_user_id)
          .single();
          
        if (userError) {
          console.error("Error fetching user pre-session fields:", userError);
          setPreSessionFields([]);
        } else if (userData?.pre_session_fields) {
          // Convert JSONB pre_session_fields to display format
          const preSessionData = userData.pre_session_fields as Record<string, any>;
          const fieldIds = Object.keys(preSessionData).filter(key => key !== '_timestamp');
          
          // Fetch actual field titles from form_fields table
          if (fieldIds.length > 0) {
            const { data: formFieldsData, error: fieldsError } = await supabase
              .from("form_fields")
              .select("id, title")
              .in("id", fieldIds);
            
            if (!fieldsError && formFieldsData) {
              // Create a map of field ID to title
              const fieldTitleMap = formFieldsData.reduce((acc, field) => {
                acc[field.id] = field.title;
                return acc;
              }, {} as Record<string, string>);
              
              // Process pre-session fields with actual titles
              const formattedPreSessionFields = Object.entries(preSessionData)
                .filter(([key, value]) => key !== '_timestamp' && value !== null && value !== undefined && value !== '')
                .map(([key, value]) => ({
                  key,
                  title: fieldTitleMap[key] || key.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase()), // Use actual title or fallback
                  value: formatFieldValue(value),
                  field_type: 'pre-session'
                }));
              setPreSessionFields(formattedPreSessionFields);
            } else {
              // Fallback to formatting field IDs if lookup fails
              const formattedPreSessionFields = Object.entries(preSessionData)
                .filter(([key, value]) => key !== '_timestamp' && value !== null && value !== undefined && value !== '')
                .map(([key, value]) => ({
                  key,
                  title: key.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase()),
                  value: formatFieldValue(value),
                  field_type: 'pre-session'
                }));
              setPreSessionFields(formattedPreSessionFields);
            }
          } else {
            setPreSessionFields([]);
          }
        } else {
          setPreSessionFields([]);
        }
        
      } catch (error) {
        console.error("Error fetching form fields:", error);
      } finally {
        setIsLoading(false);
      }
    };
    
    fetchFormFields();
  }, [conversation]);

  if (!conversation) {
    return (
      <div className="p-4 text-center text-muted-foreground h-full flex items-center justify-center">
        <div>Select a conversation to view details</div>
      </div>
    );
  }

  // Temporary debugging - log the conversation data
  console.log("🔍 ConversationFormFields Debug:", {
    conversationId: conversation.id,
    user_name: conversation.user_name,
    user_email: conversation.user_email,
    user_phone: conversation.user_phone,
    hasUserEmail: !!conversation.user_email,
    hasUserPhone: !!conversation.user_phone,
    userEmailType: typeof conversation.user_email,
    userPhoneType: typeof conversation.user_phone,
    entireConversation: conversation,
    preSessionFieldsCount: preSessionFields.length,
    formFieldsCount: formFields.length
  });

  // Combine pre-session fields with form fields for display logic
  const allFields = [...preSessionFields, ...formFields];

  return (
    <div className="flex flex-col h-full bg-[#fafbfc]">
      <div className="p-3 border-b bg-muted/20">
        <h3 className="text-sm font-medium flex items-center gap-1">
          <ClipboardList className="h-4 w-4" />
          <span>Contact Details</span>
        </h3>
      </div>
      <ScrollArea className="flex-1">
        <div className="p-4 space-y-6">
          {/* User Information */}
          <div className="space-y-3">
            <div className="text-sm font-medium text-muted-foreground">User Information</div>
            <div className="space-y-2">
              <div className="flex items-center gap-2">
                <User className="h-4 w-4 text-muted-foreground" />
                <span className="text-sm">{conversation.user_name}</span>
              </div>
              {conversation.user_email && (
                <div className="flex items-center gap-2">
                  <Mail className="h-4 w-4 text-muted-foreground" />
                  <span className="text-sm">{conversation.user_email}</span>
                </div>
              )}
              {conversation.user_phone && (
                <div className="flex items-center gap-2">
                  <Phone className="h-4 w-4 text-muted-foreground" />
                  <span className="text-sm">{conversation.user_phone}</span>
                </div>
              )}
              <div className="flex items-center gap-2">
                <Calendar className="h-4 w-4 text-muted-foreground" />
                <span className="text-sm">{format(new Date(conversation.last_message_at), 'MMM d, yyyy')}</span>
              </div>
            </div>
          </div>
          
          {/* Form Fields */}
          {allFields.length > 0 ? (
            <>
              {/* Pre-Session Fields */}
              {preSessionFields.length > 0 && (
                <div className="space-y-3 mb-6">
                  <div className="text-sm font-medium text-muted-foreground">Pre-Chat Information</div>
                  <div className="space-y-2">
                    {preSessionFields.map((field, index) => (
                      <div key={index} className="space-y-1">
                        <div className="text-xs text-muted-foreground">{field.title}</div>
                        <div className="text-sm bg-blue-50 p-2 rounded-md break-words">
                          {field.value || '-'}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
              
              {/* In-Conversation Fields */}
              {formFields.some(field => field.field_type === 'in_conversation') && (
                <div className="space-y-3">
                  <div className="text-sm font-medium text-muted-foreground">Conversation Fields</div>
                  <div className="space-y-2">
                    {formFields
                      .filter(field => field.field_type === 'in_conversation')
                      .map((field, index) => (
                        <div key={index} className="space-y-1">
                          <div className="text-xs text-muted-foreground">{field.title}</div>
                          <div className="text-sm bg-muted/30 p-2 rounded-md break-words">
                            {field.value || '-'}
                          </div>
                        </div>
                      ))}
                  </div>
                </div>
              )}
              
              {/* Post-Conversation Fields */}
              {formFields.some(field => field.field_type === 'post_conversation') && (
                <div className="space-y-3 mt-6">
                  <div className="text-sm font-medium text-muted-foreground">Extracted Information</div>
                  <div className="space-y-2">
                    {formFields
                      .filter(field => field.field_type === 'post_conversation')
                      .map((field, index) => (
                        <div key={index} className="space-y-1">
                          <div className="text-xs text-muted-foreground">{field.title}</div>
                          <div className="text-sm bg-purple-50 p-2 rounded-md break-words">
                            {field.value || '-'}
                          </div>
                        </div>
                      ))}
                  </div>
                </div>
              )}
            </>
          ) : isLoading ? (
            <div className="text-sm text-muted-foreground">Loading form data...</div>
          ) : (
            <div className="text-sm text-muted-foreground">No form fields collected</div>
          )}
        </div>
      </ScrollArea>
    </div>
  );
};

export default ConversationFormFields;
