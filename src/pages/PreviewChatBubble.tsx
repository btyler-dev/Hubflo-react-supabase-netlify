import { useParams } from 'react-router-dom';
import { useEffect } from 'react';
import { usePublicAgent } from '@/hooks/agent/usePublicAgent';
import { Card } from '@/components/ui/card';
import MainLayout from "@/components/layout/MainLayout";
import PageHeader from '@/components/layout/PageHeader';

const PreviewChatBubble = () => {
  const { publicId } = useParams<{ publicId: string }>();
  const { agent, organization } = usePublicAgent(publicId);
  
  useEffect(() => {
    if (!agent) return;
    
    // Create and inject the embed script for the preview
    const script = document.createElement('script');
    script.type = 'text/javascript';
    script.async = true;
    script.src = `${window.location.origin}/embed.js`;
    script.dataset.agentId = publicId || '';
    script.dataset.type = 'bubble';
    script.dataset.welcomeMessage = agent.welcome_message || 'Hi! How can I assist you?';
    
    document.body.appendChild(script);
    
    return () => {
      // Clean up the script when component unmounts
      if (script.parentNode) {
        script.parentNode.removeChild(script);
      }
      
      // Also remove any widget elements that were created
      const container = document.querySelector('.ai-chat-widget-container');
      if (container && container.parentNode) {
        container.parentNode.removeChild(container);
      }
    };
  }, [agent, publicId]);
  
  return (
    <MainLayout>
      <PageHeader title="Chat Bubble Preview" />
      <div className="container mx-auto py-10 px-4 max-w-screen-lg">
        <Card className="shadow-md bg-white p-8">
          <p className="text-gray-700 mb-4">
            This page shows how your chat bubble will appear on your website. The bubble should appear in the bottom right corner of this page.
          </p>
          <div className="prose max-w-none">
            <h2>Key Features</h2>
            <ul>
              <li>Customizable welcome message</li>
              <li>Automatic brand color inheritance</li>
              <li>Mobile-responsive design</li>
              <li>Seamless authentication flow</li>
            </ul>
            
            <h2>Sample Content</h2>
            <p>
              This is sample content to simulate a webpage where your chat bubble would be embedded.
              Your visitors will see the chat bubble in the bottom right corner of any page where
              you've added the embed code.
            </p>
            
            <h2>Testing Instructions</h2>
            <p>
              Click on the bubble to open the chat window. Try interacting with the agent to test
              the full experience as your users would see it.
            </p>
          </div>
        </Card>
      </div>
    </MainLayout>
  );
};

export default PreviewChatBubble;
