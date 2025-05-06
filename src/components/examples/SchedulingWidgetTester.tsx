import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Button } from '@/components/ui/button';
import { SchedulingWidget } from '@/components/agent/chat/content/SchedulingWidget';
import { parseRichContent } from '@/utils/richContentParser';

// Test cases for different formats
const TEST_FORMATS = [
  {
    id: 'attribute',
    name: 'URL as Attribute',
    content: '<scheduling-widget url="https://calendly.com/test-user/30min"></scheduling-widget>',
    expected: 'https://calendly.com/test-user/30min'
  },
  {
    id: 'content',
    name: 'URL in Content',
    content: '<scheduling-widget>https://calendly.com/test-user/30min</scheduling-widget>',
    expected: 'https://calendly.com/test-user/30min'
  },
  {
    id: 'direct',
    name: 'Direct URL',
    content: '<scheduling-widget>https://calendly.com/hubflo-app/quick-chat-with-hubflo?hide_event_type_details=1&hide_gdpr_banner=1&email=(include-your-email)</scheduling-widget>',
    expected: 'https://calendly.com/hubflo-app/quick-chat-with-hubflo?hide_event_type_details=1&hide_gdpr_banner=1&email=(include-your-email)'
  },
  {
    id: 'actual',
    name: 'Reported Format',
    content: '<scheduling-widget>https://calendly.com/hubflo-app/quick-chat-with-hubflo?hide_event_type_details=1&hide_gdpr_banner=1&email=(include-your-email)</scheduling-widget>',
    expected: 'https://calendly.com/hubflo-app/quick-chat-with-hubflo?hide_event_type_details=1&hide_gdpr_banner=1&email=(include-your-email)'
  }
];

export const SchedulingWidgetTester = () => {
  const [activeTab, setActiveTab] = useState('attribute');
  const [parsedContent, setParsedContent] = useState<any>(null);
  const [directTest, setDirectTest] = useState<string | null>(null);

  const handleTest = (content: string) => {
    const result = parseRichContent(content);
    setParsedContent(result);
    console.log('Test result:', result);
    
    if (result.belowContent?.length > 0) {
      const widget = result.belowContent.find(item => item.type === 'SCHEDULING');
      if (widget?.attributes?.url) {
        setDirectTest(widget.attributes.url);
      }
    } else {
      setDirectTest(null);
    }
  };

  return (
    <div className="container mx-auto p-6 max-w-4xl">
      <h1 className="text-2xl font-bold mb-6">Scheduling Widget Tester</h1>
      
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle>Test Parsing</CardTitle>
          </CardHeader>
          <CardContent>
            <Tabs value={activeTab} onValueChange={setActiveTab}>
              <TabsList className="grid grid-cols-4">
                {TEST_FORMATS.map(format => (
                  <TabsTrigger key={format.id} value={format.id}>{format.name}</TabsTrigger>
                ))}
              </TabsList>
              
              {TEST_FORMATS.map(format => (
                <TabsContent key={format.id} value={format.id} className="mt-4">
                  <div className="p-3 bg-gray-100 rounded mb-3 font-mono text-sm overflow-auto">
                    {format.content}
                  </div>
                  <Button onClick={() => handleTest(format.content)}>Test This Format</Button>
                </TabsContent>
              ))}
            </Tabs>
            
            {parsedContent && (
              <div className="mt-6">
                <h3 className="font-medium mb-2">Parse Results:</h3>
                <div className="p-3 bg-gray-100 rounded overflow-auto max-h-40">
                  <pre className="text-xs">{JSON.stringify(parsedContent, null, 2)}</pre>
                </div>
              </div>
            )}
          </CardContent>
        </Card>
        
        <Card>
          <CardHeader>
            <CardTitle>Direct Widget Test</CardTitle>
          </CardHeader>
          <CardContent>
            {directTest ? (
              <SchedulingWidget 
                url={directTest} 
                height={400}
              />
            ) : (
              <div className="flex items-center justify-center h-40 border rounded bg-gray-50">
                <p className="text-gray-500">Test a format to see the widget here</p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}; 