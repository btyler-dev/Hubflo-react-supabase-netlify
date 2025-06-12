import React from 'react';
import { FuturisticLoader } from './FuturisticLoader';

interface FullScreenLoaderProps {
  message?: string;
}

const FullScreenLoader: React.FC<FullScreenLoaderProps> = ({ message = "Loading..." }) => {
  return (
    <div className="fixed inset-0 bg-background/80 backdrop-blur-sm flex flex-col justify-center items-center z-50">
      <div className="mb-8">
        <FuturisticLoader size={180} />
      </div>
      {message && <p className="mt-4 text-xl text-foreground animate-pulse">{message}</p>}
    </div>
  );
};

export default FullScreenLoader; 