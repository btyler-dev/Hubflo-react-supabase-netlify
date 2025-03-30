
import React from 'react';
import MainLayout from '@/components/layout/MainLayout';
import EdgeFunctionDebugger from '@/components/agent/debug/EdgeFunctionDebugger';

const EdgeFunctionDebug = () => {
  return (
    <MainLayout>
      <div className="px-6 py-6 w-full">
        <h1 className="text-2xl font-bold mb-6">Edge Function Debugger</h1>
        <EdgeFunctionDebugger />
      </div>
    </MainLayout>
  );
};

export default EdgeFunctionDebug;
