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
import { useToast } from "@/hooks/use-toast";
import { Spinner } from "@/components/ui/spinner";
import { format } from "date-fns";
import { useNavigate } from "react-router-dom";
import { User, Mail, CalendarDays, Filter } from "lucide-react";
import { Link } from "react-router-dom";
import PageHeader from "@/components/layout/PageHeader";

interface SortConfig {
  key: keyof Contact;
  direction: "asc" | "desc";
}

const ContactsPage = () => {
  const { toast } = useToast();
  const navigate = useNavigate();
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [filteredContacts, setFilteredContacts] = useState<Contact[]>([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedAgentId, setSelectedAgentId] = useState<string>("all");
  const [isLoading, setIsLoading] = useState(true);
  const [sortConfig, setSortConfig] = useState<SortConfig>({
    key: "conversation_date",
    direction: "desc",
  });

  useEffect(() => {
    const fetchContacts = async () => {
      try {
        setIsLoading(true);
        const { data, error } = await contactService.getContacts();
        if (error) throw error;
        setContacts(data || []);
      } catch (error) {
        console.error("Error fetching contacts:", error);
        toast({
          variant: "destructive",
          title: "Failed to load contacts",
          description:
            error instanceof Error ? error.message : "An unexpected error occurred",
        });
      } finally {
        setIsLoading(false);
      }
    };

    fetchContacts();
  }, [toast]);

  const uniqueAgents = useMemo(() => {
    const agentMap = new Map<string, string>();
    contacts.forEach((contact) => {
      if (!agentMap.has(contact.agent_id)) {
        agentMap.set(contact.agent_id, contact.agent_title);
      }
    });
    return Array.from(agentMap.entries()).map(([id, title]) => ({ id, title }));
  }, [contacts]);

  useEffect(() => {
    let list = contacts;

    if (selectedAgentId !== "all") {
      list = list.filter((contact) => contact.agent_id === selectedAgentId);
    }

    list = contactService.filterContacts(list, searchTerm);

    list = [...list].sort((a, b) => {
      const { key, direction } = sortConfig;
      const aVal = a[key];
      const bVal = b[key];
      if (aVal === bVal) return 0;
      const compare = aVal > bVal ? 1 : -1;
      return direction === "asc" ? compare : -1 * compare;
    });

    setFilteredContacts(list);
  }, [contacts, searchTerm, sortConfig, selectedAgentId]);

  const requestSort = (key: keyof Contact) => {
    let direction: "asc" | "desc" = "asc";
    if (sortConfig.key === key && sortConfig.direction === "asc") {
      direction = "desc";
    }
    setSortConfig({ key, direction });
  };

  const getSortIndicator = (key: keyof Contact) => {
    if (sortConfig.key !== key) return null;
    return sortConfig.direction === "asc" ? "▲" : "▼";
  };

  const handleViewConversation = (conversationId: string) => {
    navigate("/inbox", { state: { selectedConversationId: conversationId } });
  };

  return (
    <MainLayout>
      <PageHeader title="Contacts" />
      <div className="h-full w-full flex flex-col">
        <div className="px-6 py-4">
          <div className="flex justify-between items-center">
            <div className="text-sm text-muted-foreground">
              {!isLoading && `${filteredContacts.length} contacts found`}
            </div>
            <div className="flex items-center gap-3">
              <Select value={selectedAgentId} onValueChange={setSelectedAgentId}>
                <SelectTrigger className="w-[200px]">
                  <Filter className="h-4 w-4 mr-2 text-muted-foreground" />
                  <SelectValue placeholder="Filter by agent..." />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Agents</SelectItem>
                  {uniqueAgents.map(agent => (
                    <SelectItem key={agent.id} value={agent.id}>{agent.title}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <div className="relative w-64">
                <Input
                  placeholder="Search by name or email..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                />
              </div>
            </div>
          </div>
        </div>

        <div className="flex-1 overflow-auto px-6 pb-4">
          {isLoading ? (
            <div className="flex items-center justify-center h-full">
              <Spinner size="lg" />
            </div>
          ) : filteredContacts.length === 0 ? (
            <div className="text-center text-muted-foreground py-10">
              {searchTerm || selectedAgentId !== 'all' ? 'No contacts match your filters.' : 'No contacts found.'}
            </div>
          ) : (
            <div className="rounded-md bg-white">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead
                      className="cursor-pointer py-2"
                      onClick={() => requestSort("name")}
                    >
                      Name {getSortIndicator("name")}
                    </TableHead>
                    <TableHead
                      className="cursor-pointer py-2"
                      onClick={() => requestSort("email")}
                    >
                      Email {getSortIndicator("email")}
                    </TableHead>
                    <TableHead
                      className="cursor-pointer py-2"
                      onClick={() => requestSort("conversation_date")}
                    >
                      Conversation Date {getSortIndicator("conversation_date")}
                    </TableHead>
                    <TableHead className="py-2">Agent</TableHead>
                    <TableHead className="text-right py-2">Conversation</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredContacts.map((contact) => (
                    <TableRow key={`${contact.conversation_id}-${contact.id}`}>
                      <TableCell className="font-medium py-2">
                        <div className="flex items-center gap-2">
                          <User className="h-4 w-4 text-muted-foreground flex-shrink-0" />
                          <span className="truncate">{contact.name}</span>
                        </div>
                      </TableCell>
                      <TableCell className="py-2">
                        <div className="flex items-center gap-2">
                          <Mail className="h-4 w-4 text-muted-foreground flex-shrink-0" />
                          <span className="truncate">{contact.email}</span>
                        </div>
                      </TableCell>
                      <TableCell className="py-2">
                        <div className="flex items-center gap-2 whitespace-nowrap">
                          <CalendarDays className="h-4 w-4 text-muted-foreground flex-shrink-0" />
                          <span>{format(new Date(contact.conversation_date), "PPpp")}</span>
                        </div>
                      </TableCell>
                      <TableCell className="py-2">
                        <Link to={`/agents/${contact.agent_id}`}> 
                          <Badge variant="secondary" className="cursor-pointer hover:bg-muted">
                            {contact.agent_title}
                          </Badge>
                        </Link>
                      </TableCell>
                      <TableCell className="text-right py-2">
                        <Button 
                            variant="outline" 
                            size="sm"
                            onClick={() => handleViewConversation(contact.conversation_id)}
                        >
                          View
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </div>
      </div>
    </MainLayout>
  );
};

export default ContactsPage; 