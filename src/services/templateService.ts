
import { supabase } from "@/integrations/supabase/client";
import { AgentTemplate } from "@/types/agent-template";

export async function fetchTemplates(): Promise<AgentTemplate[]> {
  const { data, error } = await supabase
    .from('agents')
    .select('id, title, description, avatar_url, created_at, updated_at, is_active')
    .eq('is_template', true) // Filter to only get agents marked as templates
    .order('created_at', { ascending: false });
    
  if (error) {
    console.error('Error fetching templates:', error);
    throw error;
  }
  
  // Map the response to match our AgentTemplate type
  return data?.map(template => ({
    id: template.id,
    name: template.title,
    description: template.description,
    icon: template.avatar_url,
    createdAt: template.created_at,
    updatedAt: template.updated_at,
    isActive: template.is_active
  })) || [];
}

export async function createTemplate(template: Omit<AgentTemplate, 'id' | 'createdAt' | 'updatedAt'>) {
  // Get the current user's profile to find their organization
  const { data: userData } = await supabase.auth.getUser();
  if (!userData?.user?.id) {
    throw new Error('User not authenticated');
  }
  
  const { data: profileData, error: profileError } = await supabase
    .from('profiles')
    .select('organization_id')
    .eq('id', userData.user.id)
    .single();
    
  if (profileError) throw profileError;
  if (!profileData?.organization_id) {
    throw new Error('User has no organization');
  }
  
  const { data, error } = await supabase
    .from('agents')
    .insert({
      title: template.name,
      description: template.description,
      avatar_url: template.icon,
      is_active: template.isActive !== false,
      is_template: true, // Mark this agent as a template
      organization_id: profileData.organization_id,
      created_by: userData.user.id
    })
    .select('id, title, description, avatar_url, created_at, updated_at, is_active')
    .single();
    
  if (error) {
    console.error('Error creating template:', error);
    throw error;
  }
  
  // Map the response to match our AgentTemplate type
  return {
    id: data.id,
    name: data.title,
    description: data.description,
    icon: data.avatar_url,
    createdAt: data.created_at,
    updatedAt: data.updated_at,
    isActive: data.is_active
  } as AgentTemplate;
}

export async function updateTemplate(id: string, template: Partial<AgentTemplate>) {
  // Create a properly typed update object for Supabase
  // Use a specific object type instead of Record<string, any> to avoid recursion
  interface UpdateData {
    title?: string;
    description?: string;
    avatar_url?: string;
    is_active?: boolean;
  }
  
  const updateData: UpdateData = {};
  
  if (template.name !== undefined) updateData.title = template.name;
  if (template.description !== undefined) updateData.description = template.description;
  if (template.icon !== undefined) updateData.avatar_url = template.icon;
  if (template.isActive !== undefined) updateData.is_active = template.isActive;
  
  const { data, error } = await supabase
    .from('agents')
    .update(updateData) // Use the properly typed updateData object
    .eq('id', id)
    .eq('is_template', true) // Only update if it's a template
    .select('id, title, description, avatar_url, created_at, updated_at, is_active')
    .single();
    
  if (error) {
    console.error('Error updating template:', error);
    throw error;
  }
  
  // Map the response to match our AgentTemplate type
  return {
    id: data.id,
    name: data.title,
    description: data.description,
    icon: data.avatar_url,
    createdAt: data.created_at,
    updatedAt: data.updated_at,
    isActive: data.is_active
  } as AgentTemplate;
}

export async function deleteTemplate(id: string) {
  // We'll soft delete by setting is_template to false
  const { error } = await supabase
    .from('agents')
    .update({ is_template: false }) // This is fine since we're directly interacting with the database column
    .eq('id', id)
    .eq('is_template', true); // Only delete if it's a template
    
  if (error) {
    console.error('Error deleting template:', error);
    throw error;
  }
  
  return true;
}
