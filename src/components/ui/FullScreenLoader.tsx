import React from 'react';
import { FuturisticLoader } from './FuturisticLoader';

interface FullScreenLoaderProps {
  message?: string;
}

const FullScreenLoader: React.FC<FullScreenLoaderProps> = ({ message = "Loading..." }) => {
  return (
    <div className="fixed inset-0 bg-background/80 backdrop-blur-sm flex flex-col justify-center items-center z-50">
      {/* Optional: Add a futuristic animation here later */}
      <FuturisticLoader size={60} />
      {message && <p className="mt-4 text-lg text-foreground animate-pulse">{message}</p>}
    </div>
  );
};

export default FullScreenLoader; 