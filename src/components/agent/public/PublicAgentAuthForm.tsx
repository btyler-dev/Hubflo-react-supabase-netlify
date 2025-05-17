import React, { useState, useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { useSearchParams } from "react-router-dom";
import { X, Loader2, Phone, Mail } from "lucide-react";
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar";
import { ChatHeader } from "../chat/ChatHeader";
import { LucideIconByName, IconMap } from "@/components/ui/lucide-icons";
import { supabase } from "@/integrations/supabase/client";
import { Tables } from "@/types/database.types";

// Define a type for our pre-session field
interface PreSessionField extends Tables<"form_fields"> {
  id: string;
  title: string;
  is_required: boolean;
}

// Create base schema with optional fields that become required based on settings
const baseSchema = {
  // Fields will be conditionally required based on agent settings
};

// We'll dynamically create the schema based on agent settings
const createFormSchema = (requireName = true, requireEmail = true, requirePhone = false, preSessionFields = []) => {
  const schema = {
    ...(requireName ? {
      name: z.string().min(2, "Name must be at least 2 characters"),
    } : {
      name: z.string().optional()
    }),
    ...(requireEmail ? {
      email: z.string().email("Please enter a valid email address"),
    } : {
      email: z.string().optional()
    }),
    ...(requirePhone ? {
      phone: z.string().min(7, "Please enter a valid phone number")
    } : {
      phone: z.string().optional()
    })
  };
  
  // Add dynamic pre-session fields to the schema
  preSessionFields.forEach(field => {
    // Create field key using a safe version of the field title
    const fieldKey = `pre_session_${field.id}`;
    
    // Add to schema with validation based on required status
    if (field.is_required) {
      schema[fieldKey] = z.string().min(1, `${field.title} is required`);
    } else {
      schema[fieldKey] = z.string().optional();
    }
  });
  
  return z.object(schema);
};

interface PublicAgentAuthFormProps {
  onSubmit: (data: any) => Promise<void>;
  agent?: any;
  organization?: any;
  isEmbedded?: boolean;
  onClose?: () => void;
}

const PublicAgentAuthForm: React.FC<PublicAgentAuthFormProps> = ({
  onSubmit,
  agent,
  organization,
  isEmbedded = false,
  onClose
}) => {
  const [searchParams] = useSearchParams();
  const isEmbeddedParam = searchParams.get('embed') === 'true';
  const hideHeaderParam = searchParams.get('hideHeader') === 'true';
  const hideNavBar = searchParams.get('hideNavBar') === 'true';
  const actuallyEmbedded = isEmbedded || isEmbeddedParam;
  const shouldHideHeader = hideHeaderParam || (isEmbedded || isEmbeddedParam); // Hide header if embedded or explicitly requested
  const isInBubbleWidget = searchParams.get('embedBubble') === 'true';

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [preSessionFields, setPreSessionFields] = useState([]);
  const [isLoadingFields, setIsLoadingFields] = useState(false);
  const [isSmallScreen, setIsSmallScreen] = useState(false);
  
  // Check field requirements based on agent settings
  const contactInfo = agent?.contact_info || {};
  const requireName = contactInfo.requireName !== false; // Default to true if not set
  const requireEmail = contactInfo.requireEmail !== false; // Default to true if not set
  const requirePhoneNumber = contactInfo.requirePhoneNumber === true; // Default to false if not set
  
  // Fetch pre-session fields when component mounts
  useEffect(() => {
    const fetchPreSessionFields = async () => {
      if (!agent?.id) {
        console.log("PublicAgentAuthForm: Can't fetch pre-session fields - missing agent.id", agent);
        return;
      }
      
      console.log("PublicAgentAuthForm: Fetching pre-session fields for agent", {
        agentId: agent.id, 
        publicId: agent.public_id,
        title: agent.title
      });
      
      setIsLoadingFields(true);
      try {
        // First check if ANY form fields exist for this agent (for debugging)
        const { data: allFields, error: allFieldsError } = await supabase
          .from("form_fields")
          .select("id, title, field_type")
          .eq("agent_id", agent.id);
          
        console.log("PublicAgentAuthForm: ALL form fields for this agent", {
          success: !allFieldsError,
          count: allFields?.length || 0,
          fields: allFields?.map(f => ({ id: f.id, title: f.title, field_type: f.field_type })) || []
        });
        
        // Debug field_type case sensitivity
        const fieldTypes = [...new Set(allFields?.map(f => f.field_type) || [])];
        console.log("PublicAgentAuthForm: All field_type values in database:", fieldTypes);
        
        // Try all possible valid fields regardless of case/spelling
        let preSessionFieldsData: any[] = [];
        
        // First try the exact 'pre-session' field_type
        const { data: exactData, error: exactError } = await supabase
          .from("form_fields")
          .select("*")
          .eq("agent_id", agent.id)
          .eq("field_type", "pre-session")
          .order("position", { ascending: true });
        
        if (!exactError && exactData && exactData.length > 0) {
          console.log("Found pre-session fields with exact match:", exactData.length);
          preSessionFieldsData = exactData;
        } else {
          // If we didn't find any exact matches, try other possible variations
          console.log("No exact match for 'pre-session', checking alternatives...");
          
          if (allFields && allFields.length > 0) {
            // Try to find fields with similar field_type values
            const possibleMatches = allFields.filter(f => 
              typeof f.field_type === 'string' && 
              (f.field_type.toLowerCase() === 'pre-session' ||
               f.field_type.toLowerCase() === 'presession' ||
               f.field_type.toLowerCase() === 'pre_session' ||
               (f.field_type.toLowerCase().includes('pre') && 
               f.field_type.toLowerCase().includes('session')))
            );
            
            if (possibleMatches.length > 0) {
              console.log("Found possible matches for pre-session fields:", 
                possibleMatches.map(f => ({ id: f.id, title: f.title, field_type: f.field_type }))
              );
              
              // Get full data for these fields
              const matchIds = possibleMatches.map(f => f.id);
              const { data: matchData, error: matchError } = await supabase
                .from("form_fields")
                .select("*")
                .in("id", matchIds)
                .order("position", { ascending: true });
              
              if (!matchError && matchData && matchData.length > 0) {
                console.log("Successfully fetched full data for alternative matches:", matchData.length);
                preSessionFieldsData = matchData;
              }
            } else {
              console.log("No alternative matches found.");
            }
          }
          
          // Last resort: try to look for fields by agent public_id instead of internal id
          if (preSessionFieldsData.length === 0 && agent.public_id) {
            console.log("Attempting to find agent data by public_id instead:", agent.public_id);
            
            // First find the agent record using public_id
            const { data: agentData, error: agentError } = await supabase
              .from("agents")
              .select("id")
              .eq("public_id", agent.public_id)
              .maybeSingle();
            
            if (!agentError && agentData && agentData.id && agentData.id !== agent.id) {
              console.log("Found alternative agent id:", agentData.id);
              
              // Try to find pre-session fields with this agent id
              const { data: altData, error: altError } = await supabase
                .from("form_fields")
                .select("*")
                .eq("agent_id", agentData.id)
                .eq("field_type", "pre-session")
                .order("position", { ascending: true });
              
              if (!altError && altData && altData.length > 0) {
                console.log("Found pre-session fields with alternative agent id:", altData.length);
                preSessionFieldsData = altData;
              }
            }
          }
        }
        
        // Set the fields we found (either exact matches or alternatives)
        console.log("PublicAgentAuthForm: Final pre-session fields result", {
          count: preSessionFieldsData.length,
          fields: preSessionFieldsData.map(f => ({ id: f.id, title: f.title }))
        });
        
        setPreSessionFields(preSessionFieldsData);
      } catch (error) {
        console.error("Error fetching pre-session fields:", error);
      } finally {
        setIsLoadingFields(false);
      }
    };
    
    fetchPreSessionFields();
  }, [agent?.id]);
  
  // Create the appropriate form schema based on field requirements
  const formSchema = createFormSchema(requireName, requireEmail, requirePhoneNumber, preSessionFields);
  
  // Prepare default values for all fields including dynamic pre-session fields
  const getDefaultValues = () => {
    const defaults = {
      name: "",
      email: "",
      phone: ""
    };
    
    // Add pre-session fields with empty default values
    preSessionFields.forEach(field => {
      defaults[`pre_session_${field.id}`] = "";
    });
    
    return defaults;
  };
  
  // Set up form with dynamic schema
  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: getDefaultValues(),
  });

  // If the requirement changes or pre-session fields change, reset the validation and form
  useEffect(() => {
    form.reset(getDefaultValues());
  }, [requireName, requireEmail, requirePhoneNumber, preSessionFields]);

  const handleSubmit = async (data: z.infer<typeof formSchema>) => {
    try {
      setIsSubmitting(true);
      
      // Extract pre-session fields data into a separate object
      const preSessionData = {};
      preSessionFields.forEach(field => {
        const fieldKey = `pre_session_${field.id}`;
        if (data[fieldKey]) {
          preSessionData[field.id] = data[fieldKey];
          // Remove from main data object
          delete data[fieldKey];
        }
      });
      
      // Add pre-session data to the submission
      const enrichedData = {
        ...data,
        pre_session_fields: preSessionData
      };
      
      await onSubmit(enrichedData);

      // If embedded, also send a message to the parent window
      if (actuallyEmbedded && window.parent !== window) {
        window.parent.postMessage({
          type: 'auth_complete',
          agentId: agent?.public_id,
          userData: enrichedData
        }, '*');
      }
    } catch (error) {
      console.error("Error submitting form:", error);
    } finally {
      setIsSubmitting(false);
    }
  };

  // Get branding elements
  const brandColor = organization?.brand_color || agent?.organization?.brand_color || "#060520";
  const bannerUrl = organization?.banner_url || agent?.organization?.banner_url;

  // Get organization name for display or fallback to agent name
  const displayName = organization?.name || agent?.title || "AI Assistant";
  
  // Get avatar URL - always prioritize organization logo over agent avatar
  const avatarUrl = organization?.logo_url || agent?.avatar_url;

  // Create a more transparent version of the brand color
  const transparentBrandColor = `${brandColor}15`; // 15% opacity

  // Add resize listener to detect small screens
  useEffect(() => {
    const handleResize = () => {
      setIsSmallScreen(window.innerWidth <= 380);
    };
    
    // Set initial value
    handleResize();
    
    // Add listener
    window.addEventListener('resize', handleResize);
    
    // Cleanup
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  // Create a modified version of the ChatHeader component that doesn't show the tagline
  const CustomChatHeader = () => {
    // Always prioritize organization name over agent name
    const displayName = organization?.name || agent?.agent_name || agent?.title;
    // Always prioritize organization logo over agent avatar
    const headerAvatarUrl = organization?.logo_url || agent?.avatar_url;

    // Agent specific setting for phone number display
    const agentContactInfo = agent?.contact_info as { requirePhoneNumber?: boolean } | undefined;
    const shouldShowPhoneNumber = agentContactInfo?.requirePhoneNumber !== false;

    return (
      <div className="flex flex-col">
        <div
          className="text-white p-4 flex items-center justify-between"
          style={{ backgroundColor: brandColor }}
        >
          <div className="flex items-center gap-4">
            {headerAvatarUrl ? (
              typeof headerAvatarUrl === 'string' && IconMap[headerAvatarUrl] ? (
                // If avatar_url is a Lucide icon name
                <div className="h-10 w-10 rounded-full bg-white p-1 flex items-center justify-center">
                  <LucideIconByName name={headerAvatarUrl} size={20} className="text-gray-700" />
                </div>
              ) : (
                // If avatar_url is an image URL
                <img
                  src={headerAvatarUrl}
                  alt={displayName}
                  className="h-10 w-10 object-contain rounded-full bg-white p-1"
                />
              )
            ) : null}
            <div>
              <h2 className="font-bold text-lg text-white">{displayName}</h2>
              {/* Tagline removed */}
            </div>
          </div>

          {/* Contact buttons */}
          <div className="flex items-center gap-2">
            {organization?.contact_info && (
              <>
                {shouldShowPhoneNumber && (organization.contact_info as any)?.phone && (
                  <a
                    href={`tel:${(organization.contact_info as any).phone}`}
                    className="w-8 h-8 rounded-full bg-white/20 flex items-center justify-center hover:bg-white/30 transition-colors"
                    aria-label="Call us"
                  >
                    <Phone size={16} />
                  </a>
                )}
              </>
            )}
          </div>
        </div>

        {/* Legal disclaimer - show if available */}
        {organization?.legal_disclaimer && (
          <div 
            className="bg-[#fafafa] text-xs text-center py-2 px-4 border-t border-gray-200"
            style={{ borderColor: `${brandColor}33` }}
          >
            {organization.legal_disclaimer}
          </div>
        )}
      </div>
    );
  };

  // Update the background style to handle embedded mode
  const containerStyle = (actuallyEmbedded || isInBubbleWidget)
    ? { background: 'transparent', minHeight: '100%', height: '100%' }
    : {
        background: !organization?.chat_background || organization.chat_background === 'default' || organization.chat_background === 'Default - Linear Background'
          ? `linear-gradient(to bottom, ${organization?.brand_color || '#3b82f6'}15 0%, #ffffff 100%)`
          : `url(${supabase.storage.from('image_library').getPublicUrl(`chat_backgrounds/${organization.chat_background}`).data.publicUrl}) center/cover no-repeat fixed`,
        minHeight: '100dvh',
      };

  return (
    <div 
      className={`relative flex ${actuallyEmbedded ? 'h-full min-h-0' : 'min-h-[100dvh]'} flex-col items-center justify-center md:py-12`}
      style={containerStyle}
    >
      <div className={`${actuallyEmbedded ? 'w-full shadow-none' : 'w-full max-w-md shadow-xl'} bg-white rounded-lg overflow-hidden`}>
        {/* Colored header with logo / company name */}
        {!actuallyEmbedded && (
          <div
            className="flex items-center gap-3 px-4 py-3"
            style={{ backgroundColor: brandColor }}
          >
            {avatarUrl ? (
              typeof avatarUrl === 'string' && IconMap[avatarUrl] ? (
                <div className="h-10 w-10 rounded-full bg-white flex items-center justify-center">
                  <LucideIconByName name={avatarUrl} size={20} className="text-gray-700" />
                </div>
              ) : (
                <img
                  src={avatarUrl}
                  alt={displayName}
                  className="h-10 w-10 object-contain rounded-full bg-white p-1"
                />
              )
            ) : null}
            <h2 className="text-white text-lg font-semibold truncate">
              {displayName}
            </h2>
          </div>
        )}

        {/* Optional banner image */}
        {bannerUrl && !actuallyEmbedded && (
          <img
            src={bannerUrl}
            alt={`${displayName} banner`}
            className="w-full h-auto object-cover max-h-[140px]"
          />
        )}

        {/* Welcome text */}
        <div className={`${actuallyEmbedded ? 'pt-3' : 'pt-6'} px-4 pb-6`}>
          <div className="max-w-[380px] mx-auto mt-6 space-y-6">
            {/* Welcome message */}
            <div>
              <h1 
                className="text-xl font-semibold mb-2" 
                style={{ color: brandColor }}
              >
                {agent?.splash_page_title || "Hi there!"}
              </h1>
              <p className="text-sm text-gray-700">
                {agent?.splash_page_subtitle || "We just need a few details from you before we start our conversation."}
              </p>
            </div>

            {/* Form */}
            <Form {...form}>
              <form onSubmit={form.handleSubmit(handleSubmit)} className="space-y-4">
                {/* Only show name field if required */}
                {requireName && (
                  <FormField
                    control={form.control}
                    name="name"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className="text-gray-700 font-medium">Your Name</FormLabel>
                        <FormControl>
                          <Input placeholder="Enter your name" {...field} className="text-black bg-white" />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                )}

                {/* Only show email field if required */}
                {requireEmail && (
                  <FormField
                    control={form.control}
                    name="email"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className="text-gray-700 font-medium">Your Email</FormLabel>
                        <FormControl>
                          <Input
                            type="email"
                            placeholder="Enter your email"
                            {...field}
                            className="text-black bg-white"
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                )}
                
                {/* Phone number field - only shown if requirePhoneNumber is true */}
                {requirePhoneNumber && (
                  <FormField
                    control={form.control}
                    name="phone"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className="text-gray-700 font-medium">
                          Your Phone Number <span className="text-red-500">*</span>
                        </FormLabel>
                        <FormControl>
                          <Input
                            type="tel"
                            placeholder="Enter your phone number (required)"
                            {...field}
                            className="text-black bg-white"
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                )}
                
                {/* Pre-session fields - dynamically generated based on fetched fields */}
                {preSessionFields.length > 0 && (
                  <div className="space-y-4">
                    {preSessionFields.map((field: any) => {
                      const answerType = field.answer_type || 'text';
                      const fieldKey = `pre_session_${field.id}`;
                      return (
                        <FormField
                          key={field.id}
                          control={form.control}
                          name={fieldKey as any}
                          render={({ field: formField }) => (
                            <FormItem>
                              <FormLabel className="text-gray-700 font-medium">
                                {field.title}
                                {field.is_required && <span className="text-red-500 ml-1">*</span>}
                              </FormLabel>
                              <FormControl>
                                {answerType === 'select' && Array.isArray(field.options) ? (
                                  <select
                                    {...formField}
                                    className="text-black bg-white border rounded px-3 py-2 w-full"
                                  >
                                    <option value="">Select {field.title.toLowerCase()}</option>
                                    {field.options.map((opt: string) => (
                                      <option key={opt} value={opt}>{opt}</option>
                                    ))}
                                  </select>
                                ) : answerType === 'textarea' ? (
                                  <textarea
                                    {...formField}
                                    rows={3}
                                    className="text-black bg-white border rounded px-3 py-2 w-full"
                                    placeholder={`Enter ${field.title.toLowerCase()}`}
                                  />
                                ) : answerType === 'date' ? (
                                  <Input
                                    type="date"
                                    {...formField}
                                    className="text-black bg-white"
                                  />
                                ) : answerType === 'number' ? (
                                  <Input
                                    type="number"
                                    {...formField}
                                    className="text-black bg-white"
                                  />
                                ) : answerType === 'email' ? (
                                  <Input
                                    type="email"
                                    {...formField}
                                    className="text-black bg-white"
                                    placeholder={`Enter ${field.title.toLowerCase()}`}
                                  />
                                ) : answerType === 'phone' ? (
                                  <Input
                                    type="tel"
                                    {...formField}
                                    className="text-black bg-white"
                                    placeholder={`Enter ${field.title.toLowerCase()}`}
                                  />
                                ) : (
                                  <Input
                                    placeholder={`Enter ${field.title.toLowerCase()}`}
                                    {...formField}
                                    className="text-black bg-white"
                                  />
                                )}
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                      );
                    })}
                  </div>
                )}

                {/* Organization Legal Notice */}
                {organization?.legal_disclaimer && (
                  <div className="text-xs text-gray-500 mt-2" style={{ fontSize: "12px" }}>
                    {organization.legal_disclaimer}
                  </div>
                )}

                <Button
                  type="submit"
                  className="w-full mt-4"
                  disabled={isSubmitting || isLoadingFields}
                  style={{
                    backgroundColor: brandColor,
                    color: brandColor === "#ffffff" ? "#000000" : "#ffffff"
                  }}
                >
                  {isSubmitting ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Please wait...
                    </>
                  ) : isLoadingFields ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Loading...
                    </>
                  ) : (
                    agent?.start_button_text || 'Start'
                  )}
                </Button>

                {/* Powered by Hubflo - only shown if display_hubflo_branding is true or undefined */}
                {(organization?.display_hubflo_branding !== false) && (
                  <a 
                    href="https://hubflo.com/agents" 
                    target="_blank" 
                    rel="noopener noreferrer"
                    className="mt-16 flex items-center justify-center text-gray-400 text-xs hover:underline transition-all"
                  >
                    <div className="w-5 h-5 rounded-full overflow-hidden mr-1.5 flex-shrink-0">
                      <img 
                        src="https://gvaimfxjrywshlnkxrbi.supabase.co/storage/v1/object/public/image_library/public_images/logo%20squared%20hubflo.webp" 
                        alt="Hubflo Logo" 
                        className="w-full h-full object-cover"
                      />
                    </div>
                    Powered by Hubflo
                  </a>
                )}
              </form>
            </Form>
          </div>
        </div>
      </div>
    </div>
  );
};

export default PublicAgentAuthForm;
