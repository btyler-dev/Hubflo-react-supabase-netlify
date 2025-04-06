
import React from "react";
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Edit, Trash2 } from "lucide-react";
import { AgentTemplate } from "@/types/agent-template";

interface TemplateTableProps {
  templates: AgentTemplate[];
  onEdit: (template: AgentTemplate) => void;
  onDelete: (template: AgentTemplate) => void;
}

const TemplateTable: React.FC<TemplateTableProps> = ({ templates, onEdit, onDelete }) => {
  const truncateText = (text: string, maxLength: number) => {
    if (!text) return '';
    return text.length > maxLength ? `${text.substring(0, maxLength)}...` : text;
  };

  return (
    <div className="rounded-md border">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead className="w-[50px]">Icon</TableHead>
            <TableHead className="w-[200px]">Title</TableHead>
            <TableHead>Description</TableHead>
            <TableHead className="text-right w-[100px]">Actions</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {templates.length === 0 ? (
            <TableRow>
              <TableCell colSpan={4} className="text-center py-8 text-muted-foreground">
                No templates found
              </TableCell>
            </TableRow>
          ) : (
            templates.map((template) => (
              <TableRow key={template.id}>
                <TableCell>
                  {template.icon && (
                    <div className="bg-secondary h-8 w-8 rounded-full flex items-center justify-center">
                      {template.icon}
                    </div>
                  )}
                </TableCell>
                <TableCell className="font-medium">{template.name}</TableCell>
                <TableCell>{truncateText(template.description, 30)}</TableCell>
                <TableCell className="text-right">
                  <div className="flex justify-end gap-2">
                    <Button
                      variant="ghost" 
                      size="sm" 
                      onClick={() => onEdit(template)}
                      aria-label={`Edit ${template.name}`}
                    >
                      <Edit className="h-4 w-4" />
                    </Button>
                    <Button
                      variant="ghost" 
                      size="sm" 
                      onClick={() => onDelete(template)}
                      aria-label={`Delete ${template.name}`}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </TableCell>
              </TableRow>
            ))
          )}
        </TableBody>
      </Table>
    </div>
  );
};

export default TemplateTable;
