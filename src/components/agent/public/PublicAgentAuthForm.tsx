
import React from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { useSearchParams } from "react-router-dom";
import { X } from "lucide-react";

const formSchema = z.object({
  name: z.string().min(2, "Name must be at least 2 characters"),
  email: z.string().email("Please enter a valid email address"),
});

interface PublicAgentAuthFormProps {
  onSubmit: (data: z.infer<typeof formSchema>) => void;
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
  const actuallyEmbedded = isEmbedded || isEmbeddedParam;
  const shouldHideHeader = hideHeaderParam || (isEmbedded || isEmbeddedParam); // Hide header if embedded or explicitly requested
  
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
  const bannerUrl = organization?.banner_url || agent?.organization?.banner_url;
  const agentName = agent?.title || "AI Assistant";
  
  return (
    <div className="w-full flex flex-col">
      {/* Header with close button - only show if not hidden */}
      {!shouldHideHeader && (
        <div 
          className="w-full flex items-center justify-between p-4"
          style={{ 
            backgroundColor: brandColor,
            color: brandColor === "#ffffff" || brandColor === "#fff" ? "#000000" : "#ffffff" 
          }}
        >
          <div className="flex items-center gap-3">
            <span className="font-medium text-xl">{agentName}</span>
          </div>
          {onClose && (
            <button
              onClick={onClose}
              className="p-2 rounded-full hover:bg-white/20 transition-colors"
            >
              <X size={24} />
            </button>
          )}
        </div>
      )}
      
      {/* Banner if available */}
      {bannerUrl && (
        <div className="w-full h-40 overflow-hidden">
          <img 
            src={bannerUrl} 
            alt={`${agentName} banner`}
            className="w-full h-full object-cover"
          />
        </div>
      )}
      
      <div className="w-full max-w-md mx-auto px-4 py-8">
        {/* Legal disclaimer if available */}
        {organization?.legal_disclaimer && (
          <div className="w-full px-4 py-2 text-xs text-center bg-gray-100 text-gray-600 mb-6 rounded">
            {organization.legal_disclaimer}
          </div>
        )}
        
        {/* Form */}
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
  );
};

export default PublicAgentAuthForm;
