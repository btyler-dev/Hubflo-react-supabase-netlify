import { useState, useEffect } from 'react';
import { getLastAgentFunctionCall } from '@/services/agentGenerationService';
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';

export default function AgentDebugPage() {
  const [functionCall, setFunctionCall] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const { toast } = useToast();

  const fetchLastCall = async () => {
    setLoading(true);
    try {
      const { data, error } = await getLastAgentFunctionCall();
      
      if (error) throw error;
      
      setFunctionCall(data);
      toast({
        title: "Data loaded",
        description: "Successfully retrieved the last agent function call",
      });
    } catch (error) {
      toast({
        variant: "destructive",
        title: "Error",
        description: error instanceof Error ? error.message : 'Failed to load data',
      });
    } finally {
      setLoading(false);
    }
  };

  // Format JSON for display
  const formatJSON = (json: any): string => {
    try {
      return JSON.stringify(json, null, 2);
    } catch (e) {
      return String(json);
    }
  };

  return (
    <div className="container mx-auto py-8">
      <h1 className="text-2xl font-bold mb-4">Agent Debug Page</h1>
      <div className="mb-6">
        <Button 
          onClick={fetchLastCall} 
          disabled={loading}
          className="mr-2"
        >
          {loading ? 'Loading...' : 'Fetch Last Agent Function Call'}
        </Button>
      </div>

      {functionCall && (
        <div className="border rounded-lg p-4 bg-gray-50">
          <h2 className="text-xl font-semibold mb-2">Last Function Call</h2>
          <p className="text-sm text-gray-500 mb-4">
            Timestamp: {functionCall.timestamp || 'Unknown'}
          </p>
          
          <div className="mb-4">
            <h3 className="text-lg font-medium mb-2">Function Call Data</h3>
            <pre className="bg-gray-800 text-white p-4 rounded overflow-auto max-h-[400px]">
              {formatJSON(functionCall.functionCall)}
            </pre>
          </div>
          
          {functionCall.functionCall?.questions && (
            <div className="mt-6">
              <h3 className="text-lg font-medium mb-2">Questions</h3>
              <div className="space-y-4">
                {functionCall.functionCall.questions.map((question: any, index: number) => (
                  <div key={index} className="border p-3 rounded bg-white">
                    <h4 className="font-medium">{question.label}</h4>
                    <p className="text-sm text-gray-600">{question.instructions}</p>
                    <div className="flex mt-2 text-xs text-gray-500">
                      <span className="mr-4">Type: {question.answerType}</span>
                      <span>{question.isRequired ? 'Required' : 'Optional'}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
} 