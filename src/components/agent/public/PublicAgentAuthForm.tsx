
import React, { useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar";
import { useSearchParams } from "react-router-dom";

const formSchema = z.object({
  name: z.string().min(2, "Name must be at least 2 characters"),
  email: z.string().email("Please enter a valid email address"),
});

interface PublicAgentAuthFormProps {
  onSubmit: (data: z.infer<typeof formSchema>) => void;
  agent?: any;
  organization?: any;
  isEmbedded?: boolean;
}

const PublicAgentAuthForm: React.FC<PublicAgentAuthFormProps> = ({ 
  onSubmit, 
  agent,
  organization,
  isEmbedded = false
}) => {
  const [searchParams] = useSearchParams();
  const isEmbeddedParam = searchParams.get('embed') === 'true';
  const actuallyEmbedded = isEmbedded || isEmbeddedParam;
  
  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      name: "",
      email: "",
    },
  });

  const handleSubmit = (data: z.infer<typeof formSchema>) => {
    onSubmit(data);
    
    // If embedded, also send a message to the parent window
    if (actuallyEmbedded && window.parent !== window) {
      window.parent.postMessage({
        type: 'auth_complete',
        agentId: agent?.public_id,
        userData: data
      }, '*');
    }
  };
  
  // Get branding elements
  const brandColor = organization?.brand_color || agent?.organization?.brand_color || "#060520";
  const logoUrl = organization?.logo_url || agent?.organization?.logo_url || agent?.avatar_url;
  const bannerUrl = organization?.banner_url || agent?.organization?.banner_url;
  const agentName = agent?.title || "AI Assistant";
  const organizationName = organization?.name || agent?.organization?.name || "";
  
  return (
    <div className="flex min-h-full w-full items-center justify-center">
      <div className="w-full max-w-md bg-white rounded-lg shadow-lg overflow-hidden">
        {/* Header */}
        <div 
          className="p-4 flex items-center gap-3"
          style={{ backgroundColor: brandColor, color: brandColor === "#ffffff" ? "#000000" : "#ffffff" }}
        >
          <Avatar className="h-10 w-10 bg-white p-0.5">
            <AvatarImage src={logoUrl} alt={organizationName || agentName} />
            <AvatarFallback style={{ backgroundColor: brandColor }}>
              {(organizationName || agentName || "A").substring(0, 2)}
            </AvatarFallback>
          </Avatar>
          <div>
            <h2 className="font-semibold text-xl">{agentName}</h2>
            {organizationName && <p className="text-sm opacity-90">{organizationName}</p>}
          </div>
        </div>
        
        {/* Banner if available */}
        {bannerUrl && (
          <div className="w-full h-32 overflow-hidden">
            <img 
              src={bannerUrl} 
              alt={`${organizationName || agentName} banner`}
              className="w-full h-full object-cover"
            />
          </div>
        )}
        
        {/* Legal disclaimer if available */}
        {organization?.legal_disclaimer && (
          <div className="w-full px-4 py-2 text-xs text-center bg-gray-100 text-gray-600">
            {organization.legal_disclaimer}
          </div>
        )}
        
        {/* Form */}
        <div className="p-6">
          <h3 className="text-2xl font-bold mb-2" style={{ color: brandColor }}>
            Welcome!
          </h3>
          <p className="text-gray-700 mb-6">
            Please provide your information to chat with {agentName}.
          </p>
          
          <Form {...form}>
            <form onSubmit={form.handleSubmit(handleSubmit)} className="space-y-4">
              <FormField
                control={form.control}
                name="name"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-gray-700 font-medium">Your Name</FormLabel>
                    <FormControl>
                      <Input placeholder="Enter your name" {...field} className="text-black" />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              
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
                        className="text-black" 
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              
              <Button 
                type="submit" 
                className="w-full mt-6"
                style={{
                  backgroundColor: brandColor,
                  color: brandColor === "#ffffff" ? "#000000" : "#ffffff"
                }}
              >
                Start Chatting
              </Button>
            </form>
          </Form>
        </div>
      </div>
    </div>
  );
};

export default PublicAgentAuthForm;
