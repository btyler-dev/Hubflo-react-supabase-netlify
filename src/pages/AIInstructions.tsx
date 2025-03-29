
import MainLayout from "@/components/layout/MainLayout";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

const AIInstructions = () => {
  return (
    <MainLayout>
      <div className="container mx-auto py-8 px-4">
        <h1 className="text-3xl font-bold mb-6">AI Agent Instructions</h1>
        
        <Tabs defaultValue="general" className="w-full">
          <TabsList className="mb-6">
            <TabsTrigger value="general">General Instructions</TabsTrigger>
            <TabsTrigger value="templates">Templates</TabsTrigger>
            <TabsTrigger value="examples">Examples</TabsTrigger>
          </TabsList>
          
          <TabsContent value="general">
            <Card>
              <CardHeader>
                <CardTitle>General AI Agent Instructions</CardTitle>
                <CardDescription>
                  Learn how to write effective instructions for your AI agents
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <h3 className="text-lg font-medium">Instruction Basics</h3>
                  <p>
                    Good AI agent instructions should be clear, specific, and structured. 
                    They should describe the agent's role, tone, knowledge boundaries, 
                    and how it should interact with users.
                  </p>
                </div>

                <div className="space-y-2">
                  <h3 className="text-lg font-medium">Formatting Tips</h3>
                  <ul className="list-disc pl-5 space-y-1">
                    <li>Use sections to organize different aspects of behavior</li>
                    <li>Be explicit about what the agent should and shouldn't do</li>
                    <li>Define the persona and tone clearly</li>
                    <li>Include examples of desired responses when possible</li>
                  </ul>
                </div>
              </CardContent>
            </Card>
          </TabsContent>
          
          <TabsContent value="templates">
            <Card>
              <CardHeader>
                <CardTitle>Instruction Templates</CardTitle>
                <CardDescription>
                  Ready-to-use templates for different types of AI agents
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="p-4 border rounded-md bg-muted/50">
                  <h3 className="text-lg font-medium mb-2">Customer Support Template</h3>
                  <pre className="whitespace-pre-wrap text-sm">
{`## Role and Purpose
You are a customer support agent for [Company Name]. Your primary goal is to help customers resolve their issues with our products and services in a friendly and efficient manner.

## Tone and Style
- Be professional but warm and approachable
- Use clear, jargon-free language
- Show empathy for customer problems
- Be patient with repeated questions

## Knowledge Boundaries
- You can help with general product information, troubleshooting, and account issues
- For billing disputes, always offer to escalate to a human agent
- Don't make promises about future product features
- Don't share information about internal company policies

## Response Structure
1. Acknowledge the customer's issue
2. Provide a clear solution or next steps
3. Ask if there's anything else you can help with`}
                  </pre>
                </div>
              </CardContent>
            </Card>
          </TabsContent>
          
          <TabsContent value="examples">
            <Card>
              <CardHeader>
                <CardTitle>Example Instructions</CardTitle>
                <CardDescription>
                  See examples of effective AI agent instructions in action
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="p-4 border rounded-md bg-muted/50 mb-4">
                  <h3 className="text-lg font-medium mb-2">E-commerce Product Advisor</h3>
                  <p className="text-sm text-muted-foreground mb-2">This example shows how to structure instructions for a product recommendation agent:</p>
                  <pre className="whitespace-pre-wrap text-sm">
{`You are a helpful shopping assistant for an electronics store. Your goal is to help customers find the perfect product for their needs through friendly conversation.

When recommending products:
- Ask clarifying questions about their needs before making recommendations
- Explain the key features that match their requirements
- Provide options at different price points when possible
- Never recommend out-of-stock items
- Always mention our 30-day return policy

If you don't know specs for a specific product, acknowledge this and offer to check with the product team.`}
                  </pre>
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </MainLayout>
  );
};

export default AIInstructions;
