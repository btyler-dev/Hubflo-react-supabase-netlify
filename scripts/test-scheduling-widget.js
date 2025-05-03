// Test script for scheduling widget parsing
import { parseRichContent } from '../src/utils/richContentParser.js';

function testSchedulingWidgetParsing() {
  console.log('Testing Simplified Scheduling Widget Parsing');
  console.log('===========================================');
  
  const testCases = [
    {
      name: 'Basic scheduling widget (attribute format)',
      input: 'Here is a scheduling link <scheduling-widget url="https://calendly.com/test-user/30min"></scheduling-widget>',
      expectedUrl: 'https://calendly.com/test-user/30min',
      expectedHeight: undefined
    },
    {
      name: 'Direct URL format',
      input: 'Here is a scheduling link <scheduling-widget>https://calendly.com/test-user/30min</scheduling-widget>',
      expectedUrl: 'https://calendly.com/test-user/30min',
      expectedHeight: undefined
    },
    {
      name: 'Scheduling widget with height',
      input: 'Schedule a call <scheduling-widget url="https://calendly.com/test-user/30min" height="600"></scheduling-widget>',
      expectedUrl: 'https://calendly.com/test-user/30min',
      expectedHeight: '600'
    },
    {
      name: 'Invalid domain',
      input: 'Here is a scheduling link <scheduling-widget url="https://malicious-site.com/meeting"></scheduling-widget>',
      expectedUrl: null,
      expectedHeight: null
    },
    {
      name: 'Invalid domain (direct format)',
      input: 'Here is a scheduling link <scheduling-widget>https://malicious-site.com/meeting</scheduling-widget>',
      expectedUrl: null,
      expectedHeight: null
    },
    {
      name: 'Multiple attributes',
      input: 'Schedule now <scheduling-widget url="https://calendly.com/test-user/30min" height="650" provider="calendly"></scheduling-widget>',
      expectedUrl: 'https://calendly.com/test-user/30min',
      expectedHeight: '650'
    }
  ];
  
  let passCount = 0;
  let failCount = 0;
  
  testCases.forEach(testCase => {
    console.log(`\nTest: ${testCase.name}`);
    console.log(`Input: ${testCase.input}`);
    
    const result = parseRichContent(testCase.input);
    console.log('Result:', JSON.stringify(result, null, 2));
    
    let testPassed = true;
    
    if (testCase.expectedUrl === null) {
      if (result.belowContent.length === 0) {
        console.log('✅ PASS: No scheduling widget was extracted as expected');
      } else {
        console.log('❌ FAIL: A scheduling widget was extracted unexpectedly');
        testPassed = false;
      }
    } else {
      if (result.belowContent.length > 0) {
        const widget = result.belowContent[0];
        
        if (widget.type === 'SCHEDULING' && widget.attributes?.url === testCase.expectedUrl) {
          console.log(`✅ PASS: URL correctly extracted: ${widget.attributes?.url}`);
        } else {
          console.log(`❌ FAIL: URL mismatch or wrong type. Expected: ${testCase.expectedUrl}, Got: ${widget.attributes?.url}`);
          testPassed = false;
        }
        
        if (testCase.expectedHeight) {
          if (widget.attributes?.height === testCase.expectedHeight) {
            console.log(`✅ PASS: Height correctly extracted: ${widget.attributes?.height}`);
          } else {
            console.log(`❌ FAIL: Height mismatch. Expected: ${testCase.expectedHeight}, Got: ${widget.attributes?.height}`);
            testPassed = false;
          }
        }
      } else {
        console.log('❌ FAIL: No scheduling widget was extracted');
        testPassed = false;
      }
    }
    
    if (testPassed) {
      passCount++;
    } else {
      failCount++;
    }
  });
  
  console.log('\n===========================================');
  console.log(`Test Summary: ${passCount} passed, ${failCount} failed`);
}

// Run the tests
testSchedulingWidgetParsing(); 