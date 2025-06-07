import { useEffect, useState, useMemo } from "react";
import MainLayout from "@/components/layout/MainLayout";
import PageHeader from "@/components/layout/PageHeader";
import { contactService, Contact } from "@/services/contactService";
import { ContactDetailsSidebar, ContactDetailsData } from "@/components/ContactDetailsSidebar";
import { supabase } from "@/integrations/supabase/client";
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
import { 
  Search, 
  Filter,
  AlertTriangle,
  ArrowUpDown,
  ArrowUp,
  ArrowDown,
} from "lucide-react";
import { ConversationStatus, defaultVisibleStatuses } from "@/types/conversation";
import { StatusFilter } from "@/components/ui/status-filter";
import { StatusDropdown } from "@/components/ui/status-dropdown";
import { format, formatDistanceToNow } from "date-fns";

// Helper function to generate avatar background colors
const getAvatarColor = (name: string) => {
  const colors = [
    'bg-blue-500',
    'bg-green-500', 
    'bg-purple-500',
    'bg-pink-500',
    'bg-indigo-500',
    'bg-yellow-500',
    'bg-red-500',
    'bg-teal-500',
  ];
  
  if (!name) return colors[0];
  
  const charCode = name.charCodeAt(0);
  return colors[charCode % colors.length];
};

// Helper function to get initials
const getInitials = (name: string) => {
  if (!name || name === "Anonymous") return "A";
  
  const parts = name.trim().split(' ');
  if (parts.length === 1) {
    return parts[0].charAt(0).toUpperCase();
  }
  
  return (parts[0].charAt(0) + parts[parts.length - 1].charAt(0)).toUpperCase();
};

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

// Helper function to get priority badge variant and styling
const getPriorityVariant = (priority: string | null | undefined) => {
  switch (priority) {
    case "urgent": 
      return {
        className: "capitalize text-xs bg-red-100 text-red-800 border-red-200",
        variant: "outline" as const
      };
    case "high": 
      return {
        className: "capitalize text-xs bg-orange-100 text-orange-800 border-orange-200",
        variant: "outline" as const
      };
    case "medium": 
      return {
        className: "capitalize text-xs bg-yellow-100 text-yellow-800 border-yellow-200",
        variant: "outline" as const
      };
    case "low": 
      return {
        className: "capitalize text-xs bg-green-100 text-green-800 border-green-200",
        variant: "outline" as const
      };
    default: 
      return {
        className: "capitalize text-xs border-gray-300 text-gray-600",
        variant: "outline" as const
      };
  }
};

// Helper function to get sentiment badge variant and styling
const getSentimentVariant = (sentiment: string | null | undefined) => {
  switch (sentiment) {
    case "positive": 
      return {
        className: "capitalize text-xs bg-green-100 text-green-800 border-green-200",
        variant: "outline" as const
      };
    case "neutral": 
      return {
        className: "capitalize text-xs bg-blue-100 text-blue-800 border-blue-200",
        variant: "outline" as const
      };
    case "negative": 
      return {
        className: "capitalize text-xs bg-red-100 text-red-800 border-red-200",
        variant: "outline" as const
      };
    default: 
      return {
        className: "capitalize text-xs border-gray-300 text-gray-600",
        variant: "outline" as const
      };
  }
};

// Helper function to get user type badge variant and styling
const getUserTypeBadgeProps = (userType: string | null | undefined) => {
  switch (userType) {
    case "lead":
      return {
        className: "capitalize text-xs bg-yellow-100 text-yellow-800 border-yellow-200 hover:bg-yellow-200",
        variant: "outline" as const
      };
    case "client":
      return {
        className: "capitalize text-xs bg-blue-100 text-blue-800 border-blue-200 hover:bg-blue-200",
        variant: "outline" as const
      };
    default:
      return {
        className: "capitalize text-xs border-gray-300 text-gray-700",
        variant: "outline" as const
      };
  }
};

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

