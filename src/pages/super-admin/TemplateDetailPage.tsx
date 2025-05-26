import React, { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { ArrowLeft, Save, Trash2, Check, X } from "lucide-react";
import MainLayout from "@/components/layout/MainLayout";
import { SuperAdminLayout } from "@/components/super-admin/SuperAdminLayout";
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
    Form,
    FormControl,
    FormDescription,
    FormField,
    FormItem,
    FormLabel,
    FormMessage
} from "@/components/ui/form";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { fetchTemplateAgents, clearTemplateCache, getTemplateById, updateTemplate } from "@/services/templateService";
import { Tables } from "@/types/database.types";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";

type TemplateAgent = Tables<"agents">;

// Form validation schema
const templateFormSchema = z.object({
    title: z.string().min(1, "Title is required"),
    industry_id: z.string().optional(),
    persona_id: z.string().optional(),
    instructions: z.string().optional(),
    hidden_template_instructions: z.string().optional(),
    avatar_url: z.string().optional(),
    is_active: z.boolean().default(true),
    welcome_message: z.string().optional(),
    thank_you_message: z.string().optional(),
    agent_name: z.string().optional(),
});

const TemplateDetailPage = () => {
    const { id } = useParams<{ id: string }>();
    const navigate = useNavigate();
    const { toast } = useToast();
    const [template, setTemplate] = useState<TemplateAgent | null>(null);
    const [isLoading, setIsLoading] = useState(true);
    const [industries, setIndustries] = useState<Tables<"industries">[]>([]);
    const [personas, setPersonas] = useState<Tables<"personas">[]>([]);
    const [isEditing, setIsEditing] = useState(false);

    // Set up form with default values
    const form = useForm<z.infer<typeof templateFormSchema>>({
        resolver: zodResolver(templateFormSchema),
        defaultValues: {
            title: "",
            industry_id: "",
            persona_id: "",
            instructions: "",
            hidden_template_instructions: "",
            avatar_url: "",
            is_active: true,
            welcome_message: "",
            thank_you_message: "",
            agent_name: "",
        }
    });

    useEffect(() => {
        if (id) {
            fetchTemplate(id);
        }
    }, [id]);

    const fetchTemplate = async (templateId: string) => {
        try {
            setIsLoading(true);
            console.log(`Fetching template with ID: ${templateId}`);

            // Fetch industries and personas with type assertions
            const [industriesResponse, personasResponse] = await Promise.all([
                (supabase as any).from("industries").select("*").order("name"),
                (supabase as any).from("personas").select("*").order("avatar_name")
            ]);

            if (industriesResponse.error) throw industriesResponse.error;
            if (personasResponse.error) throw personasResponse.error;

            setIndustries(industriesResponse.data || [] as Tables<"industries">[]);
            setPersonas(personasResponse.data || [] as Tables<"personas">[]);

            // Fetch specific template
            const { data, error } = await getTemplateById(templateId);

            if (error) throw error;

            if (!data) {
                toast({
                    variant: "destructive",
                    title: "Template not found",
                    description: "Could not find the requested template"
                });
                navigate("/super-admin/templates");
                return;
            }

            // Set the template data and form values
            setTemplate(data as TemplateAgent);

            // Reset form with template values
            form.reset({
                title: data.title || "",
                industry_id: (data as any).industry_id || "",
                persona_id: (data as any).persona_id || "",
                instructions: data.instructions || "",
                hidden_template_instructions: (data as any).hidden_template_instructions || "",
                avatar_url: data.avatar_url || "",
                is_active: data.is_active || false,
                welcome_message: data.welcome_message || "",
                thank_you_message: data.thank_you_message || "",
                agent_name: data.agent_name || "",
            });

            console.log("Template loaded successfully");
        } catch (error) {
            console.error("Error fetching template:", error);
            toast({
                variant: "destructive",
                title: "Failed to load template",
                description: error instanceof Error ? error.message : "An unknown error occurred"
            });
        } finally {
            setIsLoading(false);
        }
    };

    const onSubmit = async (values: z.infer<typeof templateFormSchema>) => {
        if (!template) return;

        try {
            console.log("=== DEBUG: Template Update Started ===");
            console.log("Template ID:", template.id);
            console.log("Template is_template:", template.is_template);
            console.log("Template organization_id:", template.organization_id);
            console.log("Values to update:", values);

            // Debug: Check current user authentication
            const { data: { user }, error: authError } = await supabase.auth.getUser();
            console.log("Current user:", { user: user?.id, email: user?.email, authError });

            // Debug: Check if template exists and is accessible
            const { data: checkData, error: checkError } = await supabase
                .from("agents")
                .select("id, title, is_template, organization_id, created_by")
                .eq("id", template.id);
            
            console.log("Template accessibility check:", { checkData, checkError });

            // Debug: Check current user's super-admin status
            const { data: userCheck, error: userError } = await supabase
                .from("profiles")
                .select(`
                    id,
                    email,
                    organization_id,
                    organizations!inner(
                        id,
                        name,
                        is_super_admin
                    )
                `)
                .eq("id", user?.id);
            
            console.log("User super-admin check:", { userCheck, userError });

            // Debug: Test a simple select query to verify RLS is working
            const { data: rlsTest, error: rlsError } = await supabase
                .from("agents")
                .select("id, title")
                .eq("is_template", true)
                .limit(5);
            
            console.log("RLS test (can see templates):", { count: rlsTest?.length, rlsError });

            // Debug: Try a direct update test first
            console.log("=== Attempting direct update ===");
            const { data: directUpdate, error: directError } = await supabase
                .from("agents")
                .update({ 
                    title: values.title,
                    updated_at: new Date().toISOString()
                })
                .eq("id", template.id)
                .eq("is_template", true)
                .select();

            console.log("Direct update result:", { directUpdate, directError });

            if (directError) {
                console.error("Direct update failed:", directError);
                throw directError;
            }

            // If direct update worked, try the full update through service
            console.log("=== Attempting service update ===");
            const { data, error } = await updateTemplate(template.id, {
                title: values.title,
                instructions: values.instructions,
                avatar_url: values.avatar_url,
                is_active: values.is_active,
                welcome_message: values.welcome_message,
                thank_you_message: values.thank_you_message,
                agent_name: values.agent_name,
                hidden_template_instructions: values.hidden_template_instructions,
                industry_id: values.industry_id || null,
                persona_id: values.persona_id || null,
                updated_at: new Date().toISOString(),
            } as any);

            console.log("Service update result:", { data, error });

            if (error) throw error;

            // Update template state
            setTemplate(data as TemplateAgent);
            setIsEditing(false);

            toast({
                title: "Template updated",
                description: "Template has been saved successfully"
            });

            console.log("=== DEBUG: Template Update Completed Successfully ===");
        } catch (error) {
            console.error("=== DEBUG: Template Update Failed ===");
            console.error("Error details:", error);
            console.error("Error type:", typeof error);
            console.error("Error constructor:", error?.constructor?.name);
            
            if (error && typeof error === 'object') {
                console.error("Error properties:", Object.keys(error));
                console.error("Error message:", (error as any).message);
                console.error("Error code:", (error as any).code);
                console.error("Error details:", (error as any).details);
                console.error("Error hint:", (error as any).hint);
            }

            toast({
                variant: "destructive",
                title: "Failed to save template",
                description: error instanceof Error ? error.message : "An unknown error occurred"
            });
        }
    };

    const handleDelete = async () => {
        if (!template) return;

        // For now, just show a toast message
        toast({
            variant: "destructive",
            title: "Delete template",
            description: "Template deletion functionality is not implemented yet"
        });
    };

    const formatDate = (dateString: string) => {
        const date = new Date(dateString);
        return new Intl.DateTimeFormat('en-US', {
            year: 'numeric',
            month: 'short',
            day: 'numeric',
            hour: '2-digit',
            minute: '2-digit'
        }).format(date);
    };

    if (isLoading) {
        return (
            <MainLayout>
                <SuperAdminLayout
                    title="Template Details"
                    description="Loading template information..."
                >
                    <div className="flex items-center justify-center py-12">
                        <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent"></div>
                    </div>
                </SuperAdminLayout>
            </MainLayout>
        );
    }

    if (!template) {
        return (
            <MainLayout>
                <SuperAdminLayout
                    title="Template Not Found"
                    description="The requested template could not be found"
                >
                    <Button onClick={() => navigate("/super-admin/templates")}>
                        <ArrowLeft className="h-4 w-4 mr-2" />
                        Back to Templates
                    </Button>
                </SuperAdminLayout>
            </MainLayout>
        );
    }

    const actions = (
        <div className="flex gap-2">
            {isEditing ? (
                <>
                    <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setIsEditing(false)}
                    >
                        <X className="h-4 w-4 mr-2" />
                        Cancel
                    </Button>
                    <Button
                        size="sm"
                        onClick={form.handleSubmit(onSubmit)}
                    >
                        <Save className="h-4 w-4 mr-2" />
                        Save Changes
                    </Button>
                </>
            ) : (
                <>
                    <Button
                        variant="destructive"
                        size="sm"
                        onClick={handleDelete}
                    >
                        <Trash2 className="h-4 w-4 mr-2" />
                        Delete
                    </Button>
                    <Button
                        size="sm"
                        onClick={() => setIsEditing(true)}
                    >
                        Edit Template
                    </Button>
                </>
            )}
        </div>
    );

    return (
        <MainLayout>
            <SuperAdminLayout
                title={template.title}
                description={`Template ID: ${template.id}`}
                actions={actions}
            >
                <div className="mb-6">
                    <Button
                        variant="outline"
                        onClick={() => navigate("/super-admin/templates")}
                    >
                        <ArrowLeft className="h-4 w-4 mr-2" />
                        Back to Templates
                    </Button>
                </div>

                <Tabs defaultValue="details">
                    <TabsList>
                        <TabsTrigger value="details">Details</TabsTrigger>
                        <TabsTrigger value="configuration">Configuration</TabsTrigger>
                        <TabsTrigger value="messages">Messages</TabsTrigger>
                    </TabsList>

                    <TabsContent value="details" className="mt-6">
                        {isEditing ? (
                            <Form {...form}>
                                <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
                                    <Card>
                                        <CardHeader>
                                            <CardTitle>Template Details</CardTitle>
                                            <CardDescription>Basic information about this template</CardDescription>
                                        </CardHeader>
                                        <CardContent className="space-y-4">
                                            <FormField
                                                control={form.control}
                                                name="title"
                                                render={({ field }) => (
                                                    <FormItem>
                                                        <FormLabel>Title</FormLabel>
                                                        <FormControl>
                                                            <Input placeholder="Template title" {...field} />
                                                        </FormControl>
                                                        <FormMessage />
                                                    </FormItem>
                                                )}
                                            />

                                            <FormField
                                                control={form.control}
                                                name="industry_id"
                                                render={({ field }) => (
                                                    <FormItem>
                                                        <FormLabel>Industry</FormLabel>
                                                        <Select
                                                            onValueChange={field.onChange}
                                                            defaultValue={field.value}
                                                        >
                                                            <FormControl>
                                                                <SelectTrigger>
                                                                    <SelectValue placeholder="Select an industry" />
                                                                </SelectTrigger>
                                                            </FormControl>
                                                            <SelectContent>
                                                                {industries.map(industry => (
                                                                    <SelectItem key={industry.id} value={industry.id}>
                                                                        {industry.name}
                                                                    </SelectItem>
                                                                ))}
                                                            </SelectContent>
                                                        </Select>
                                                        <FormMessage />
                                                    </FormItem>
                                                )}
                                            />

                                            <FormField
                                                control={form.control}
                                                name="persona_id"
                                                render={({ field }) => (
                                                    <FormItem>
                                                        <FormLabel>Persona</FormLabel>
                                                        <Select
                                                            onValueChange={field.onChange}
                                                            defaultValue={field.value}
                                                        >
                                                            <FormControl>
                                                                <SelectTrigger>
                                                                    <SelectValue placeholder="Select a persona" />
                                                                </SelectTrigger>
                                                            </FormControl>
                                                            <SelectContent>
                                                                {personas.map(persona => (
                                                                    <SelectItem key={persona.id} value={persona.id}>
                                                                        {persona.avatar_name}
                                                                    </SelectItem>
                                                                ))}
                                                            </SelectContent>
                                                        </Select>
                                                        <FormMessage />
                                                    </FormItem>
                                                )}
                                            />

                                            <FormField
                                                control={form.control}
                                                name="is_active"
                                                render={({ field }) => (
                                                    <FormItem className="flex flex-row items-center justify-between rounded-lg border p-4">
                                                        <div className="space-y-0.5">
                                                            <FormLabel className="text-base">
                                                                Active Status
                                                            </FormLabel>
                                                            <FormDescription>
                                                                Whether this template is available for use
                                                            </FormDescription>
                                                        </div>
                                                        <FormControl>
                                                            <Switch
                                                                checked={field.value}
                                                                onCheckedChange={field.onChange}
                                                            />
                                                        </FormControl>
                                                    </FormItem>
                                                )}
                                            />
                                        </CardContent>
                                    </Card>
                                </form>
                            </Form>
                        ) : (
                            <Card>
                                <CardHeader>
                                    <CardTitle>Template Details</CardTitle>
                                    <CardDescription>Basic information about this template</CardDescription>
                                </CardHeader>
                                <CardContent className="space-y-4">
                                    <div>
                                        <h3 className="text-sm font-medium text-gray-500">Status</h3>
                                        <div className="mt-1">
                                            {template.is_active ? (
                                                <Badge variant="outline" className="bg-green-100 text-green-800">
                                                    <Check className="h-3 w-3 mr-1" /> Active
                                                </Badge>
                                            ) : (
                                                <Badge variant="secondary" className="bg-gray-100 text-gray-800">
                                                    <X className="h-3 w-3 mr-1" /> Inactive
                                                </Badge>
                                            )}
                                        </div>
                                    </div>

                                    <div>
                                        <h3 className="text-sm font-medium text-gray-500">Industry</h3>
                                        <p className="mt-1 text-sm">{(template as any).industry_id ? industries.find(i => i.id === (template as any).industry_id)?.name : "No Industry"}</p>
                                    </div>

                                    <div>
                                        <h3 className="text-sm font-medium text-gray-500">Persona</h3>
                                        <p className="mt-1 text-sm">{(template as any).persona_id ? personas.find(p => p.id === (template as any).persona_id)?.avatar_name : "No Persona"}</p>
                                    </div>

                                    <div>
                                        <h3 className="text-sm font-medium text-gray-500">Created</h3>
                                        <p className="mt-1 text-sm">{formatDate(template.created_at)}</p>
                                    </div>

                                    <div>
                                        <h3 className="text-sm font-medium text-gray-500">Last Updated</h3>
                                        <p className="mt-1 text-sm">{formatDate(template.updated_at)}</p>
                                    </div>

                                    <div>
                                        <h3 className="text-sm font-medium text-gray-500">Template ID</h3>
                                        <p className="mt-1 text-sm font-mono text-xs">{template.id}</p>
                                    </div>

                                    <div>
                                        <h3 className="text-sm font-medium text-gray-500">Created By</h3>
                                        <p className="mt-1 text-sm font-mono text-xs">{template.created_by}</p>
                                    </div>
                                </CardContent>
                            </Card>
                        )}
                    </TabsContent>

                    <TabsContent value="configuration" className="mt-6">
                        {isEditing ? (
                            <Form {...form}>
                                <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
                                    <Card>
                                        <CardHeader>
                                            <CardTitle>Template Configuration</CardTitle>
                                            <CardDescription>Advanced settings for this template</CardDescription>
                                        </CardHeader>
                                        <CardContent className="space-y-4">
                                            <FormField
                                                control={form.control}
                                                name="agent_name"
                                                render={({ field }) => (
                                                    <FormItem>
                                                        <FormLabel>Agent Name</FormLabel>
                                                        <FormControl>
                                                            <Input placeholder="Display name for this agent" {...field} value={field.value || ""} />
                                                        </FormControl>
                                                        <FormMessage />
                                                    </FormItem>
                                                )}
                                            />

                                            <FormField
                                                control={form.control}
                                                name="avatar_url"
                                                render={({ field }) => (
                                                    <FormItem>
                                                        <FormLabel>Avatar Icon</FormLabel>
                                                        <FormControl>
                                                            <Input placeholder="Icon name (e.g., Users, BarChart)" {...field} value={field.value || ""} />
                                                        </FormControl>
                                                        <FormDescription>
                                                            Use Lucide icon names (Users, BarChart, Shield, etc.)
                                                        </FormDescription>
                                                        <FormMessage />
                                                    </FormItem>
                                                )}
                                            />

                                            <FormField
                                                control={form.control}
                                                name="hidden_template_instructions"
                                                render={({ field }) => (
                                                    <FormItem>
                                                        <FormLabel>Hidden Template Instructions</FormLabel>
                                                        <FormControl>
                                                            <Textarea
                                                                placeholder="Internal instructions for template usage (not visible to end users)"
                                                                className="resize-none"
                                                                rows={4}
                                                                {...field}
                                                                value={field.value || ""}
                                                            />
                                                        </FormControl>
                                                        <FormDescription>
                                                            These instructions are only visible to administrators and help with template management.
                                                        </FormDescription>
                                                        <FormMessage />
                                                    </FormItem>
                                                )}
                                            />
                                        </CardContent>
                                    </Card>
                                </form>
                            </Form>
                        ) : (
                            <Card>
                                <CardHeader>
                                    <CardTitle>Template Configuration</CardTitle>
                                    <CardDescription>Advanced settings for this template</CardDescription>
                                </CardHeader>
                                <CardContent className="space-y-4">
                                    <div>
                                        <h3 className="text-sm font-medium text-gray-500">Agent Name</h3>
                                        <p className="mt-1 text-sm">{template.agent_name || "Not specified"}</p>
                                    </div>

                                    <div>
                                        <h3 className="text-sm font-medium text-gray-500">Avatar Icon</h3>
                                        <p className="mt-1 text-sm">{template.avatar_url || "Default"}</p>
                                    </div>

                                    <div>
                                        <h3 className="text-sm font-medium text-gray-500">Hidden Template Instructions</h3>
                                        <p className="mt-1 text-sm">{(template as any).hidden_template_instructions || "No special instructions"}</p>
                                        <p className="mt-1 text-xs text-gray-400">Admin-only field for template management</p>
                                    </div>
                                </CardContent>
                            </Card>
                        )}
                    </TabsContent>

                    <TabsContent value="messages" className="mt-6">
                        {isEditing ? (
                            <Form {...form}>
                                <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
                                    <Card>
                                        <CardHeader>
                                            <CardTitle>Message Templates</CardTitle>
                                            <CardDescription>Customize messages shown to users</CardDescription>
                                        </CardHeader>
                                        <CardContent className="space-y-4">
                                            <FormField
                                                control={form.control}
                                                name="welcome_message"
                                                render={({ field }) => (
                                                    <FormItem>
                                                        <FormLabel>Welcome Message</FormLabel>
                                                        <FormControl>
                                                            <Textarea
                                                                placeholder="Message shown when user starts a conversation"
                                                                className="resize-none"
                                                                rows={3}
                                                                {...field}
                                                                value={field.value || ""}
                                                            />
                                                        </FormControl>
                                                        <FormMessage />
                                                    </FormItem>
                                                )}
                                            />

                                            <FormField
                                                control={form.control}
                                                name="thank_you_message"
                                                render={({ field }) => (
                                                    <FormItem>
                                                        <FormLabel>Thank You Message</FormLabel>
                                                        <FormControl>
                                                            <Textarea
                                                                placeholder="Message shown at the end of a conversation"
                                                                className="resize-none"
                                                                rows={3}
                                                                {...field}
                                                                value={field.value || ""}
                                                            />
                                                        </FormControl>
                                                        <FormMessage />
                                                    </FormItem>
                                                )}
                                            />

                                            <FormField
                                                control={form.control}
                                                name="instructions"
                                                render={({ field }) => (
                                                    <FormItem>
                                                        <FormLabel>Agent Instructions</FormLabel>
                                                        <FormControl>
                                                            <Textarea
                                                                placeholder="Instructions for the AI agent"
                                                                className="resize-none"
                                                                rows={6}
                                                                {...field}
                                                                value={field.value || ""}
                                                            />
                                                        </FormControl>
                                                        <FormMessage />
                                                    </FormItem>
                                                )}
                                            />
                                        </CardContent>
                                    </Card>
                                </form>
                            </Form>
                        ) : (
                            <Card>
                                <CardHeader>
                                    <CardTitle>Message Templates</CardTitle>
                                    <CardDescription>Customize messages shown to users</CardDescription>
                                </CardHeader>
                                <CardContent className="space-y-4">
                                    <div>
                                        <h3 className="text-sm font-medium text-gray-500">Welcome Message</h3>
                                        <p className="mt-1 text-sm p-3 bg-gray-50 rounded-md">
                                            {template.welcome_message || "No welcome message configured"}
                                        </p>
                                    </div>

                                    <div>
                                        <h3 className="text-sm font-medium text-gray-500">Thank You Message</h3>
                                        <p className="mt-1 text-sm p-3 bg-gray-50 rounded-md">
                                            {template.thank_you_message || "No thank you message configured"}
                                        </p>
                                    </div>

                                    <div>
                                        <h3 className="text-sm font-medium text-gray-500">Agent Instructions</h3>
                                        <p className="mt-1 text-sm p-3 bg-gray-50 rounded-md whitespace-pre-wrap">
                                            {template.instructions || "No instructions configured"}
                                        </p>
                                    </div>
                                </CardContent>
                            </Card>
                        )}
                    </TabsContent>
                </Tabs>
            </SuperAdminLayout>
        </MainLayout>
    );
};

export default TemplateDetailPage; 