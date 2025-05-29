import React, { useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { CheckCircle, Home } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { Navigate, useNavigate } from 'react-router-dom';
import confetti from 'canvas-confetti';

export default function ThankYouPage() {
  const { user, organization } = useAuth();
  const navigate = useNavigate();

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
  }, []);

  const handleOpenDashboard = () => {
    navigate('/');
  };

  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
      <Card className="max-w-2xl w-full">
        <CardHeader className="text-center pb-8">
          <div className="flex justify-center mb-4">
            <CheckCircle className="h-16 w-16 text-green-500" />
          </div>
          <CardTitle className="text-3xl font-bold">
            🎉 Thank You for Subscribing!
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="text-center space-y-4">
            <p className="text-lg text-gray-600">
              Welcome to the {organization?.name || 'Hubflo'} family! Your subscription has been successfully activated.
            </p>
            <p className="text-gray-600">
              You now have full access to all the features in your plan. Your AI agents are ready to help you grow your business.
            </p>
          </div>

          <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
            <h3 className="font-semibold text-blue-900 mb-2">What's Next?</h3>
            <ul className="space-y-2 text-sm text-blue-800">
              <li>• Create and customize your AI agents</li>
              <li>• Add knowledge base content to train your agents</li>
              <li>• Embed agents on your website or share via links</li>
              <li>• Monitor conversations and improve agent responses</li>
            </ul>
          </div>

          <Button
            size="lg"
            className="w-full"
            onClick={handleOpenDashboard}
          >
            <Home className="mr-2 h-4 w-4" />
            Open Dashboard
          </Button>

          <p className="text-center text-sm text-gray-500">
            Need help getting started? Check out our{' '}
            <a href="/knowledge" className="text-primary hover:underline">
              documentation
            </a>{' '}
            or{' '}
            <a href="mailto:support@hubflo.com" className="text-primary hover:underline">
              contact support
            </a>
            .
          </p>
        </CardContent>
      </Card>
    </div>
  );
} 