
import { supabase } from "@/integrations/supabase/client";
import { AgentTemplate } from "@/types/agent-template";

export async function fetchTemplates(): Promise<AgentTemplate[]> {
  const { data, error } = await supabase
    .from('agents')
    .select('id, title as name, description, avatar_url as icon, created_at as createdAt, updated_at as updatedAt, is_active as isActive')
    .eq('is_template', true) // Filter to only get agents marked as templates
    .order('created_at', { ascending: false });
    
  if (error) {
    console.error('Error fetching templates:', error);
    throw error;
  }
  
  return data || [];
}

export async function createTemplate(template: Omit<AgentTemplate, 'id' | 'createdAt' | 'updatedAt'>) {
  const { data, error } = await supabase
    .from('agents')
    .insert([{
      title: template.name,
      description: template.description,
      avatar_url: template.icon,
      is_active: template.isActive !== false,
      is_template: true // Mark this agent as a template
    }])
    .select('id, title as name, description, avatar_url as icon, created_at as createdAt, updated_at as updatedAt, is_active as isActive');
    
  if (error) {
    console.error('Error creating template:', error);
    throw error;
  }
  
  return data?.[0] as AgentTemplate;
}

export async function updateTemplate(id: string, template: Partial<AgentTemplate>) {
  const updateData: Record<string, any> = {};
  
  if (template.name !== undefined) updateData.title = template.name;
  if (template.description !== undefined) updateData.description = template.description;
  if (template.icon !== undefined) updateData.avatar_url = template.icon;
  if (template.isActive !== undefined) updateData.is_active = template.isActive;
  
  const { data, error } = await supabase
    .from('agents')
    .update(updateData)
    .eq('id', id)
    .eq('is_template', true) // Only update if it's a template
    .select('id, title as name, description, avatar_url as icon, created_at as createdAt, updated_at as updatedAt, is_active as isActive');
    
  if (error) {
    console.error('Error updating template:', error);
    throw error;
  }
  
  return data?.[0] as AgentTemplate;
}

export async function deleteTemplate(id: string) {
  // We'll soft delete by setting is_template to false
  const { error } = await supabase
    .from('agents')
    .update({ is_template: false })
    .eq('id', id)
    .eq('is_template', true); // Only delete if it's a template
    
  if (error) {
    console.error('Error deleting template:', error);
    throw error;
  }
  
  return true;
}
