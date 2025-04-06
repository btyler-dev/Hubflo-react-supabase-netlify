
import { supabase } from "@/integrations/supabase/client";
import { AgentTemplate } from "@/types/agent-template";

export async function fetchTemplates(): Promise<AgentTemplate[]> {
  const { data, error } = await supabase
    .from('agent_templates')
    .select('*')
    .order('created_at', { ascending: false });
    
  if (error) {
    console.error('Error fetching templates:', error);
    throw error;
  }
  
  return data || [];
}

export async function createTemplate(template: Omit<AgentTemplate, 'id' | 'createdAt' | 'updatedAt'>) {
  const { data, error } = await supabase
    .from('agent_templates')
    .insert([{
      name: template.name,
      description: template.description,
      icon: template.icon,
      is_active: template.isActive !== false
    }])
    .select();
    
  if (error) {
    console.error('Error creating template:', error);
    throw error;
  }
  
  return data?.[0];
}

export async function updateTemplate(id: string, template: Partial<AgentTemplate>) {
  const { data, error } = await supabase
    .from('agent_templates')
    .update({
      name: template.name,
      description: template.description,
      icon: template.icon,
      is_active: template.isActive
    })
    .eq('id', id)
    .select();
    
  if (error) {
    console.error('Error updating template:', error);
    throw error;
  }
  
  return data?.[0];
}

export async function deleteTemplate(id: string) {
  const { error } = await supabase
    .from('agent_templates')
    .delete()
    .eq('id', id);
    
  if (error) {
    console.error('Error deleting template:', error);
    throw error;
  }
  
  return true;
}
