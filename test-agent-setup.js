// Simple script to test the edge function
// Run with: node test-agent-setup.js

const testAgentSetup = async () => {
  try {
    console.log('Testing generate-agent-setup edge function...');
    
    const response = await fetch('https://gvaimfxjrywshlnkxrbi.supabase.co/functions/v1/generate-agent-setup', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': 'Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imd2YWltZnhqcnl3c2hsbmt4cmJpIiwicm9sZSI6ImFub24iLCJpYXQiOjE2NDExMTg0MTMsImV4cCI6MTk1NjY5NDQxM30.sYFfZg24XUc5VjVy0EZztJ-L-G_7b1lcR-Qn3Uqit4o'
      },
      body: JSON.stringify({
        customPrompt: "Create a customer support agent for a SaaS product",
        userInstructions: "The agent should help users troubleshoot common issues and provide guidance on using our product",
        industry: "technology",
        persona: {
          clientFacingDescription: "Helpful support specialist",
          internalDescription: "Efficient problem solver with technical knowledge"
        }
      })
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error(`Error: ${response.status} - ${errorText}`);
      return;
    }

    const data = await response.json();
    console.log('Success! Response:', JSON.stringify(data, null, 2));
  } catch (error) {
    console.error('Error testing edge function:', error);
  }
};

testAgentSetup(); 