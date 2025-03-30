
import React from 'react';
import { useDebugKnowledge } from '@/hooks/chat/useDebugKnowledge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';

interface KnowledgeDebugPanelProps {
  organizationId: string | undefined;
}

const KnowledgeDebugPanel = ({ organizationId }: KnowledgeDebugPanelProps) => {
  const { rules, knowledgeItems, loading, error, rulesCount, knowledgeCount } = useDebugKnowledge(organizationId);

  if (loading) {
    return <div className="p-4 text-sm text-muted-foreground">Loading debug information...</div>;
  }

  if (error) {
    return (
      <div className="p-4 text-sm text-destructive">
        <h3 className="font-medium mb-2">Error fetching debug data:</h3>
        <p>{error}</p>
      </div>
    );
  }

  return (
    <Card className="w-full">
      <CardHeader className="pb-2">
        <CardTitle className="text-base font-medium">Knowledge Debug</CardTitle>
      </CardHeader>
      <CardContent className="text-sm">
        <div className="mb-2">
          <div className="flex justify-between">
            <span>Organization ID:</span>
            <span className="font-mono">{organizationId || 'Not provided'}</span>
          </div>
          <div className="flex justify-between">
            <span>Rules Count:</span>
            <span>{rulesCount}</span>
          </div>
          <div className="flex justify-between">
            <span>Knowledge Items Count:</span>
            <span>{knowledgeCount}</span>
          </div>
        </div>
        
        <Separator className="my-3" />
        
        {rulesCount > 0 ? (
          <div className="mb-3">
            <h4 className="font-medium mb-1">Available Rules:</h4>
            <div className="space-y-1">
              {rules.map(rule => (
                <div key={rule.id} className="text-xs bg-muted p-2 rounded">
                  <div className="font-medium">When: {rule.when_condition}</div>
                  <div>Then: {rule.then_action}</div>
                </div>
              ))}
            </div>
          </div>
        ) : (
          <div className="mb-3 text-muted-foreground">No rules available</div>
        )}
        
        <Separator className="my-3" />
        
        {knowledgeCount > 0 ? (
          <div>
            <h4 className="font-medium mb-1">Available Knowledge Items:</h4>
            <div className="space-y-1">
              {knowledgeItems.map(item => (
                <div key={item.id} className="text-xs bg-muted p-2 rounded">
                  <div className="font-medium">{item.title}</div>
                  <div className="text-muted-foreground">{item.type}</div>
                </div>
              ))}
            </div>
          </div>
        ) : (
          <div className="text-muted-foreground">No knowledge items available</div>
        )}
      </CardContent>
    </Card>
  );
};

export default KnowledgeDebugPanel;
