
import { useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';

/**
 * This component is now just a redirect to the proper Edge Function
 * The actual data is returned by the Edge Function directly
 */
const PublicAgentAPI = () => {
  const { publicId } = useParams<{ publicId: string }>();
  const navigate = useNavigate();
  
  useEffect(() => {
    // Redirect to the chat page instead of trying to render JSON
    if (publicId) {
      navigate(`/chat/${publicId}`);
    } else {
      navigate('/');
    }
  }, [publicId, navigate]);
  
  // This page only redirects now
  return (
    <div className="flex min-h-screen items-center justify-center">
      <div className="text-center">
        <p>Redirecting to chat...</p>
      </div>
    </div>
  );
};

export default PublicAgentAPI;
