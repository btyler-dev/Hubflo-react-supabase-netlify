
import { FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { UseFormReturn } from "react-hook-form";

interface GuidelinesTabProps {
  form: UseFormReturn<any>;
}

const GuidelinesTab = ({ form }: GuidelinesTabProps) => {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Important Guidelines</CardTitle>
        <CardDescription>
          Critical instructions that your agent must follow.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <FormField
          control={form.control}
          name="important_instructions"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Important Instructions</FormLabel>
              <FormControl>
                <Textarea 
                  placeholder="Critical guidelines that should never be violated"
                  className="min-h-40"
                  {...field}
                  value={field.value || ''}
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
      </CardContent>
    </Card>
  );
};

export default GuidelinesTab;
