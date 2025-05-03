import React, { useState } from 'react';
import { parseRichContent } from '@/utils/richContentParser';
import { Button } from '@/components/ui/button';
import { RichContentRenderer } from '@/components/agent/chat/RichContentRenderer';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';

export function SchedulingWidgetExample() {
  const [inputText, setInputText] = useState('<scheduling-widget url="https://calendly.com/your-username/30min"></scheduling-widget>');
  const [parsedContent, setParsedContent] = useState<ReturnType<typeof parseRichContent> | null>(null);
  const [activeTab, setActiveTab] = useState('attribute');

  const handleParse = () => {
    const result = parseRichContent(inputText);
    setParsedContent(result);
  };
  
  const handleTabChange = (value: string) => {
    setActiveTab(value);
    if (value === 'attribute') {
      setInputText('<scheduling-widget url="https://calendly.com/your-username/30min"></scheduling-widget>');
    } else {
      setInputText('<scheduling-widget>https://calendly.com/your-username/30min</scheduling-widget>');
    }
    setParsedContent(null);
  };

  return (
    <div className="container mx-auto py-8 space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Scheduling Widget Example</CardTitle>
          <CardDescription>
            Test the scheduling widget implementation with both supported formats
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <Tabs value={activeTab} onValueChange={handleTabChange}>
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="attribute">URL as Attribute</TabsTrigger>
              <TabsTrigger value="direct">Direct URL</TabsTrigger>
            </TabsList>
            <TabsContent value="attribute" className="pt-4">
              <p className="text-sm text-gray-600 mb-2">Format with URL as an attribute (recommended):</p>
              <code className="bg-gray-100 p-2 rounded text-sm block mb-4">
                &lt;scheduling-widget url="https://calendly.com/your-username/30min" height="600"&gt;&lt;/scheduling-widget&gt;
              </code>
            </TabsContent>
            <TabsContent value="direct" className="pt-4">
              <p className="text-sm text-gray-600 mb-2">Format with URL directly in the tag content:</p>
              <code className="bg-gray-100 p-2 rounded text-sm block mb-4">
                &lt;scheduling-widget&gt;https://calendly.com/your-username/30min&lt;/scheduling-widget&gt;
              </code>
            </TabsContent>
          </Tabs>
          
          <div className="space-y-2">
            <label className="text-sm font-medium">Edit or paste your content here:</label>
            <Textarea 
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              rows={4}
              className="font-mono text-sm"
            />
          </div>
          
          <Button onClick={handleParse}>Parse Content</Button>
          
          {parsedContent && (
            <div className="space-y-4 pt-4">
              <div className="border p-4 rounded-md bg-gray-50">
                <h3 className="font-medium mb-2">Cleaned Content:</h3>
                <div className="whitespace-pre-wrap">{parsedContent.cleanContent}</div>
              </div>
              
              {parsedContent.belowContent.length > 0 && (
                <div className="border p-4 rounded-md">
                  <h3 className="font-medium mb-2">Below Content:</h3>
                  {parsedContent.belowContent.map((content, index) => (
                    <div key={index} className="my-2">
                      <RichContentRenderer content={content} />
                    </div>
                  ))}
                </div>
              )}
              
              <div className="border p-4 rounded-md bg-gray-50 overflow-auto">
                <h3 className="font-medium mb-2">Raw Parsed Data:</h3>
                <pre className="text-xs">
                  {JSON.stringify(parsedContent, null, 2)}
                </pre>
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
} 