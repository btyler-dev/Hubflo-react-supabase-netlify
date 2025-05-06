import { parseRichContent } from './richContentParser';

/**
 * This file contains manual tests for the rich content parser.
 * To run these tests, you would need to set up a test runner like Jest or Vitest.
 * 
 * Example usage once a test framework is set up:
 * 
 * ```typescript
 * import { parseRichContent } from './richContentParser';
 * 
 * describe('Rich Content Parser', () => {
 *   describe('parseRichContent', () => {
 *     test('should parse scheduling widget with simplified format', () => {
 *       const content = 'Here is a scheduling link <scheduling-widget url="https://calendly.com/test-user/30min"></scheduling-widget>';
 *       
 *       const result = parseRichContent(content);
 *       
 *       // The widget should be extracted to belowContent
 *       expect(result.belowContent.length).toBe(1);
 *       expect(result.belowContent[0].type).toBe('SCHEDULING');
 *       expect(result.belowContent[0].attributes?.url).toBe('https://calendly.com/test-user/30min');
 *       
 *       // The tag should be removed from clean content
 *       expect(result.cleanContent).toBe('Here is a scheduling link');
 *     });
 *   });
 * });
 * ```
 */

// Manual test function to check if our implementation works
export function testSchedulingWidgetParsing() {
  console.log('Running manual test for scheduling widget parsing...');
  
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
    }
  ];
  
  testCases.forEach(testCase => {
    console.log(`\nTesting: ${testCase.name}`);
    const result = parseRichContent(testCase.input);
    
    if (testCase.expectedUrl === null) {
      console.log(`✓ Expected no scheduling widget to be extracted`);
      if (result.belowContent.length === 0) {
        console.log('✓ Test passed: No scheduling widget was extracted');
      } else {
        console.log('✗ Test failed: A scheduling widget was extracted unexpectedly');
      }
    } else {
      console.log(`✓ Expected scheduling widget with URL: ${testCase.expectedUrl}`);
      
      if (result.belowContent.length > 0) {
        const widget = result.belowContent[0];
        if (widget.type === 'SCHEDULING' && widget.attributes?.url === testCase.expectedUrl) {
          console.log('✓ Test passed: URL correctly extracted');
        } else {
          console.log(`✗ Test failed: URL mismatch or wrong type`);
        }
        
        if (testCase.expectedHeight) {
          if (widget.attributes?.height === testCase.expectedHeight) {
            console.log('✓ Test passed: Height correctly extracted');
          } else {
            console.log(`✗ Test failed: Height mismatch. Expected ${testCase.expectedHeight}, got ${widget.attributes?.height}`);
          }
        }
      } else {
        console.log('✗ Test failed: No scheduling widget was extracted');
      }
    }
  });
  
  console.log('\nManual tests completed.');
}

// Uncomment to run tests in development
// testSchedulingWidgetParsing(); 