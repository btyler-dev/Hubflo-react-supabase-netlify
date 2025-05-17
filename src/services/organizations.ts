import { supabase } from "@/integrations/supabase/client";
import { Tables } from "@/types/database.types";

export async function updateOrganization(
  organizationId: string,
  data: Partial<Tables<"organizations">>
): Promise<void> {
  try {
    const { error } = await supabase
      .from("organizations")
      .update(data)
      .eq("id", organizationId);

    if (error) {
      throw error;
    }
  } catch (error) {
    console.error("Error updating organization:", error);
    throw error;
  }
} 