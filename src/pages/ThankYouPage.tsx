import React, { useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Home } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { Navigate, useNavigate } from 'react-router-dom';
import confetti from 'canvas-confetti';
import { ChatBubble } from '@/components/onboarding/ChatBubble';

export default function ThankYouPage() {
  const { user, organization } = useAuth();
  const navigate = useNavigate();
  const [showMessage, setShowMessage] = useState(false);
  const [showButton, setShowButton] = useState(false);

  // Redirect to login if not authenticated
  if (!user) {
    return <Navigate to="/login" replace />;
  }

  useEffect(() => {
    // Trigger confetti animation on mount
    confetti({
      particleCount: 100,
      spread: 70,
      origin: { y: 0.6 }
    });

    // Show message after a short delay
    setTimeout(() => {
      setShowMessage(true);
    }, 500);
  }, []);

  const handleTypingComplete = () => {
    // Show button after typing completes
    setTimeout(() => {
      setShowButton(true);
    }, 300);
  };

  const handleOpenDashboard = () => {
    navigate('/');
  };

  const thankYouMessage = `🎉 Congratulations, ${user?.email?.split('@')[0] || 'friend'}!

Your subscription has been successfully activated. Welcome to the ${organization?.name || 'Hubflo'} family!

You now have full access to all the features in your plan. Your AI agents are ready to help you grow your business.

What's next?
• Create and customize your AI agents
• Add knowledge base content to train your agents
• Embed agents on your website or share via links
• Monitor conversations and improve agent responses

Let's get started!`;

  return (
    <div className="min-h-screen bg-gradient-to-t from-amber-100/30 via-amber-50/20 to-white relative overflow-hidden">
      {/* Background elements */}
      <div className="absolute -left-16 -top-16 w-32 h-32 bg-gradient-to-t from-yellow-400 to-amber-300 rounded-full opacity-10 blur-2xl"></div>
      <div className="absolute -right-16 -bottom-16 w-32 h-32 bg-gradient-to-t from-amber-400 to-yellow-300 rounded-full opacity-10 blur-2xl"></div>
      
      <div className="flex-1 flex flex-col justify-center items-center px-4 relative z-10 min-h-screen">
        <div className="max-w-2xl w-full">
          {/* Logo */}
          <div className="flex justify-center mb-8">
            <img 
              src="https://gvaimfxjrywshlnkxrbi.supabase.co/storage/v1/object/public/image_library/public_images/hubflo%20agents%20horizontal%20dark.svg" 
              alt="Hubflo Agents Logo" 
              className="h-[50px] w-auto" 
            />
          </div>
          
          {/* Chat bubble with avatar */}
          {showMessage && (
            <ChatBubble
              message={thankYouMessage}
              isTyping={true}
              onTypingComplete={handleTypingComplete}
              showAvatar={true}
            />
          )}

          {/* Action button */}
          {showButton && (
            <div className="flex justify-center mt-6 animate-fade-in">
              <Button
                size="lg"
                onClick={handleOpenDashboard}
                className="bg-[#ecb22d] hover:bg-[#d9a429] text-white px-8 py-3 text-lg font-medium shadow-sm transition-all duration-200 hover:shadow-md"
              >
                <Home className="mr-2 h-5 w-5" />
                Open Dashboard
              </Button>
            </div>
          )}

          {/* Help text */}
          {showButton && (
            <p className="text-center text-sm text-gray-500 mt-6 animate-fade-in">
              Need help getting started? Check out our{' '}
              <a href="/knowledge" className="text-[#ecb22d] hover:text-[#d9a429] underline">
                documentation
              </a>{' '}
              or{' '}
              <a href="mailto:support@hubflo.com" className="text-[#ecb22d] hover:text-[#d9a429] underline">
                contact support
              </a>
              .
            </p>
          )}
        </div>
      </div>
    </div>
  );
} 