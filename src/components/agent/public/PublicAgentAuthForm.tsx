import React, { useState, useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { useSearchParams } from "react-router-dom";
import { X, Loader2 } from "lucide-react";

// Create base schema with required fields
const baseSchema = {
  name: z.string().min(2, "Name must be at least 2 characters"),
  email: z.string().email("Please enter a valid email address"),
};

// We'll dynamically create the schema based on whether phone is required
const createFormSchema = (requirePhone = false) => {
  return z.object({
    ...baseSchema,
    ...(requirePhone ? {
      phone: z.string().min(7, "Please enter a valid phone number")
    } : {
      phone: z.string().optional()
    })
  });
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
  const actuallyEmbedded = isEmbedded || isEmbeddedParam;
  const shouldHideHeader = hideHeaderParam || (isEmbedded || isEmbeddedParam); // Hide header if embedded or explicitly requested

  const [isSubmitting, setIsSubmitting] = useState(false);
  
  // Check if phone number is required based on agent settings
  const requirePhoneNumber = agent?.contact_info?.requirePhoneNumber === true;
  
  // Create the appropriate form schema based on phone requirement
  const formSchema = createFormSchema(requirePhoneNumber);
  
  // Set up form with dynamic schema
  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      name: "",
      email: "",
      phone: ""
    },
  });

  // If the requirement changes, reset the validation
  useEffect(() => {
    form.reset(form.getValues());
  }, [requirePhoneNumber]);

  const handleSubmit = async (data: z.infer<typeof formSchema>) => {
    try {
      setIsSubmitting(true);
      await onSubmit(data);

      // If embedded, also send a message to the parent window
      if (actuallyEmbedded && window.parent !== window) {
        window.parent.postMessage({
          type: 'auth_complete',
          agentId: agent?.public_id,
          userData: data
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

  return (
    <div
      className="flex items-center justify-center min-h-screen w-full px-4"
      style={{
        background: `linear-gradient(to bottom, ${brandColor}20 0%, #ffffff 100%)`
      }}
    >
      {/* Container */}
      <div className="w-full max-w-md mx-auto rounded-[7px] overflow-hidden bg-white shadow-lg">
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
              <span className="font-medium text-xl">{displayName}</span>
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
              alt={`${displayName} banner`}
              className="w-full h-full object-cover max-h-[140px]"
            />
          </div>
        )}

        {/* Form Section with white background */}
        <div className="w-full px-6 py-8 bg-white">
          {/* Form Heading - Left aligned */}
          <h3 className="text-2xl font-bold mb-2" style={{ color: brandColor }}>
            Welcome!
          </h3>
          <p className="text-gray-700 mb-6">
            Please provide your information to chat with {displayName}.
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
              
              {/* Phone number field - shown always but only required if requirePhoneNumber is true */}
              <FormField
                control={form.control}
                name="phone"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-gray-700 font-medium">
                      Your Phone Number {requirePhoneNumber && <span className="text-red-500">*</span>}
                    </FormLabel>
                    <FormControl>
                      <Input
                        type="tel"
                        placeholder={requirePhoneNumber ? "Enter your phone number (required)" : "Enter your phone number (optional)"}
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
                disabled={isSubmitting}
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
                ) : (
                  'Start'
                )}
              </Button>
            </form>
          </Form>
        </div>
      </div>
    </div>
  );
};

export default PublicAgentAuthForm;
