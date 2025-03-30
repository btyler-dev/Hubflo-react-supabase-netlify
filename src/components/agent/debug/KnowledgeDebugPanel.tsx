
import React, { useState, useEffect } from 'react';
import { useDebugKnowledge } from '@/hooks/chat/useDebugKnowledge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';
import { Button } from '@/components/ui/button';
import { Loader2, AlertCircle, CheckCircle2, XCircle, Info } from 'lucide-react';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { useAuth } from '@/contexts/AuthContext';

interface KnowledgeDebugPanelProps {
  organizationId: string | undefined;
}

const KnowledgeDebugPanel = ({ organizationId }: KnowledgeDebugPanelProps) => {
  const { user, organization } = useAuth();
  const { 
    rules, 
    knowledgeItems, 
    loading, 
    error, 
    rulesCount, 
    knowledgeCount, 
    permissionChecks,
    refetch 
  } = useDebugKnowledge(organizationId);
  
  const [isRefetching, setIsRefetching] = useState(false);
  const [rawQueries, setRawQueries] = useState<{rules: string, knowledge: string}>({
    rules: '',
    knowledge: ''
  });

  const handleRefresh = async () => {
    setIsRefetching(true);
    await refetch();
    setTimeout(() => setIsRefetching(false), 500); // Add a small delay for better UX
  };

  useEffect(() => {
    if (organizationId) {
      // Generate the raw SQL queries for debugging
      setRawQueries({
        rules: `SELECT * FROM rules WHERE organization_id = '${organizationId}'`,
        knowledge: `SELECT * FROM knowledge_items WHERE organization_id = '${organizationId}'`
      });
    }
  }, [organizationId]);

  if (loading) {
    return (
      <div className="p-4 text-sm text-muted-foreground flex items-center gap-2">
        <Loader2 className="h-4 w-4 animate-spin" />
        <span>Loading debug information...</span>
      </div>
    );
  }

  return (
    <Card className="w-full">
      <CardHeader className="pb-2 flex flex-row items-center justify-between">
        <CardTitle className="text-base font-medium">Knowledge Debug</CardTitle>
        <Button 
          variant="outline" 
          size="sm" 
          onClick={handleRefresh}
          disabled={isRefetching}
          className="h-8 px-2"
        >
          {isRefetching ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Refresh'}
        </Button>
      </CardHeader>
      <CardContent className="text-sm">
        <div className="mb-2">
          <div className="flex justify-between">
            <span>Authenticated User:</span>
            <span className="font-mono text-xs">{user?.email || 'Not authenticated'}</span>
          </div>
          <div className="flex justify-between">
            <span>User ID:</span>
            <span className="font-mono text-xs">{user?.id || 'N/A'}</span>
          </div>
          <div className="flex justify-between">
            <span>Organization ID:</span>
            <span className="font-mono text-xs">{organizationId || 'Not provided'}</span>
          </div>
          <div className="flex justify-between">
            <span>Organization Name:</span>
            <span className="font-mono text-xs">{organization?.name || 'N/A'}</span>
          </div>
          <div className="flex justify-between">
            <span>Rules Count:</span>
            <span>{rulesCount}</span>
          </div>
          <div className="flex justify-between">
            <span>Knowledge Items Count:</span>
            <span>{knowledgeCount}</span>
          </div>
          
          {/* Access Mode Indicator */}
          <div className="mt-3 mb-1 flex items-center gap-2">
            <span className="font-medium">Access Mode:</span>
            <span className={`flex items-center ${permissionChecks.isPublicAccess ? 'text-yellow-500' : 'text-green-500'}`}>
              {permissionChecks.isPublicAccess ? (
                <><Info className="h-4 w-4 mr-1" /> Public Access</>
              ) : (
                <><CheckCircle2 className="h-4 w-4 mr-1" /> Authenticated Access</>
              )}
            </span>
          </div>
          
          {/* RLS Permissions Status */}
          <div className="mt-1 mb-1 font-medium">RLS Permissions:</div>
          
          {!permissionChecks.isPublicAccess && (
            <div className="flex justify-between items-center">
              <span>User Belongs To Organization:</span>
              <span className="flex items-center">
                {permissionChecks.userBelongsToOrg === null ? (
                  <span className="text-yellow-500">Unknown</span>
                ) : permissionChecks.userBelongsToOrg ? (
                  <><CheckCircle2 className="h-4 w-4 text-green-500 mr-1" /> Yes</>
                ) : (
                  <><XCircle className="h-4 w-4 text-red-500 mr-1" /> No</>
                )}
              </span>
            </div>
          )}
          
          <div className="flex justify-between">
            <span>Rules Table Access:</span>
            <span className="flex items-center">
              {permissionChecks.rulesTableVisible ? (
                <><CheckCircle2 className="h-4 w-4 text-green-500 mr-1" /> Yes</>
              ) : (
                <><XCircle className="h-4 w-4 text-red-500 mr-1" /> No</>
              )}
            </span>
          </div>
          <div className="flex justify-between">
            <span>Knowledge Table Access:</span>
            <span className="flex items-center">
              {permissionChecks.knowledgeTableVisible ? (
                <><CheckCircle2 className="h-4 w-4 text-green-500 mr-1" /> Yes</>
              ) : (
                <><XCircle className="h-4 w-4 text-red-500 mr-1" /> No</>
              )}
            </span>
          </div>
        </div>
        
        {error && (
          <Alert variant="destructive" className="my-3">
            <AlertCircle className="h-4 w-4" />
            <AlertDescription className="text-xs">{error}</AlertDescription>
          </Alert>
        )}
        
        {permissionChecks.isPublicAccess && !permissionChecks.rulesTableVisible && !permissionChecks.knowledgeTableVisible && (
          <Alert className="my-3 border-yellow-500">
            <Info className="h-4 w-4 text-yellow-500" />
            <AlertDescription className="text-xs">
              Public access requires RPC functions for rules and knowledge. Need to create <code>get_public_rules</code> and <code>get_public_knowledge</code> functions.
            </AlertDescription>
          </Alert>
        )}
        
        <Separator className="my-3" />
        
        <div className="mb-3">
          <h4 className="font-medium mb-1">Rules Status:</h4>
          {rulesCount > 0 ? (
            <div className="space-y-1">
              {rules.map(rule => (
                <div key={rule.id} className="text-xs bg-muted p-2 rounded">
                  <div className="font-medium">When: {rule.when_condition}</div>
                  <div>Then: {rule.then_action}</div>
                </div>
              ))}
            </div>
          ) : (
            <div className="mb-1 text-muted-foreground">No rules available</div>
          )}
          <div className="mt-1 text-xs font-mono bg-muted/50 p-1 rounded overflow-auto">
            Query: {rawQueries.rules}
          </div>
        </div>
        
        <Separator className="my-3" />
        
        <div>
          <h4 className="font-medium mb-1">Knowledge Items Status:</h4>
          {knowledgeCount > 0 ? (
            <div className="space-y-1">
              {knowledgeItems.map(item => (
                <div key={item.id} className="text-xs bg-muted p-2 rounded">
                  <div className="font-medium">{item.title}</div>
                  <div className="text-muted-foreground">{item.type}</div>
                </div>
              ))}
            </div>
          ) : (
            <div className="mb-1 text-muted-foreground">No knowledge items available</div>
          )}
          <div className="mt-1 text-xs font-mono bg-muted/50 p-1 rounded overflow-auto">
            Query: {rawQueries.knowledge}
          </div>
        </div>
      </CardContent>
    </Card>
  );
};

export default KnowledgeDebugPanel;
