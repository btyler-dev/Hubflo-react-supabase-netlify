import React, { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Plus, RefreshCw, Search, Pencil, Trash2, Eye, Check, X, MoreHorizontal, Users, ExternalLink } from "lucide-react";
import MainLayout from "@/components/layout/MainLayout";
import { SuperAdminLayout } from "@/components/super-admin/SuperAdminLayout";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { fetchTemplateAgents, clearTemplateCache } from "@/services/templateService";
// Note: Database types import may be unavailable
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/contexts/AuthContext";
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from "@/components/ui/table";
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Badge } from "@/components/ui/badge";
import { supabase } from "@/integrations/supabase/client";

type TemplateAgent = {
    id: string;
    title: string | null;
    description: string | null;
    organization_id: string;
    is_template: boolean | null;
    is_active: boolean | null;
    created_at: string;
    industries?: {
        id: string;
        name: string;
        emoji: string | null;
    } | null;
    personas?: {
        id: string;
        avatar_name: string | null;
        type: string | null;
    } | null;
    organizations?: {
        id: string;
        name: string;
    } | null;
};

const TemplateManagerPage = () => {
    const [templates, setTemplates] = useState<TemplateAgent[]>([]);
    const [filteredTemplates, setFilteredTemplates] = useState<TemplateAgent[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [isRefreshing, setIsRefreshing] = useState(false);
    const [searchTerm, setSearchTerm] = useState("");
    const [industries, setIndustries] = useState<{id: string; name: string; emoji: string | null; description?: string}[]>([]);
    const { toast } = useToast();
    const { organization } = useAuth();
    const navigate = useNavigate();

    useEffect(() => {
        fetchTemplates();
    }, []);

    useEffect(() => {
        filterTemplates();
    }, [searchTerm, templates]);

    const fetchTemplates = async () => {
        try {
            setIsLoading(true);
            console.log("Fetching template agents...");

            // Fetch templates with industry, persona, and organization relationships
            const { data, error } = await supabase
                .from("agents")
                .select(`
                    *,
                    industries (id, name, emoji),
                    personas (id, avatar_name, type),
                    organizations (id, name)
                `)
                .eq("is_template", true)
                .order("created_at", { ascending: false });

            if (error) throw error;

            const templatesWithDefaults = (data || []).map((template: any) => ({
                ...template,
                industries: template.industries || null,
                personas: template.personas || null,
                organizations: template.organizations || null
            })) as TemplateAgent[];

            // Extract unique industries
            const uniqueIndustries = Array.from(
                new Map(
                    templatesWithDefaults
                        .filter(t => t.industries)
                        .map(t => [t.industries!.id, t.industries!])
                ).values()
            );

            setTemplates(templatesWithDefaults);
            setFilteredTemplates(templatesWithDefaults);
            setIndustries(uniqueIndustries);

            console.log(`Fetched ${templatesWithDefaults.length} templates`);
        } catch (error: any) {
            console.error("Error fetching templates:", error);
            toast({
                variant: "destructive",
                title: "Failed to load templates",
                description: error instanceof Error ? error.message : "An unknown error occurred"
            });
        } finally {
            setIsLoading(false);
        }
    };

    const filterTemplates = () => {
        if (!searchTerm.trim()) {
            setFilteredTemplates(templates);
            return;
        }

        const term = searchTerm.toLowerCase().trim();
        const filtered = templates.filter(template => {
            const titleMatch = template.title?.toLowerCase().includes(term);
            const descMatch = template.description?.toLowerCase().includes(term);
            const industryMatch = (template.industries?.name ?? "").toLowerCase().includes(term);
            const personaMatch = 
              (template.personas?.avatar_name ?? "").toLowerCase().includes(term) ||
              (template.personas?.type ?? "").toLowerCase().includes(term);
            const idMatch = template.id?.toLowerCase().includes(term);

            return titleMatch || descMatch || industryMatch || personaMatch || idMatch;
        });

        setFilteredTemplates(filtered);
    };

    const handleRefresh = async () => {
        setIsRefreshing(true);
        clearTemplateCache();
        await fetchTemplates();
        toast({
            title: "Templates refreshed",
            description: "Template data has been updated",
        });
        setIsRefreshing(false);
    };

    const handleSearch = (e: React.ChangeEvent<HTMLInputElement>) => {
        setSearchTerm(e.target.value);
    };

    const formatDate = (dateString: string) => {
        const date = new Date(dateString);
        return new Intl.DateTimeFormat('en-US', {
            year: 'numeric',
            month: 'short',
            day: 'numeric'
        }).format(date);
    };

    const handleViewTemplate = (template: TemplateAgent) => {
        navigate(`/super-admin/templates/${template.id}`);
    };

    const handleEditTemplate = (template: TemplateAgent) => {
        navigate(`/super-admin/templates/${template.id}`);
    };

    const handleDeleteTemplate = (template: TemplateAgent) => {
        toast({
            variant: "destructive",
            title: "Delete template",
            description: `This would delete template: ${template.title}`
        });
    };

    const handleNewTemplate = () => {
        toast({
            title: "New Template",
            description: "Template creation functionality not implemented yet."
        });
        // In the future, implement navigation to a create page or show a modal
        // You could create a new route in App.tsx for template creation
        // such as navigate("/super-admin/templates/create")
    };

    const handleAgentNameClick = (template: TemplateAgent) => {
        // Only redirect if the template belongs to the same organization as the current user
        if (organization && template.organization_id === organization.id) {
            navigate(`/agents/${template.id}`);
        }
    };

    const isClickable = (template: TemplateAgent) => {
        return organization && template.organization_id === organization.id;
    };

    return (
        <MainLayout>
            <SuperAdminLayout
                title="Template Manager"
                description="Manage and organize agent templates for all organizations"
            >
                <Tabs defaultValue="templates">
                    <div className="flex justify-between items-center mb-6">
                        <TabsList>
                            <TabsTrigger value="templates">Templates</TabsTrigger>
                            <TabsTrigger value="industries">Industries</TabsTrigger>
                        </TabsList>

                        <div className="flex gap-2">
                            <Button
                                variant="outline"
                                size="sm"
                                onClick={handleRefresh}
                                disabled={isRefreshing}
                            >
                                <RefreshCw className={`h-4 w-4 mr-2 ${isRefreshing ? "animate-spin" : ""}`} />
                                Refresh
                            </Button>
                            <Button size="sm" onClick={handleNewTemplate}>
                                <Plus className="h-4 w-4 mr-2" />
                                New Template
                            </Button>
                        </div>
                    </div>

                    <TabsContent value="templates">
                        <Card>
                            <CardHeader>
                                <CardTitle>Agent Templates</CardTitle>
                                <CardDescription>
                                    Browse and manage templates that organizations can use to quickly create agents
                                </CardDescription>
                                <div className="relative w-full max-w-sm mt-4">
                                    <Search className="absolute left-2 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                                    <Input
                                        placeholder="Search templates..."
                                        className="pl-8"
                                        value={searchTerm}
                                        onChange={handleSearch}
                                    />
                                </div>
                            </CardHeader>
                            <CardContent>
                                {isLoading ? (
                                    <div className="flex items-center justify-center py-8">
                                        <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent"></div>
                                    </div>
                                ) : filteredTemplates.length === 0 ? (
                                    <div className="text-center py-8 text-muted-foreground">
                                        {searchTerm
                                            ? `No templates found matching "${searchTerm}"`
                                            : "No templates available"}
                                    </div>
                                ) : (
                                    <div className="rounded-md border">
                                        <Table>
                                                                                    <TableHeader>
                                            <TableRow>
                                                <TableHead>Name</TableHead>
                                                <TableHead>Organization</TableHead>
                                                <TableHead>Persona</TableHead>
                                                <TableHead>Industry</TableHead>
                                                <TableHead>Created</TableHead>
                                                <TableHead>Status</TableHead>
                                                <TableHead className="text-right">Actions</TableHead>
                                            </TableRow>
                                        </TableHeader>
                                            <TableBody>
                                                {filteredTemplates.map((template) => (
                                                    <TableRow key={template.id}>
                                                        <TableCell className="font-medium">
                                                            <div className="flex items-center gap-2">
                                                                <div className="w-8 h-8 bg-primary/10 rounded-md flex items-center justify-center">
                                                                    <Users className="h-4 w-4 text-primary" />
                                                                </div>
                                                                <div>
                                                                    <div 
                                                                        className={`font-medium ${isClickable(template) ? 'text-primary cursor-pointer hover:underline flex items-center gap-1' : ''}`}
                                                                        onClick={() => handleAgentNameClick(template)}
                                                                    >
                                                                        {template.title}
                                                                        {isClickable(template) && <ExternalLink className="h-3 w-3" />}
                                                                    </div>
                                                                    <div className="text-xs text-muted-foreground truncate max-w-[300px]">
                                                                        {template.description || "No description"}
                                                                    </div>
                                                                </div>
                                                            </div>
                                                        </TableCell>
                                                        <TableCell>
                                                            {template.organizations ? (
                                                                <Badge variant="outline" className="bg-gray-50 text-gray-700">
                                                                    {template.organizations.name}
                                                                </Badge>
                                                            ) : (
                                                                <Badge variant="secondary">Unknown Organization</Badge>
                                                            )}
                                                        </TableCell>
                                                        <TableCell>
                                                            {template.personas ? (
                                                                <Badge variant="outline" className="bg-blue-50 text-blue-700">
                                                                    👤 {template.personas.avatar_name}
                                                                </Badge>
                                                            ) : (
                                                                <Badge variant="secondary">No Persona</Badge>
                                                            )}
                                                        </TableCell>
                                                        <TableCell>
                                                            {template.industries ? (
                                                                <Badge variant="outline">
                                                                    {template.industries.emoji} {template.industries.name}
                                                                </Badge>
                                                            ) : (
                                                                <Badge variant="secondary">No Industry</Badge>
                                                            )}
                                                        </TableCell>
                                                        <TableCell>{formatDate(template.created_at)}</TableCell>
                                                        <TableCell>
                                                            <div className="flex items-center gap-2">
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
                                                        </TableCell>
                                                        <TableCell className="text-right">
                                                            <DropdownMenu>
                                                                <DropdownMenuTrigger asChild>
                                                                    <Button variant="ghost" className="h-8 w-8 p-0">
                                                                        <span className="sr-only">Open menu</span>
                                                                        <MoreHorizontal className="h-4 w-4" />
                                                                    </Button>
                                                                </DropdownMenuTrigger>
                                                                <DropdownMenuContent align="end">
                                                                    <DropdownMenuItem onClick={() => handleViewTemplate(template)}>
                                                                        <Eye className="h-4 w-4 mr-2" /> View
                                                                    </DropdownMenuItem>
                                                                    <DropdownMenuItem onClick={() => handleEditTemplate(template)}>
                                                                        <Pencil className="h-4 w-4 mr-2" /> Edit
                                                                    </DropdownMenuItem>
                                                                    <DropdownMenuItem
                                                                        onClick={() => handleDeleteTemplate(template)}
                                                                        className="text-red-600"
                                                                    >
                                                                        <Trash2 className="h-4 w-4 mr-2" /> Delete
                                                                    </DropdownMenuItem>
                                                                </DropdownMenuContent>
                                                            </DropdownMenu>
                                                        </TableCell>
                                                    </TableRow>
                                                ))}
                                            </TableBody>
                                        </Table>
                                    </div>
                                )}
                            </CardContent>
                        </Card>
                    </TabsContent>

                    <TabsContent value="industries">
                        <Card>
                            <CardHeader>
                                <CardTitle>Template Industries</CardTitle>
                                <CardDescription>
                                    Overview of industries represented in agent templates
                                </CardDescription>
                            </CardHeader>
                            <CardContent>
                                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                                    {industries.map((industry) => {
                                        const count = templates.filter(t => t.industries?.id === industry.id).length;
                                        return (
                                            <Card key={industry.id} className="overflow-hidden">
                                                <CardHeader className="pb-2">
                                                    <CardTitle className="text-lg flex items-center gap-2">
                                                        <span className="text-2xl">{industry.emoji}</span>
                                                        {industry.name}
                                                    </CardTitle>
                                                </CardHeader>
                                                <CardContent>
                                                    <p className="text-sm text-muted-foreground">
                                                        Contains {count} template{count !== 1 ? 's' : ''}
                                                    </p>
                                                    {industry.description && (
                                                        <p className="text-xs text-muted-foreground mt-1">
                                                            {industry.description}
                                                        </p>
                                                    )}
                                                </CardContent>
                                            </Card>
                                        );
                                    })}
                                </div>
                            </CardContent>
                        </Card>
                    </TabsContent>
                </Tabs>
            </SuperAdminLayout>
        </MainLayout>
    );
};

export default TemplateManagerPage; 