import { useEffect, useState, useMemo } from "react";
import MainLayout from "@/components/layout/MainLayout";
import { contactService, Contact } from "@/services/contactService";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useToast } from "@/hooks/use-toast";
import { Link } from "react-router-dom";
import { 
  Search, 
  Filter,
  AlertTriangle,
  ArrowUpDown,
  ArrowUp,
  ArrowDown,
} from "lucide-react";

// Helper function to format relative dates
const formatRelativeDate = (dateString: string) => {
  const date = new Date(dateString);
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const yesterday = new Date(today.getTime() - 24 * 60 * 60 * 1000);
  const dateOnly = new Date(date.getFullYear(), date.getMonth(), date.getDate());

  if (dateOnly.getTime() === today.getTime()) {
    return "Today";
  } else if (dateOnly.getTime() === yesterday.getTime()) {
    return "Yesterday";
  } else if (date.getFullYear() === now.getFullYear()) {
    // Same year, show month and day
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  } else {
    // Different year, show full date
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  }
};

// Helper function to get priority badge variant
const getPriorityVariant = (priority: string | null | undefined) => {
  switch (priority) {
    case "urgent": return "destructive";
    case "high": return "destructive";
    case "medium": return "default";
    case "low": return "secondary";
    default: return "outline";
  }
};

// Helper function to get sentiment badge variant
const getSentimentVariant = (sentiment: string | null | undefined) => {
  switch (sentiment) {
    case "positive": return "default";
    case "neutral": return "secondary";
    case "negative": return "destructive";
    default: return "outline";
  }
};

type SortField = 'date' | 'type' | 'intent' | 'sentiment' | 'priority';
type SortDirection = 'asc' | 'desc' | null;