type SortField = 'date' | 'type' | 'intent' | 'sentiment' | 'priority' | 'status';
type SortDirection = 'asc' | 'desc' | null;

export default function Contacts() {
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [userTypeFilter, setUserTypeFilter] = useState<"all" | "leads" | "clients">("all");
  const [sentimentFilter, setSentimentFilter] = useState<string>("all");
  const [showHighPriority, setShowHighPriority] = useState(false);
  const [statusFilter, setStatusFilter] = useState<ConversationStatus[]>(defaultVisibleStatuses);
  const [sortField, setSortField] = useState<SortField | null>(null);
  const [sortDirection, setSortDirection] = useState<SortDirection>(null);
  
  // Sidebar state
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [selectedContact, setSelectedContact] = useState<ContactDetailsData | null>(null);
  const [loadingContactDetails, setLoadingContactDetails] = useState(false);
  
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
    if (sortField !== field) return <ArrowUpDown className="h-4 w-4" style={{ color: '#667085' }} />;
    if (sortDirection === 'asc') return <ArrowUp className="h-4 w-4" style={{ color: '#667085' }} />;
    if (sortDirection === 'desc') return <ArrowDown className="h-4 w-4" style={{ color: '#667085' }} />;
    return <ArrowUpDown className="h-4 w-4" style={{ color: '#667085' }} />;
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
    
    // Filter by status
    if (statusFilter.length > 0) {
      filtered = filtered.filter(contact => {
        const contactStatus = contact.status || 'open'; // Default to 'open' if no status
        return statusFilter.includes(contactStatus as ConversationStatus);
      });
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
            aValue = priorityOrder[a.priority as keyof typeof priorityOrder] || -1;
            bValue = priorityOrder[b.priority as keyof typeof priorityOrder] || -1;
            break;
          case 'status':
            const statusOrder = { 
              action_required: 5, 
              in_progress: 4, 
              open: 3, 
              closed: 2, 
              archived: 1 
            };
            aValue = statusOrder[a.status as keyof typeof statusOrder] || -1;
            bValue = statusOrder[b.status as keyof typeof statusOrder] || -1;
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
  }, [contacts, searchTerm, userTypeFilter, sentimentFilter, showHighPriority, statusFilter, sortField, sortDirection]);

  // Handle contact selection for sidebar
  const handleContactClick = async (contact: Contact) => {
    console.log("Contact clicked:", contact.name, contact.id);
    
    setLoadingContactDetails(true);
    setSidebarOpen(true);
    
    try {
      // Fetch form fields for this conversation, including pre-session fields
      let allFormFields: Array<{
        field_id: string;
        title: string;
        value: string;
        field_type?: string;
      }> = [];

      // Fetch regular form field values from the conversation
      const { data: fieldValues, error: fieldError } = await supabase
        .from("conversation_field_values")
        .select(`
          id,
          value,
          field_id,
          form_fields(title, field_type)
        `)
        .eq("conversation_id", contact.conversation_id);

      if (!fieldError && fieldValues) {
        const formattedFields = fieldValues.map((fv) => ({
          field_id: fv.field_id || "",
          title: fv.form_fields?.title || "Unknown Field",
          value: fv.value || "",
          field_type: fv.form_fields?.field_type || 'in_conversation'
        }));
        allFormFields.push(...formattedFields);
      }

      // Fetch pre-session fields from agent_chat_users table
      const { data: userData, error: userError } = await supabase
        .from('agent_chat_users')
        .select('pre_session_fields')
        .eq('id', contact.id)
        .single();
        
      if (!userError && userData?.pre_session_fields) {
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
                field_id: `pre_session_${key}`,
                title: fieldTitleMap[key] || key.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase()), // Use actual title or fallback
                value: formatFieldValue(value),
                field_type: 'pre-session'
              }));
            // Add pre-session fields at the beginning
            allFormFields.unshift(...formattedPreSessionFields);
          } else {
            // Fallback to formatting field IDs if lookup fails
            const formattedPreSessionFields = Object.entries(preSessionData)
              .filter(([key, value]) => key !== '_timestamp' && value !== null && value !== undefined && value !== '')
              .map(([key, value]) => ({
                field_id: `pre_session_${key}`,
                title: key.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase()),
                value: formatFieldValue(value),
                field_type: 'pre-session'
              }));
            // Add pre-session fields at the beginning
            allFormFields.unshift(...formattedPreSessionFields);
          }
        }
      }

      // Map contact data to sidebar format with form fields
      const contactDetailsData: ContactDetailsData = {
        id: contact.id,
        user_name: contact.name || "Anonymous",
        user_email: contact.email,
        user_phone: contact.user_phone,
        user_type: contact.user_type,
        priority: contact.priority,
        sentiment: contact.sentiment,
        intent: contact.intent,
        next_step: contact.next_step,
        summary: null, // Not available in contact data
        tags: contact.tags,
        estimated_time_saved: contact.estimated_time_saved,
        message_count: contact.message_count || 0,
        form_fields: allFormFields.length > 0 ? allFormFields : undefined
      };
      
      console.log("Setting contact data with form fields:", contactDetailsData);
      setSelectedContact(contactDetailsData);
    } catch (error) {
      console.error("Error fetching contact details:", error);
      // Still show contact data even if form fields fail to load
      const contactDetailsData: ContactDetailsData = {
        id: contact.id,
        user_name: contact.name || "Anonymous",
        user_email: contact.email,
        user_phone: contact.user_phone,
        user_type: contact.user_type,
        priority: contact.priority,
        sentiment: contact.sentiment,
        intent: contact.intent,
        next_step: contact.next_step,
        summary: null,
        tags: contact.tags,
        estimated_time_saved: contact.estimated_time_saved,
        message_count: contact.message_count || 0
      };
      setSelectedContact(contactDetailsData);
    } finally {
      setLoadingContactDetails(false);
    }
    
    console.log("Sidebar should be open now. sidebarOpen:", true);
  };

  const handleCloseSidebar = () => {
    console.log("Closing sidebar");
    setSidebarOpen(false);
    setSelectedContact(null);
  };

  if (isLoading) {
    return (
      <MainLayout>
        <PageHeader title="Contacts" />
        <div className="flex flex-col h-full">
          {/* Filters Section Skeleton */}
          <div className="flex-shrink-0 p-6 pb-0">
            <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
              <div className="flex flex-col sm:flex-row flex-wrap items-start sm:items-center gap-4">
                <div className="h-10 w-full sm:w-64 bg-gray-200 rounded animate-pulse"></div>
                <div className="h-10 w-32 bg-gray-200 rounded animate-pulse"></div>
                <div className="h-10 w-28 bg-gray-200 rounded animate-pulse"></div>
                <div className="h-10 w-36 bg-gray-200 rounded animate-pulse"></div>
              </div>
              <div className="h-5 w-24 bg-gray-200 rounded animate-pulse"></div>
            </div>
          </div>

          {/* Table Skeleton */}
          <div className="flex-1 p-6 pt-6">
            <div className="bg-white rounded-lg border shadow-sm h-full flex flex-col">
              {/* Table Header Skeleton */}
              <div className="flex-shrink-0 border-b bg-gray-50 p-4">
                <div className="grid grid-cols-4 lg:grid-cols-8 gap-4">
                  <div className="h-4 bg-gray-200 rounded animate-pulse"></div>
                  <div className="h-4 bg-gray-200 rounded animate-pulse"></div>
                  <div className="h-4 bg-gray-200 rounded animate-pulse"></div>
                  <div className="h-4 bg-gray-200 rounded animate-pulse"></div>
                  <div className="hidden lg:block h-4 bg-gray-200 rounded animate-pulse"></div>
                  <div className="hidden lg:block h-4 bg-gray-200 rounded animate-pulse"></div>
                  <div className="hidden md:block h-4 bg-gray-200 rounded animate-pulse"></div>
                  <div className="hidden lg:block h-4 bg-gray-200 rounded animate-pulse"></div>
                </div>
              </div>

              {/* Table Body Skeleton */}
              <div className="flex-1 p-4 space-y-4">
                {[...Array(8)].map((_, i) => (
                  <div key={i} className="flex items-center gap-4">
                    <div className="w-10 h-10 bg-gray-200 rounded-full animate-pulse"></div>
                    <div className="flex-1 space-y-2">
                      <div className="h-4 bg-gray-200 rounded animate-pulse w-3/4"></div>
                      <div className="h-3 bg-gray-200 rounded animate-pulse w-1/2"></div>
                    </div>
                    <div className="hidden sm:flex space-x-4">
                      <div className="h-6 w-16 bg-gray-200 rounded animate-pulse"></div>
                      <div className="h-6 w-12 bg-gray-200 rounded animate-pulse"></div>
                      <div className="h-6 w-20 bg-gray-200 rounded animate-pulse"></div>
                    </div>
                  </div>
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
      {/* Fixed PageHeader */}
      <PageHeader title="Contacts" />
      
      {/* Scrollable content area */}
      <div className="flex flex-col flex-1 overflow-hidden">
        {/* Filters Section - Fixed at top */}
        <div className="flex-shrink-0 p-6 pb-0 bg-white">
          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
            {/* Filters and Search - Left side on desktop, stacked on mobile */}
            <div className="flex flex-col sm:flex-row flex-wrap items-start sm:items-center gap-4">
              {/* Search */}
              <div className="relative w-full sm:w-64">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
                <Input
                  placeholder="By name, email, phone..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10 w-full bg-white border-gray-300"
                />
              </div>

              {/* User Type Tabs */}
              <Tabs value={userTypeFilter} onValueChange={(value) => setUserTypeFilter(value as "all" | "leads" | "clients")}>
                <TabsList className="bg-gray-100">
                  <TabsTrigger value="all" className="text-sm">All</TabsTrigger>
                  <TabsTrigger value="leads" className="text-sm">Leads</TabsTrigger>
                  <TabsTrigger value="clients" className="text-sm">Clients</TabsTrigger>
                </TabsList>
              </Tabs>

              {/* Status Filter */}
              <StatusFilter
                selectedStatuses={statusFilter}
                onStatusChange={setStatusFilter}
              />

              {/* High Priority Filter */}
              <Button
                variant={showHighPriority ? "default" : "outline"}
                size="sm"
                onClick={() => setShowHighPriority(!showHighPriority)}
                className="flex items-center gap-2 border-gray-300 whitespace-nowrap"
              >
                <AlertTriangle className="h-4 w-4" />
                <span className="hidden sm:inline">High Priority</span>
                <span className="sm:hidden">Priority</span>
              </Button>

              {/* Sentiment Filter */}
              <div className="flex items-center gap-2">
                <Filter className="h-4 w-4 text-gray-500" />
                <Select value={sentimentFilter} onValueChange={setSentimentFilter}>
                  <SelectTrigger className="w-[140px] bg-white border-gray-300">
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

            {/* Results Count - Right side on desktop, below on mobile */}
            <div className="flex items-center justify-end lg:justify-start">
              <p className="text-sm text-gray-600">
                {filteredAndSortedContacts.length} contacts
              </p>
            </div>
          </div>
        </div>

        {/* Scrollable Table Container */}
        <div className="flex-1 p-6 pt-6 overflow-hidden">
          <div className="bg-white rounded-lg h-full flex flex-col">
            {/* Scrollable Table with Fixed Header */}
            <div className="flex-1 overflow-auto">
              <Table>
                <TableHeader className="sticky top-0 bg-gray-50 z-10">
                  <TableRow>
                    <TableHead className="min-w-[250px] text-xs font-medium text-[#667085] py-4">Name</TableHead>
                    <TableHead className="min-w-[120px] text-xs font-medium text-[#667085]">
                      <Button
                        variant="ghost"
                        onClick={() => handleSort('date')}
                        className="h-auto p-0 text-xs font-medium text-[#667085] hover:bg-transparent hover:text-gray-900"
                      >
                        Date 
                        <span className="ml-1 text-[#667085]">
                          {getSortIcon('date')}
                        </span>
                      </Button>
                    </TableHead>
                    <TableHead className="min-w-[100px] text-xs font-medium text-[#667085]">
                      <Button
                        variant="ghost"
                        onClick={() => handleSort('type')}
                        className="h-auto p-0 text-xs font-medium text-[#667085] hover:bg-transparent hover:text-gray-900"
                      >
                        Type 
                        <span className="ml-1 text-[#667085]">
                          {getSortIcon('type')}
                        </span>
                      </Button>
                    </TableHead>
                    <TableHead className="min-w-[100px] text-xs font-medium text-[#667085]">
                      <Button
                        variant="ghost"
                        onClick={() => handleSort('priority')}
                        className="h-auto p-0 text-xs font-medium text-[#667085] hover:bg-transparent hover:text-gray-900"
                      >
                        Priority 
                        <span className="ml-1 text-[#667085]">
                          {getSortIcon('priority')}
                        </span>
                      </Button>
                    </TableHead>
                    <TableHead className="min-w-[200px] text-xs font-medium text-[#667085] hidden lg:table-cell">
                      <Button
                        variant="ghost"
                        onClick={() => handleSort('intent')}
                        className="h-auto p-0 text-xs font-medium text-[#667085] hover:bg-transparent hover:text-gray-900"
                      >
                        Intent 
                        <span className="ml-1 text-[#667085]">
                          {getSortIcon('intent')}
                        </span>
                      </Button>
                    </TableHead>
                    <TableHead className="min-w-[120px] text-xs font-medium text-[#667085] hidden lg:table-cell">
                      <Button
                        variant="ghost"
                        onClick={() => handleSort('status')}
                        className="h-auto p-0 text-xs font-medium text-[#667085] hover:bg-transparent hover:text-gray-900"
                      >
                        Status 
                        <span className="ml-1 text-[#667085]">
                          {getSortIcon('status')}
                        </span>
                      </Button>
                    </TableHead>
                    <TableHead className="min-w-[200px] text-xs font-medium text-[#667085] hidden lg:table-cell">Next Steps</TableHead>
                    <TableHead className="min-w-[100px] text-xs font-medium text-[#667085] hidden md:table-cell">
                      <Button
                        variant="ghost"
                        onClick={() => handleSort('sentiment')}
                        className="h-auto p-0 text-xs font-medium text-[#667085] hover:bg-transparent hover:text-gray-900"
                      >
                        Sentiment 
                        <span className="ml-1 text-[#667085]">
                          {getSortIcon('sentiment')}
                        </span>
                      </Button>
                    </TableHead>
                    <TableHead className="min-w-[200px] text-xs font-medium text-[#667085] hidden lg:table-cell">Tags</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredAndSortedContacts.map((contact, index) => (
                    <TableRow key={`${contact.id}-${contact.conversation_id}-${index}`} className="hover:bg-gray-50 border-b border-gray-200">
                      {/* Name Column without Avatar and without phone */}
                      <TableCell className="py-4">
                        <div className="flex flex-col">
                          <button
                            onClick={(e) => {
                              e.preventDefault();
                              e.stopPropagation();
                              handleContactClick(contact);
                            }}
                            className="font-medium text-gray-900 hover:underline hover:text-blue-600 transition-colors text-left"
                            style={{ fontWeight: 500 }}
                          >
                            {contact.name || "Anonymous"}
                          </button>
                          <div className="text-sm text-gray-500">
                            <div className="truncate">{contact.email}</div>
                          </div>
                        </div>
                      </TableCell>

                      {/* Date Column */}
                      <TableCell className="py-4">
                        <div className="text-sm text-gray-600">
                          {formatRelativeDate(contact.conversation_date)}
                        </div>
                      </TableCell>

                      {/* Type Column */}
                      <TableCell className="py-4">
                        <Badge 
                          variant={getUserTypeBadgeProps(contact.user_type).variant}
                          className={getUserTypeBadgeProps(contact.user_type).className}
                        >
                          {contact.user_type || "Unknown"}
                        </Badge>
                      </TableCell>

                      {/* Priority Column */}
                      <TableCell className="py-4">
                        {contact.priority ? (
                          <Badge variant={getPriorityVariant(contact.priority).variant} className={getPriorityVariant(contact.priority).className}>
                            {contact.priority}
                          </Badge>
                        ) : (
                          <span className="text-gray-400 text-sm">-</span>
                        )}
                      </TableCell>

                      {/* Intent Column - Hidden on mobile */}
                      <TableCell className="py-4 hidden lg:table-cell">
                        <div className="text-sm text-gray-700 max-w-[200px] truncate" title={contact.intent || ""}>
                          {contact.intent || <span className="text-gray-400">-</span>}
                        </div>
                      </TableCell>

                      {/* Status Column - Hidden on mobile */}
                      <TableCell className="py-4 hidden lg:table-cell">
                        <StatusDropdown
                          conversationId={contact.conversation_id}
                          currentStatus={contact.status}
                          onStatusChange={(newStatus) => {
                            // Update the contacts state
                            setContacts(prev => prev.map(c => 
                              c.conversation_id === contact.conversation_id 
                                ? { ...c, status: newStatus }
                                : c
                            ));
                          }}
                          size="sm"
                        />
                      </TableCell>

                      {/* Next Steps Column - Hidden on mobile */}
                      <TableCell className="py-4 hidden lg:table-cell">
                        <div className="text-sm text-gray-700 max-w-[200px] truncate" title={contact.next_step || ""}>
                          {contact.next_step || <span className="text-gray-400">-</span>}
                        </div>
                      </TableCell>

                      {/* Sentiment Column - Hidden on small screens */}
                      <TableCell className="py-4 hidden md:table-cell">
                        {contact.sentiment ? (
                          <Badge variant={getSentimentVariant(contact.sentiment).variant} className={getSentimentVariant(contact.sentiment).className}>
                            {contact.sentiment}
                          </Badge>
                        ) : (
                          <span className="text-gray-400 text-sm">-</span>
                        )}
                      </TableCell>

                      {/* Tags Column - Hidden on mobile */}
                      <TableCell className="py-4 hidden lg:table-cell">
                        <div className="flex flex-wrap gap-1">
                          {contact.tags && contact.tags.length > 0 ? (
                            contact.tags.slice(0, 2).map((tag, index) => (
                              <Badge key={index} variant="secondary" className="text-xs bg-gray-100 text-gray-700 border-0">
                                {tag}
                              </Badge>
                            ))
                          ) : (
                            <span className="text-gray-400 text-sm">-</span>
                          )}
                          {contact.tags && contact.tags.length > 2 && (
                            <Badge variant="outline" className="text-xs border-gray-300 text-gray-600">
                              +{contact.tags.length - 2}
                            </Badge>
                          )}
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}

                  {filteredAndSortedContacts.length === 0 && !isLoading && (
                    <TableRow>
                      <TableCell colSpan={9} className="text-center py-12">
                        <p className="text-gray-500 text-lg">No contacts found</p>
                        <p className="text-gray-400 text-sm mt-2">
                          Try adjusting your search or filter criteria
                        </p>
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </div>
          </div>
        </div>

        {/* Modal Sidebar */}
        <ContactDetailsSidebar
          isOpen={sidebarOpen}
          onClose={handleCloseSidebar}
          contactData={selectedContact}
          isLoading={loadingContactDetails}
          title="Contact Details"
        />
      </div>
    </MainLayout>
  );
} 