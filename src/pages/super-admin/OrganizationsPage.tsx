import React, { useState, useEffect, useMemo } from "react";
import MainLayout from "@/components/layout/MainLayout";
import { SuperAdminLayout } from "@/components/super-admin/SuperAdminLayout";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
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
import { useToast } from "@/hooks/use-toast";
import { 
  Search, 
  Filter,
  ArrowUpDown,
  ArrowUp,
  ArrowDown,
  Building2,
  Calendar,
  Users
} from "lucide-react";
import { format, formatDistanceToNow } from "date-fns";
import { organizationMonitoringService, OrganizationMonitoringData } from "@/services/organizationMonitoringService";

type SortField = 'name' | 'created_at' | 'subscription_status' | 'active_agents_count' | 'industry' | 'plan';
type SortDirection = 'asc' | 'desc' | null;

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

// Helper function to get organization initials
const getOrganizationInitials = (name: string) => {
  if (!name) return "?";
  return name
    .split(" ")
    .map(word => word.charAt(0))
    .join("")
    .toUpperCase()
    .slice(0, 2);
};

// Helper function to format relative date
const formatRelativeDate = (dateString: string) => {
  const date = new Date(dateString);
  const now = new Date();
  const diffInDays = Math.floor((now.getTime() - date.getTime()) / (1000 * 60 * 60 * 24));
  
  if (diffInDays === 0) return "Today";
  if (diffInDays === 1) return "Yesterday";
  if (diffInDays < 7) return `${diffInDays} days ago`;
  if (diffInDays < 30) return `${Math.floor(diffInDays / 7)} weeks ago`;
  if (diffInDays < 365) return `${Math.floor(diffInDays / 30)} months ago`;
  
  return format(date, "MMM dd, yyyy");
};

