import React, { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Plus, RefreshCw, Search, Pencil, Trash2, Eye, Check, X, MoreHorizontal, Users } from "lucide-react";
import MainLayout from "@/components/layout/MainLayout";
import { SuperAdminLayout } from "@/components/super-admin/SuperAdminLayout";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { fetchTemplateAgents, clearTemplateCache } from "@/services/templateService";
import { Tables } from "@/types/database.types";
import { useToast } from "@/hooks/use-toast";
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

type TemplateAgent = Tables<"agents">;

const TemplateManagerPage = () => {
    const [templates, setTemplates] = useState<TemplateAgent[]>([]);
    const [filteredTemplates, setFilteredTemplates] = useState<TemplateAgent[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [isRefreshing, setIsRefreshing] = useState(false);
    const [searchTerm, setSearchTerm] = useState("");
    const [categories, setCategories] = useState<string[]>([]);
    const { toast } = useToast();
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

            const { data, error } = await fetchTemplateAgents({ is_template: true });

            if (error) throw error;

            if (!data) {
                setTemplates([]);
                setFilteredTemplates([]);
                return;
            }

            const templatesWithDefaults = data.map((template: Partial<TemplateAgent>) => ({
                ...template,
                category: template.category || "Unknown",
                banner: template.banner || null
            })) as TemplateAgent[];

            // Extract unique categories
            const uniqueCategories = Array.from(
                new Set(templatesWithDefaults.map(t => t.category || "Unknown"))
            );

            setTemplates(templatesWithDefaults);
            setFilteredTemplates(templatesWithDefaults);
            setCategories(uniqueCategories);

            console.log(`Fetched ${templatesWithDefaults.length} templates`);
        } catch (error) {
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
            const categoryMatch = template.category?.toLowerCase().includes(term);
            const idMatch = template.id?.toLowerCase().includes(term);

            return titleMatch || descMatch || categoryMatch || idMatch;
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
                            <TabsTrigger value="categories">Categories</TabsTrigger>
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
                                                    <TableHead>Category</TableHead>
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
                                                                    <div className="font-medium">{template.title}</div>
                                                                    <div className="text-xs text-muted-foreground truncate max-w-[300px]">
                                                                        {template.description || "No description"}
                                                                    </div>
                                                                </div>
                                                            </div>
                                                        </TableCell>
                                                        <TableCell>
                                                            <Badge variant="outline">{template.category}</Badge>
                                                        </TableCell>
                                                        <TableCell>{formatDate(template.created_at)}</TableCell>
                                                        <TableCell>
                                                            <div className="flex items-center gap-2">
                                                                {template.is_active ? (
                                                                    <Badge variant="success" className="bg-green-100 text-green-800">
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

                    <TabsContent value="categories">
                        <Card>
                            <CardHeader>
                                <CardTitle>Template Categories</CardTitle>
                                <CardDescription>
                                    Manage categories for organizing agent templates
                                </CardDescription>
                            </CardHeader>
                            <CardContent>
                                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                                    {categories.map((category) => {
                                        const count = templates.filter(t => t.category === category).length;
                                        return (
                                            <Card key={category} className="overflow-hidden">
                                                <CardHeader className="pb-2">
                                                    <CardTitle className="text-lg">{category}</CardTitle>
                                                </CardHeader>
                                                <CardContent>
                                                    <p className="text-sm text-muted-foreground">
                                                        Contains {count} template{count !== 1 ? 's' : ''}
                                                    </p>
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