export default function Contacts() {
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [userTypeFilter, setUserTypeFilter] = useState<"all" | "leads" | "clients">("all");
  const [sentimentFilter, setSentimentFilter] = useState<string>("all");
  const [showHighPriority, setShowHighPriority] = useState(false);
  const [sortField, setSortField] = useState<SortField | null>(null);
  const [sortDirection, setSortDirection] = useState<SortDirection>(null);
  const { toast } = useToast();

  useEffect(() => {
    async function fetchContacts() {
      try {
        setIsLoading(true);
        const { data, error } = await contactService.getContacts();
        
        if (error) {
          throw error;
        }
        
        setContacts(data || []);
      } catch (error) {
        console.error("Error fetching contacts:", error);
        toast({
          title: "Error",
          description: "Failed to load contacts. Please try again.",
          variant: "destructive",
        });
      } finally {
        setIsLoading(false);
      }
    }
    
    fetchContacts();
  }, [toast]);

  const handleSort = (field: SortField) => {
    if (sortField === field) {
      // Cycle through: asc -> desc -> null
      if (sortDirection === 'asc') {
        setSortDirection('desc');
      } else if (sortDirection === 'desc') {
        setSortField(null);
        setSortDirection(null);
      } else {
        setSortDirection('asc');
      }
    } else {
      setSortField(field);
      setSortDirection('asc');
    }
  };

  const getSortIcon = (field: SortField) => {
    if (sortField !== field) return <ArrowUpDown className="h-4 w-4" />;
    if (sortDirection === 'asc') return <ArrowUp className="h-4 w-4" />;
    if (sortDirection === 'desc') return <ArrowDown className="h-4 w-4" />;
    return <ArrowUpDown className="h-4 w-4" />;
  };

  // Filter and sort contacts
  const filteredAndSortedContacts = useMemo(() => {
    let filtered = contactService.filterContacts(contacts, searchTerm);
    
    // Filter by user type
    if (userTypeFilter === "leads") {
      filtered = filtered.filter(contact => contact.user_type === "lead");
    } else if (userTypeFilter === "clients") {
      filtered = filtered.filter(contact => contact.user_type === "client");
    }
    
    // Filter by sentiment
    if (sentimentFilter !== "all") {
      filtered = filtered.filter(contact => contact.sentiment === sentimentFilter);
    }
    
    // Filter by high priority
    if (showHighPriority) {
      filtered = filtered.filter(contact => 
        contact.priority === "urgent" || contact.priority === "high"
      );
    }
    
    // Sort contacts
    if (sortField && sortDirection) {
      filtered.sort((a, b) => {
        let aValue: any;
        let bValue: any;
        
        switch (sortField) {
          case 'date':
            aValue = new Date(a.conversation_date).getTime();
            bValue = new Date(b.conversation_date).getTime();
            break;
          case 'type':
            aValue = a.user_type || 'unknown';
            bValue = b.user_type || 'unknown';
            break;
          case 'intent':
            aValue = a.intent || '';
            bValue = b.intent || '';
            break;
          case 'sentiment':
            aValue = a.sentiment || 'unknown';
            bValue = b.sentiment || 'unknown';
            break;
          case 'priority':
            const priorityOrder = { urgent: 4, high: 3, medium: 2, low: 1 };
            aValue = priorityOrder[a.priority as keyof typeof priorityOrder] || 0;
            bValue = priorityOrder[b.priority as keyof typeof priorityOrder] || 0;
            break;
          default:
            return 0;
        }
        
        if (sortDirection === 'asc') {
          return aValue > bValue ? 1 : aValue < bValue ? -1 : 0;
        } else {
          return aValue < bValue ? 1 : aValue > bValue ? -1 : 0;
        }
      });
    }
    
    return filtered;
  }, [contacts, searchTerm, userTypeFilter, sentimentFilter, showHighPriority, sortField, sortDirection]);

  if (isLoading) {
    return (
      <MainLayout>
        <div className="flex flex-col h-full">
          {/* Top Navbar */}
          <div className="border-b bg-white px-6 py-4">
            <h1 className="text-2xl font-bold">Contacts</h1>
            <p className="text-gray-600 text-sm">
              Manage your agent chat users and conversation data
            </p>
          </div>
          
          <div className="flex-1 p-6">
            <div className="animate-pulse">
              <div className="space-y-4">
                {[...Array(5)].map((_, i) => (
                  <div key={i} className="h-16 bg-gray-200 rounded"></div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </MainLayout>
    );
  }

  return (
    <MainLayout>
      <div className="flex flex-col h-full">
        {/* Top Navbar */}
        <div className="border-b bg-white px-6 py-4">
          <h1 className="text-2xl font-bold">Contacts</h1>
          <p className="text-gray-600 text-sm">
            Manage your agent chat users and conversation data
          </p>
        </div>

        <div className="flex-1 p-6">
          {/* Filters Section - All on same row */}
          <div className="mb-6">
            <div className="flex flex-wrap items-center gap-4">
              {/* Search */}
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
                <Input
                  placeholder="Search by name or email..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10 w-64"
                />
              </div>

              {/* User Type Tabs */}
              <Tabs value={userTypeFilter} onValueChange={(value) => setUserTypeFilter(value as "all" | "leads" | "clients")}>
                <TabsList>
                  <TabsTrigger value="all">All</TabsTrigger>
                  <TabsTrigger value="leads">Leads</TabsTrigger>
                  <TabsTrigger value="clients">Clients</TabsTrigger>
                </TabsList>
              </Tabs>

              {/* High Priority Filter */}
              <Button
                variant={showHighPriority ? "default" : "outline"}
                size="sm"
                onClick={() => setShowHighPriority(!showHighPriority)}
                className="flex items-center gap-2"
              >
                <AlertTriangle className="h-4 w-4" />
                High Priority
              </Button>

              {/* Sentiment Filter */}
              <div className="flex items-center gap-2">
                <Filter className="h-4 w-4 text-gray-500" />
                <Select value={sentimentFilter} onValueChange={setSentimentFilter}>
                  <SelectTrigger className="w-[140px]">
                    <SelectValue placeholder="Sentiment" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Sentiment</SelectItem>
                    <SelectItem value="positive">Positive</SelectItem>
                    <SelectItem value="neutral">Neutral</SelectItem>
                    <SelectItem value="negative">Negative</SelectItem>
                    <SelectItem value="unknown">Unknown</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            {/* Results Count */}
            <div className="mt-4">
              <p className="text-sm text-gray-600">
                Showing {filteredAndSortedContacts.length} of {contacts.length} contacts
              </p>
            </div>
          </div>

          {/* Table */}
          <div className="border rounded-lg overflow-hidden">
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="min-w-[200px]">Name</TableHead>
                    <TableHead className="min-w-[120px]">
                      <Button
                        variant="ghost"
                        onClick={() => handleSort('date')}
                        className="h-auto p-0 font-semibold hover:bg-transparent"
                      >
                        Conv Date {getSortIcon('date')}
                      </Button>
                    </TableHead>
                    <TableHead className="min-w-[100px]">
                      <Button
                        variant="ghost"
                        onClick={() => handleSort('type')}
                        className="h-auto p-0 font-semibold hover:bg-transparent"
                      >
                        Type {getSortIcon('type')}
                      </Button>
                    </TableHead>
                    <TableHead className="min-w-[100px]">
                      <Button
                        variant="ghost"
                        onClick={() => handleSort('priority')}
                        className="h-auto p-0 font-semibold hover:bg-transparent"
                      >
                        Priority {getSortIcon('priority')}
                      </Button>
                    </TableHead>
                    <TableHead className="min-w-[200px]">
                      <Button
                        variant="ghost"
                        onClick={() => handleSort('intent')}
                        className="h-auto p-0 font-semibold hover:bg-transparent"
                      >
                        Intent {getSortIcon('intent')}
                      </Button>
                    </TableHead>
                    <TableHead className="min-w-[200px]">Next Steps</TableHead>
                    <TableHead className="min-w-[100px]">
                      <Button
                        variant="ghost"
                        onClick={() => handleSort('sentiment')}
                        className="h-auto p-0 font-semibold hover:bg-transparent"
                      >
                        Sentiment {getSortIcon('sentiment')}
                      </Button>
                    </TableHead>
                    <TableHead className="min-w-[150px]">Tags</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredAndSortedContacts.map((contact) => (
                    <TableRow key={contact.id} className="hover:bg-gray-50">
                      {/* Name Column */}
                      <TableCell>
                        <div className="flex flex-col">
                          <Link
                            to={`/chat/${contact.conversation_id}`}
                            className="font-medium hover:underline"
                            style={{ color: 'rgb(158, 172, 211)' }}
                          >
                            {contact.name || "Anonymous"}
                          </Link>
                          <div className="text-sm text-gray-500 space-y-1">
                            <div>{contact.email}</div>
                            {contact.user_phone && (
                              <div>{contact.user_phone}</div>
                            )}
                          </div>
                        </div>
                      </TableCell>

                      {/* Conv Date Column */}
                      <TableCell>
                        <div className="text-sm">
                          {formatRelativeDate(contact.conversation_date)}
                        </div>
                      </TableCell>

                      {/* Type Column */}
                      <TableCell>
                        <Badge variant="outline" className="capitalize">
                          {contact.user_type || "Unknown"}
                        </Badge>
                      </TableCell>

                      {/* Priority Column */}
                      <TableCell>
                        {contact.priority ? (
                          <Badge variant={getPriorityVariant(contact.priority)} className="capitalize">
                            {contact.priority}
                          </Badge>
                        ) : (
                          <span className="text-gray-400 text-sm">-</span>
                        )}
                      </TableCell>

                      {/* Intent Column */}
                      <TableCell>
                        <div className="text-sm max-w-[200px] truncate" title={contact.intent || ""}>
                          {contact.intent || "-"}
                        </div>
                      </TableCell>

                      {/* Next Steps Column */}
                      <TableCell>
                        <div className="text-sm max-w-[200px] truncate" title={contact.next_step || ""}>
                          {contact.next_step || "-"}
                        </div>
                      </TableCell>

                      {/* Sentiment Column */}
                      <TableCell>
                        {contact.sentiment ? (
                          <Badge variant={getSentimentVariant(contact.sentiment)} className="capitalize">
                            {contact.sentiment}
                          </Badge>
                        ) : (
                          <span className="text-gray-400 text-sm">-</span>
                        )}
                      </TableCell>

                      {/* Tags Column */}
                      <TableCell>
                        <div className="flex flex-wrap gap-1">
                          {contact.tags && contact.tags.length > 0 ? (
                            contact.tags.slice(0, 2).map((tag, index) => (
                              <Badge key={index} variant="secondary" className="text-xs">
                                {tag}
                              </Badge>
                            ))
                          ) : (
                            <span className="text-gray-400 text-sm">-</span>
                          )}
                          {contact.tags && contact.tags.length > 2 && (
                            <Badge variant="outline" className="text-xs">
                              +{contact.tags.length - 2}
                            </Badge>
                          )}
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </div>

          {filteredAndSortedContacts.length === 0 && !isLoading && (
            <div className="text-center py-12">
              <p className="text-gray-500 text-lg">No contacts found</p>
              <p className="text-gray-400 text-sm mt-2">
                Try adjusting your search or filter criteria
              </p>
            </div>
          )}
        </div>
      </div>
    </MainLayout>
  );
} 