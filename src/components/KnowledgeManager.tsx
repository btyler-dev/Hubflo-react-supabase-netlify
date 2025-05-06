import React, { useState, useEffect } from 'react';
import { useSupabaseClient } from '@supabase/auth-helpers-react';
import { v4 as uuidv4 } from 'uuid';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Textarea } from './ui/textarea';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from './ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from './ui/tabs';
import { Label } from './ui/label';
import { useToast } from './ui/use-toast';
import { Database } from '@/types/database.types';
import { EmbeddingMetadata } from '@/services/embeddingService';

interface KnowledgeItem {
    id: string;
    title: string;
    content: string;
    document_type: string;
    source: string;
    created_at: string;
}

export function KnowledgeManager({ organizationId }: { organizationId: string }) {
    const [knowledgeItems, setKnowledgeItems] = useState<KnowledgeItem[]>([]);
    const [title, setTitle] = useState('');
    const [content, setContent] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const [searchTerm, setSearchTerm] = useState('');
    const [file, setFile] = useState<File | null>(null);

    const supabase = useSupabaseClient<Database>();
    const { toast } = useToast();

    // Fetch existing knowledge items
    useEffect(() => {
        async function fetchKnowledgeItems() {
            if (!organizationId) return;

            setIsLoading(true);

            try {
                const { data, error } = await supabase
                    .from('embeddings')
                    .select('*')
                    .eq('organization_id', organizationId)
                    .eq('document_type', 'faq')
                    .order('created_at', { ascending: false });

                if (error) throw error;

                setKnowledgeItems(data || []);
            } catch (error) {
                console.error('Error fetching knowledge items:', error);
                toast({
                    title: 'Error fetching knowledge',
                    description: 'Failed to load knowledge items.',
                    variant: 'destructive',
                });
            } finally {
                setIsLoading(false);
            }
        }

        fetchKnowledgeItems();
    }, [organizationId, supabase, toast]);

    // Add new knowledge item via direct text input
    const handleAddKnowledgeItem = async () => {
        if (!title.trim() || !content.trim()) {
            toast({
                title: 'Missing information',
                description: 'Please provide both a title and content.',
                variant: 'destructive',
            });
            return;
        }

        setIsLoading(true);

        try {
            // Generate a unique ID
            const id = uuidv4();

            // Send request to add knowledge
            const response = await fetch('/api/embeddings', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    id,
                    text: `${title}\n\n${content}`,
                    meta: {
                        document_type: 'faq',
                        source: `manual-${id}`,
                        organization_id: organizationId,
                    } as EmbeddingMetadata,
                }),
            });

            if (!response.ok) {
                const error = await response.json();
                throw new Error(error.message || 'Failed to add knowledge item');
            }

            // Add to local state
            setKnowledgeItems([
                {
                    id,
                    title,
                    content,
                    document_type: 'faq',
                    source: `manual-${id}`,
                    created_at: new Date().toISOString(),
                },
                ...knowledgeItems,
            ]);

            // Reset form
            setTitle('');
            setContent('');

            toast({
                title: 'Knowledge added',
                description: 'Your knowledge item has been added and will be used to ground AI responses.',
            });
        } catch (error) {
            console.error('Error adding knowledge item:', error);
            toast({
                title: 'Error adding knowledge',
                description: error instanceof Error ? error.message : 'An unknown error occurred',
                variant: 'destructive',
            });
        } finally {
            setIsLoading(false);
        }
    };

    // Handle file upload for document ingestion
    const handleFileUpload = async () => {
        if (!file) {
            toast({
                title: 'No file selected',
                description: 'Please select a file to upload.',
                variant: 'destructive',
            });
            return;
        }

        setIsLoading(true);

        try {
            // Create a FormData object
            const formData = new FormData();
            formData.append('file', file);
            formData.append('organizationId', organizationId);

            // Send request to process file
            const response = await fetch('/api/embeddings/file', {
                method: 'POST',
                body: formData,
            });

            if (!response.ok) {
                const error = await response.json();
                throw new Error(error.message || 'Failed to process file');
            }

            // Get the result
            const result = await response.json();

            toast({
                title: 'File processed',
                description: `Successfully processed ${result.chunks || 1} chunks from your file.`,
            });

            // Reset file input
            setFile(null);

            // Refresh the list
            const { data } = await supabase
                .from('embeddings')
                .select('*')
                .eq('organization_id', organizationId)
                .eq('document_type', 'doc')
                .order('created_at', { ascending: false });

            setKnowledgeItems([...(data || []), ...knowledgeItems]);
        } catch (error) {
            console.error('Error processing file:', error);
            toast({
                title: 'Error processing file',
                description: error instanceof Error ? error.message : 'An unknown error occurred',
                variant: 'destructive',
            });
        } finally {
            setIsLoading(false);
        }
    };

    // Delete a knowledge item
    const handleDeleteItem = async (id: string) => {
        if (!confirm('Are you sure you want to delete this knowledge item?')) {
            return;
        }

        try {
            // Delete from database
            const { error } = await supabase
                .from('embeddings')
                .delete()
                .eq('id', id);

            if (error) throw error;

            // Update local state
            setKnowledgeItems(knowledgeItems.filter(item => item.id !== id));

            toast({
                title: 'Item deleted',
                description: 'Knowledge item has been removed.',
            });
        } catch (error) {
            console.error('Error deleting knowledge item:', error);
            toast({
                title: 'Error deleting item',
                description: 'Failed to delete knowledge item.',
                variant: 'destructive',
            });
        }
    };

    // Filter knowledge items based on search term
    const filteredItems = knowledgeItems.filter(item =>
        item.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
        item.content.toLowerCase().includes(searchTerm.toLowerCase())
    );

    return (
        <div className="space-y-6">
            <h2 className="text-2xl font-bold">Knowledge Management</h2>
            <p className="text-muted-foreground">
                Add knowledge to your AI agents. This information will be used to ground AI responses.
            </p>

            <Tabs defaultValue="add">
                <TabsList>
                    <TabsTrigger value="add">Add Knowledge</TabsTrigger>
                    <TabsTrigger value="file">Upload File</TabsTrigger>
                    <TabsTrigger value="browse">Browse Knowledge</TabsTrigger>
                </TabsList>

                <TabsContent value="add" className="space-y-4 pt-4">
                    <div className="grid gap-4">
                        <div className="grid gap-2">
                            <Label htmlFor="title">Title</Label>
                            <Input
                                id="title"
                                value={title}
                                onChange={(e) => setTitle(e.target.value)}
                                placeholder="Enter a descriptive title"
                            />
                        </div>

                        <div className="grid gap-2">
                            <Label htmlFor="content">Content</Label>
                            <Textarea
                                id="content"
                                value={content}
                                onChange={(e) => setContent(e.target.value)}
                                placeholder="Enter the knowledge content"
                                rows={8}
                            />
                        </div>
                    </div>

                    <Button
                        onClick={handleAddKnowledgeItem}
                        disabled={isLoading || !title.trim() || !content.trim()}
                    >
                        {isLoading ? 'Adding...' : 'Add Knowledge'}
                    </Button>
                </TabsContent>

                <TabsContent value="file" className="space-y-4 pt-4">
                    <div className="grid gap-4">
                        <div className="grid gap-2">
                            <Label htmlFor="file">Upload File</Label>
                            <Input
                                id="file"
                                type="file"
                                onChange={(e) => setFile(e.target.files?.[0] || null)}
                                accept=".txt,.pdf,.md,.docx"
                            />
                            <p className="text-sm text-muted-foreground">
                                Supported formats: .txt, .pdf, .md, .docx
                            </p>
                        </div>
                    </div>

                    <Button
                        onClick={handleFileUpload}
                        disabled={isLoading || !file}
                    >
                        {isLoading ? 'Uploading...' : 'Upload File'}
                    </Button>
                </TabsContent>

                <TabsContent value="browse" className="space-y-4 pt-4">
                    <div className="grid gap-4">
                        <Input
                            placeholder="Search knowledge..."
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                        />

                        {filteredItems.length === 0 ? (
                            <p className="text-center text-muted-foreground py-8">
                                {searchTerm ? 'No matching knowledge items found.' : 'No knowledge items yet.'}
                            </p>
                        ) : (
                            <div className="grid gap-4">
                                {filteredItems.map((item) => (
                                    <Card key={item.id}>
                                        <CardHeader>
                                            <CardTitle>{item.title}</CardTitle>
                                            <CardDescription>
                                                Added {new Date(item.created_at).toLocaleDateString()}
                                            </CardDescription>
                                        </CardHeader>
                                        <CardContent>
                                            <p className="whitespace-pre-wrap">{item.content}</p>
                                        </CardContent>
                                        <CardFooter className="flex justify-between">
                                            <Button
                                                variant="destructive"
                                                size="sm"
                                                onClick={() => handleDeleteItem(item.id)}
                                            >
                                                Delete
                                            </Button>
                                        </CardFooter>
                                    </Card>
                                ))}
                            </div>
                        )}
                    </div>
                </TabsContent>
            </Tabs>
        </div>
    );
} 