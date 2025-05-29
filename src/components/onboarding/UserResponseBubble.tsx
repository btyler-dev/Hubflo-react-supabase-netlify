import React from 'react';

interface UserResponseBubbleProps {
  message: string;
}

export function UserResponseBubble({ message }: UserResponseBubbleProps) {
  return (
    <div className="flex justify-end mb-6">
      <div className="bg-[#d9a429] text-white p-4 rounded-2xl shadow-md max-w-md font-medium border border-[#ecb22d]">
        <span className="text-white">{message}</span>
      </div>
    </div>
  );
} 