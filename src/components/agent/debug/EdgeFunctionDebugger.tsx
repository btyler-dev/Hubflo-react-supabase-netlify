
import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Loader2, CheckCircle2, XCircle } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';

const EdgeFunctionDebugger = () => {
  const [agentId, setAgentId] = useState('');
  const [message, setMessage] = useState('Hello, how can you help me?');
  const [isPublic, setIsPublic] = useState(true);
  const [conversationId, setConversationId] = useState('');
  
  const [isLoading, setIsLoading] = useState(false);
  const [response, setResponse] = useState<any>(null);
  const [error, setError] = useState<string | null>(null);
  const [logs, setLogs] = useState<string[]>([]);

  const addLog = (message: string) => {
    setLogs(prev => [...prev, `[${new Date().toISOString()}] ${message}`]);
  };

  const handleTest = async () => {
    setIsLoading(true);
    setError(null);
    setResponse(null);
    
    try {
      addLog(`Testing edge function with agent_id=${agentId}, is_public=${isPublic}`);
      
      const functionUrl = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/chat-with-agent`;
      addLog(`Calling edge function at: ${functionUrl}`);
      
      const payload = {
        agent_id: agentId,
        message,
        conversation_id: conversationId || undefined,
        is_public: isPublic,
      };
      
      addLog(`Payload: ${JSON.stringify(payload)}`);
      
      const functionResponse = await fetch(functionUrl, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: isPublic 
            ? `Bearer ${import.meta.env.VITE_SUPABASE_ANON_KEY}` 
            : `Bearer ${(await supabase.auth.getSession()).data.session?.access_token}`,
        },
        body: JSON.stringify(payload),
      });
      
      addLog(`Response status: ${functionResponse.status} ${functionResponse.statusText}`);
      
      // Parse response as text first for debugging
      const responseText = await functionResponse.text();
      addLog(`Raw response: ${responseText}`);
      
      // Try to parse the response as JSON
      try {
        const data = JSON.parse(responseText);
        setResponse(data);
        
        if (!functionResponse.ok || data.error) {
          setError(`Error: ${data.error || functionResponse.statusText}`);
          addLog(`Error detected: ${data.error || functionResponse.statusText}`);
        } else {
          addLog(`Success! Response contains ${data.response ? data.response.length : 0} characters`);
        }
      } catch (parseError) {
        setError(`Failed to parse response as JSON: ${parseError}`);
        addLog(`JSON parse error: ${parseError}`);
      }
    } catch (error: any) {
      setError(error.message || "An unknown error occurred");
      addLog(`Exception: ${error.message}`);
    } finally {
      setIsLoading(false);
    }
  };

  const handleClearLogs = () => {
    setLogs([]);
  };

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Edge Function Debugger</CardTitle>
          <CardDescription>
            Test the chat-with-agent edge function directly
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="agent_id">Agent ID</Label>
            <Input 
              id="agent_id" 
              value={agentId} 
              onChange={(e) => setAgentId(e.target.value)} 
              placeholder="Enter agent ID"
            />
          </div>
          
          <div className="space-y-2">
            <Label htmlFor="message">Message</Label>
            <Textarea 
              id="message" 
              value={message} 
              onChange={(e) => setMessage(e.target.value)} 
              placeholder="Enter message" 
              rows={3}
            />
          </div>
          
          <div className="space-y-2">
            <Label htmlFor="conversation_id">Conversation ID (optional)</Label>
            <Input 
              id="conversation_id" 
              value={conversationId} 
              onChange={(e) => setConversationId(e.target.value)} 
              placeholder="Enter conversation ID (optional)"
            />
          </div>
          
          <div className="flex items-center space-x-2">
            <input
              type="checkbox"
              id="is_public"
              checked={isPublic}
              onChange={(e) => setIsPublic(e.target.checked)}
              className="h-4 w-4 rounded border-gray-300"
            />
            <Label htmlFor="is_public">Public access mode</Label>
          </div>
        </CardContent>
        <CardFooter className="flex justify-between">
          <Button 
            variant="outline" 
            onClick={handleClearLogs}
            disabled={isLoading || logs.length === 0}
          >
            Clear Logs
          </Button>
          <Button 
            onClick={handleTest}
            disabled={isLoading || !agentId || !message}
          >
            {isLoading ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Testing...
              </>
            ) : 'Test Function'}
          </Button>
        </CardFooter>
      </Card>

      {(response || error) && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center">
              {error ? (
                <>
                  <XCircle className="mr-2 h-5 w-5 text-destructive" />
                  Error
                </>
              ) : (
                <>
                  <CheckCircle2 className="mr-2 h-5 w-5 text-green-500" />
                  Success
                </>
              )}
            </CardTitle>
          </CardHeader>
          <CardContent>
            {error ? (
              <div className="p-4 bg-destructive/10 text-destructive rounded-md">
                {error}
              </div>
            ) : (
              <div className="p-4 bg-muted rounded-md">
                <pre className="whitespace-pre-wrap text-sm">
                  {JSON.stringify(response, null, 2)}
                </pre>
              </div>
            )}
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader>
          <CardTitle>Debug Logs</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="h-80 overflow-auto p-4 bg-black text-green-400 font-mono text-xs rounded-md">
            {logs.length === 0 ? (
              <div className="text-gray-500 italic">No logs yet. Run a test to see logs here.</div>
            ) : (
              logs.map((log, index) => (
                <div key={index} className="pb-1">
                  {log}
                </div>
              ))
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default EdgeFunctionDebugger;
