import React from 'react';
import { Spinner } from '@/components/ui/spinner'; // Assuming Spinner exists

interface FullScreenLoaderProps {
  message?: string;
}

const FullScreenLoader: React.FC<FullScreenLoaderProps> = ({ message = "Loading..." }) => {
  return (
    <div className="fixed inset-0 bg-background/80 backdrop-blur-sm flex flex-col justify-center items-center z-50">
      {/* Optional: Add a futuristic animation here later */}
      <Spinner size="lg" />
      {message && <p className="mt-4 text-lg text-foreground animate-pulse">{message}</p>}
    </div>
  );
};

export default FullScreenLoader; 