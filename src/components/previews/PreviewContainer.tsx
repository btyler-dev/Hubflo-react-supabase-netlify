import React from 'react';
import { cn } from '@/lib/utils';

interface PreviewContainerProps {
  title: string;
  children: React.ReactNode;
  className?: string;
}

const PreviewContainer: React.FC<PreviewContainerProps> = ({
  title,
  children,
  className
}) => {
  return (
    <div className={cn("bg-gray-50 rounded-lg border", className)}>
      <div className="p-4 border-b bg-white rounded-t-lg">
        <h3 className="text-sm font-medium text-gray-600 flex items-center gap-2">
          <div className="w-2 h-2 bg-green-500 rounded-full"></div>
          {title}
        </h3>
      </div>
      <div className="p-4">
        <div className="bg-white rounded-lg shadow-sm border overflow-hidden">
          {children}
        </div>
      </div>
    </div>
  );
};

export default PreviewContainer; 