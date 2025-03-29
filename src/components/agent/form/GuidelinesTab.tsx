
import { FormField } from "@/components/ui/form";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { UseFormReturn } from "react-hook-form";

interface GuidelinesTabProps {
  form: UseFormReturn<any>;
}

// This component is now empty as the "Important Instructions" field has been removed
const GuidelinesTab = ({ form }: GuidelinesTabProps) => {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Guidelines</CardTitle>
        <CardDescription>
          This section has been removed.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <p className="text-muted-foreground">
          The important instructions field has been removed as requested.
        </p>
      </CardContent>
    </Card>
  );
};

export default GuidelinesTab;
