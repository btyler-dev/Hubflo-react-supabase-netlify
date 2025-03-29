
import { supabase } from "@/integrations/supabase/client";

/**
 * Upload an image to a specified Supabase storage bucket
 */
export const uploadImageToStorage = async (
  file: File,
  bucketName: string,
  folderPath: string = "",
  uniquePrefix?: string,
  organizationId?: string
): Promise<string> => {
  // Generate a unique filename to avoid collisions
  const fileExt = file.name.split('.').pop();
  const fileName = `${uniquePrefix || 'img'}-${Date.now()}.${fileExt}`;
  const filePath = folderPath ? `${folderPath}/${fileName}` : fileName;
  
  // Upload to the bucket
  const { data, error } = await supabase.storage
    .from(bucketName)
    .upload(filePath, file, {
      cacheControl: '3600',
      upsert: true
    });

  if (error) {
    throw error;
  }

  // Get public URL
  const { data: publicUrlData } = supabase.storage
    .from(bucketName)
    .getPublicUrl(filePath);

  return publicUrlData.publicUrl;
};

/**
 * Validate an image file for upload
 */
export const validateImageFile = (
  file: File, 
  options: { 
    maxSizeMB?: number, 
    allowedTypes?: string[] 
  } = {}
): { valid: boolean; error?: string } => {
  const maxSizeMB = options.maxSizeMB || 2; // Default to 2MB
  const allowedTypes = options.allowedTypes || ['jpg', 'jpeg', 'png', 'gif', 'webp'];
  
  // Check file type
  const fileExt = file.name.split('.').pop()?.toLowerCase();
  if (!fileExt || !allowedTypes.includes(fileExt)) {
    return { 
      valid: false, 
      error: `Invalid file type. Please upload one of: ${allowedTypes.join(', ')}` 
    };
  }

  // Check file size
  if (file.size > maxSizeMB * 1024 * 1024) {
    return { 
      valid: false, 
      error: `File too large. Maximum size is ${maxSizeMB}MB.` 
    };
  }

  return { valid: true };
};

/**
 * Adds a new image to the image library
 */
export const addImageToLibrary = async (
  file: File,
  type: "avatar" | "banner",
  organizationId: string
): Promise<string> => {
  // Validate the image
  const validation = validateImageFile(file, {
    maxSizeMB: type === "avatar" ? 2 : 5,
    allowedTypes: ['jpg', 'jpeg', 'png', 'gif', 'webp']
  });
  
  if (!validation.valid) {
    throw new Error(validation.error);
  }
  
  // Upload to the image library bucket with organization-specific path
  return await uploadImageToStorage(
    file,
    'image_library',
    `${type}s/${organizationId}`,
    type
  );
};