const OrganizationsPage = () => {
  const [organizations, setOrganizations] = useState<OrganizationMonitoringData[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [subscriptionFilter, setSubscriptionFilter] = useState<string>("all");
  const [onboardingFilter, setOnboardingFilter] = useState<string>("all");
  const [sortField, setSortField] = useState<SortField | null>(null);
  const [sortDirection, setSortDirection] = useState<SortDirection>(null);
  
  const { toast } = useToast();

  useEffect(() => {
    async function fetchOrganizations() {
      try {
        setIsLoading(true);
        console.log("Fetching organizations...");
        const { data, error } = await organizationMonitoringService.getRecentOrganizations();
        
        if (error) {
          console.error("Service error:", error);
          throw error;
        }
        
        console.log("Received organizations data:", data);
        console.log("Number of organizations:", data?.length || 0);
        setOrganizations(data || []);
      } catch (error) {
        console.error("Error fetching organizations:", error);
        toast({
          title: "Error",
          description: "Failed to load organizations. Please try again.",
          variant: "destructive",
        });
      } finally {
        setIsLoading(false);
      }
    }
    
    fetchOrganizations();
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

  // Filter and sort organizations
  const filteredAndSortedOrganizations = useMemo(() => {
    let filtered = organizations.filter(org => {
      // Search filter
      const searchLower = searchTerm.toLowerCase();
      const matchesSearch = !searchTerm || 
        org.name.toLowerCase().includes(searchLower) ||
        org.profile_email?.toLowerCase().includes(searchLower) ||
        organizationMonitoringService.getDisplayName(org).toLowerCase().includes(searchLower) ||
        org.website?.toLowerCase().includes(searchLower);
      
      // Subscription filter
      const matchesSubscription = subscriptionFilter === "all" || 
        (org.subscription_status || "free").toLowerCase() === subscriptionFilter.toLowerCase();
      
      // Onboarding filter
      const onboardingStage = organizationMonitoringService.getOnboardingStage(org.onboarding_meta);
      const matchesOnboarding = onboardingFilter === "all" ||
        (onboardingFilter === "completed" && onboardingStage === "Completed") ||
        (onboardingFilter === "in_progress" && onboardingStage !== "Completed" && onboardingStage !== "Not Started") ||
        (onboardingFilter === "not_started" && onboardingStage === "Not Started");
      
      return matchesSearch && matchesSubscription && matchesOnboarding;
    });
    
    // Sort organizations
    if (sortField && sortDirection) {
      filtered.sort((a, b) => {
        let aValue: any;
        let bValue: any;
        
        switch (sortField) {
          case 'name':
            aValue = a.name.toLowerCase();
            bValue = b.name.toLowerCase();
            break;
          case 'created_at':
            aValue = new Date(a.created_at || '').getTime();
            bValue = new Date(b.created_at || '').getTime();
            break;
          case 'subscription_status':
            aValue = a.subscription_status || 'free';
            bValue = b.subscription_status || 'free';
            break;
          case 'active_agents_count':
            aValue = a.active_agents_count || 0;
            bValue = b.active_agents_count || 0;
            break;
          case 'industry':
            aValue = a.industry_name || '';
            bValue = b.industry_name || '';
            break;
          case 'plan':
            aValue = a.plan_name || '';
            bValue = b.plan_name || '';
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
  }, [organizations, searchTerm, subscriptionFilter, onboardingFilter, sortField, sortDirection]);

  if (isLoading) {
    return (
      <MainLayout>
        <SuperAdminLayout
          title="Organizations"
          description="Monitor organization signups and status"
        >
          <div className="flex flex-col h-full">
            {/* Filters Section Skeleton */}
            <div className="flex-shrink-0 p-6 pb-0">
              <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
                <div className="flex flex-col sm:flex-row flex-wrap items-start sm:items-center gap-4">
                  <div className="h-10 w-full sm:w-64 bg-gray-200 rounded animate-pulse"></div>
                  <div className="h-10 w-32 bg-gray-200 rounded animate-pulse"></div>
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
                    {[...Array(8)].map((_, i) => (
                      <div key={i} className="h-4 bg-gray-200 rounded animate-pulse"></div>
                    ))}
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
        </SuperAdminLayout>
      </MainLayout>
    );
  }

  return (
    <MainLayout>
      <SuperAdminLayout
        title="Organizations"
        description="Monitor organization signups and status"
      >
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
                    placeholder="Search organizations..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="pl-10 w-full bg-white border-gray-300"
                  />
                </div>

                {/* Subscription Filter */}
                <div className="flex items-center gap-2">
                  <Filter className="h-4 w-4 text-gray-500" />
                  <Select value={subscriptionFilter} onValueChange={setSubscriptionFilter}>
                    <SelectTrigger className="w-[140px] bg-white border-gray-300">
                      <SelectValue placeholder="Subscription" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All Status</SelectItem>
                      <SelectItem value="active">Active</SelectItem>
                      <SelectItem value="trialing">Trial</SelectItem>
                      <SelectItem value="free">Free</SelectItem>
                      <SelectItem value="past_due">Past Due</SelectItem>
                      <SelectItem value="canceled">Canceled</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                {/* Onboarding Filter */}
                <Select value={onboardingFilter} onValueChange={setOnboardingFilter}>
                  <SelectTrigger className="w-[140px] bg-white border-gray-300">
                    <SelectValue placeholder="Onboarding" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Stages</SelectItem>
                    <SelectItem value="completed">Completed</SelectItem>
                    <SelectItem value="in_progress">In Progress</SelectItem>
                    <SelectItem value="not_started">Not Started</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {/* Results Count - Right side on desktop, below on mobile */}
              <div className="flex items-center justify-end lg:justify-start">
                <p className="text-sm text-gray-600">
                  {filteredAndSortedOrganizations.length} organizations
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
                      <TableHead className="min-w-[250px] text-xs font-medium text-[#667085] py-4">Organization</TableHead>
                      <TableHead className="min-w-[120px] text-xs font-medium text-[#667085]">
                        <Button
                          variant="ghost"
                          onClick={() => handleSort('created_at')}
                          className="h-auto p-0 text-xs font-medium text-[#667085] hover:bg-transparent hover:text-gray-900"
                        >
                          Sign Up Date
                          <span className="ml-1 text-[#667085]">
                            {getSortIcon('created_at')}
                          </span>
                        </Button>
                      </TableHead>
                      <TableHead className="min-w-[200px] text-xs font-medium text-[#667085]">User Details</TableHead>
                      <TableHead className="min-w-[120px] text-xs font-medium text-[#667085]">
                        <Button
                          variant="ghost"
                          onClick={() => handleSort('industry')}
                          className="h-auto p-0 text-xs font-medium text-[#667085] hover:bg-transparent hover:text-gray-900"
                        >
                          Industry
                          <span className="ml-1 text-[#667085]">
                            {getSortIcon('industry')}
                          </span>
                        </Button>
                      </TableHead>
                      <TableHead className="min-w-[150px] text-xs font-medium text-[#667085] hidden lg:table-cell">Website</TableHead>
                      <TableHead className="min-w-[120px] text-xs font-medium text-[#667085]">Onboarding</TableHead>
                      <TableHead className="min-w-[120px] text-xs font-medium text-[#667085]">
                        <Button
                          variant="ghost"
                          onClick={() => handleSort('subscription_status')}
                          className="h-auto p-0 text-xs font-medium text-[#667085] hover:bg-transparent hover:text-gray-900"
                        >
                          Subscription
                          <span className="ml-1 text-[#667085]">
                            {getSortIcon('subscription_status')}
                          </span>
                        </Button>
                      </TableHead>
                      <TableHead className="min-w-[100px] text-xs font-medium text-[#667085]">
                        <Button
                          variant="ghost"
                          onClick={() => handleSort('active_agents_count')}
                          className="h-auto p-0 text-xs font-medium text-[#667085] hover:bg-transparent hover:text-gray-900"
                        >
                          Agents
                          <span className="ml-1 text-[#667085]">
                            {getSortIcon('active_agents_count')}
                          </span>
                        </Button>
                      </TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredAndSortedOrganizations.map((org) => {
                      const subscriptionDisplay = organizationMonitoringService.getSubscriptionStatusDisplay(org.subscription_status);
                      const onboardingStage = organizationMonitoringService.getOnboardingStage(org.onboarding_meta);
                      const userDisplayName = organizationMonitoringService.getDisplayName(org);
                      
                      return (
                        <TableRow key={org.id} className="hover:bg-gray-50 border-b border-gray-200">
                          {/* Organization Column */}
                          <TableCell className="py-4">
                            <div className="flex items-center gap-3">
                              {/* Organization Logo or Initials */}
                              <div className="flex-shrink-0">
                                {org.logo_url ? (
                                  <img
                                    src={org.logo_url}
                                    alt={org.name}
                                    className="w-10 h-10 rounded-lg object-cover"
                                  />
                                ) : (
                                  <div className={`w-10 h-10 rounded-lg flex items-center justify-center text-white text-sm font-medium ${getAvatarColor(org.name)}`}>
                                    {getOrganizationInitials(org.name)}
                                  </div>
                                )}
                              </div>
                              <div className="flex flex-col">
                                <span className="font-medium text-gray-900">{org.name}</span>
                                <span className="text-sm text-gray-500">{org.id.slice(0, 8)}...</span>
                              </div>
                            </div>
                          </TableCell>

                          {/* Sign Up Date Column */}
                          <TableCell className="py-4">
                            <div className="text-sm text-gray-600">
                              {org.created_at ? formatRelativeDate(org.created_at) : '-'}
                            </div>
                          </TableCell>

                          {/* User Details Column */}
                          <TableCell className="py-4">
                            <div className="flex flex-col">
                              <span className="font-medium text-gray-900">{userDisplayName}</span>
                              <span className="text-sm text-gray-500">{org.profile_email || '-'}</span>
                            </div>
                          </TableCell>

                          {/* Industry Column */}
                          <TableCell className="py-4">
                            <div className="text-sm text-gray-700">
                              {org.industry_name ? (
                                <span>
                                  {org.industry_emoji && `${org.industry_emoji} `}
                                  {org.industry_name}
                                </span>
                              ) : (
                                <span className="text-gray-400">-</span>
                              )}
                            </div>
                          </TableCell>

                          {/* Website Column - Hidden on mobile */}
                          <TableCell className="py-4 hidden lg:table-cell">
                            <div className="text-sm text-gray-700 max-w-[150px] truncate">
                              {org.website ? (
                                <a 
                                  href={org.website.startsWith('http') ? org.website : `https://${org.website}`}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="text-blue-600 hover:underline"
                                >
                                  {org.website.replace(/^https?:\/\//, '')}
                                </a>
                              ) : (
                                <span className="text-gray-400">-</span>
                              )}
                            </div>
                          </TableCell>

                          {/* Onboarding Column */}
                          <TableCell className="py-4">
                            <Badge 
                              variant={onboardingStage === "Completed" ? "default" : "secondary"}
                              className={onboardingStage === "Completed" ? "bg-green-100 text-green-800 border-green-200" : "bg-yellow-100 text-yellow-800 border-yellow-200"}
                            >
                              {onboardingStage}
                            </Badge>
                          </TableCell>

                          {/* Subscription Column */}
                          <TableCell className="py-4">
                            <div className="flex flex-col gap-1">
                              <Badge 
                                variant={subscriptionDisplay.variant}
                                className={subscriptionDisplay.className}
                              >
                                {subscriptionDisplay.text}
                              </Badge>
                              {org.plan_name && (
                                <span className="text-xs text-gray-500">{org.plan_name}</span>
                              )}
                            </div>
                          </TableCell>

                          {/* Agents Column */}
                          <TableCell className="py-4">
                            <div className="flex items-center gap-1">
                              <Users className="h-4 w-4 text-gray-400" />
                              <span className="text-sm font-medium">
                                {org.active_agents_count || 0}
                              </span>
                            </div>
                          </TableCell>
                        </TableRow>
                      );
                    })}

                    {filteredAndSortedOrganizations.length === 0 && !isLoading && (
                      <TableRow>
                        <TableCell colSpan={8} className="text-center py-12">
                          <div className="flex flex-col items-center gap-2">
                            <Building2 className="h-12 w-12 text-gray-300" />
                            <p className="text-gray-500 text-lg">No organizations found</p>
                            <p className="text-gray-400 text-sm">
                              Try adjusting your search or filter criteria
                            </p>
                          </div>
                        </TableCell>
                      </TableRow>
                    )}
                  </TableBody>
                </Table>
              </div>
            </div>
          </div>
        </div>
      </SuperAdminLayout>
    </MainLayout>
  );
};

export default OrganizationsPage; 