#!/usr/bin/env node

/**
 * Deploy Edge Function Script
 * 
 * This script deploys a Supabase Edge Function without requiring Docker
 * by directly using the Supabase Management API.
 */

const fs = require('fs');
const path = require('path');
const https = require('https');
const { execSync } = require('child_process');

// Configuration
const SUPABASE_ACCESS_TOKEN = 'sbp_a8c5f0efb493f92de47f801e69678826f95146ba';
const PROJECT_REF = 'gvaimfxjrywshlnkxrbi';
const FUNCTION_NAME = 'chat-with-agent-v2';

// ANSI color codes for prettier output
const colors = {
  reset: '\x1b[0m',
  green: '\x1b[32m',
  yellow: '\x1b[33m',
  red: '\x1b[31m',
  blue: '\x1b[34m'
};

// Log with colors
function log(message, color = colors.reset) {
  console.log(`${color}${message}${colors.reset}`);
}

// Helper for HTTP requests
function makeRequest(options, data = null) {
  return new Promise((resolve, reject) => {
    const req = https.request(options, (res) => {
      let responseData = '';
      res.on('data', (chunk) => {
        responseData += chunk;
      });
      res.on('end', () => {
        if (res.statusCode >= 200 && res.statusCode < 300) {
          try {
            const parsedData = responseData ? JSON.parse(responseData) : {};
            resolve({ statusCode: res.statusCode, data: parsedData });
          } catch (e) {
            resolve({ statusCode: res.statusCode, data: responseData });
          }
        } else {
          reject({
            statusCode: res.statusCode,
            message: `Request failed with status code ${res.statusCode}`,
            data: responseData
          });
        }
      });
    });

    req.on('error', (error) => {
      reject(error);
    });

    if (data) {
      req.write(data);
    }

    req.end();
  });
}

// Main function
async function deployFunction() {
  try {
    log('Starting edge function deployment...', colors.yellow);
    
    // 1. Read the combined file
    log('Reading function code...', colors.blue);
    const functionCode = fs.readFileSync(path.join(process.cwd(), 'combined-edge-function.ts'), 'utf8');
    
    // 2. Create temporary deployment directory
    const tempDir = fs.mkdtempSync(path.join(require('os').tmpdir(), 'supabase-deploy-'));
    log(`Created temp directory: ${tempDir}`, colors.blue);
    
    // 3. Create index.ts file
    fs.writeFileSync(path.join(tempDir, 'index.ts'), functionCode);
    
    // 4. Create a simple package with the function code
    const zipFilePath = path.join(tempDir, 'function.zip');
    log('Creating function package...', colors.blue);
    
    try {
      execSync(`cd ${tempDir} && zip -r function.zip index.ts`);
    } catch (error) {
      throw new Error(`Failed to create zip file: ${error.message}`);
    }
    
    // 5. Read the zip file as binary
    const zipData = fs.readFileSync(zipFilePath);
    
    // 6. Upload to Supabase
    log('Uploading function to Supabase...', colors.yellow);
    
    // Request options for checking if function exists
    const checkOptions = {
      hostname: 'api.supabase.com',
      path: `/v1/projects/${PROJECT_REF}/functions/${FUNCTION_NAME}`,
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${SUPABASE_ACCESS_TOKEN}`,
        'Content-Type': 'application/json'
      }
    };
    
    try {
      // Check if function exists
      await makeRequest(checkOptions);
      
      // If we get here, function exists, so update it
      log('Function exists, updating...', colors.blue);
      
      const updateOptions = {
        hostname: 'api.supabase.com',
        path: `/v1/projects/${PROJECT_REF}/functions/${FUNCTION_NAME}`,
        method: 'PATCH',
        headers: {
          'Authorization': `Bearer ${SUPABASE_ACCESS_TOKEN}`,
          'Content-Type': 'application/octet-stream'
        }
      };
      
      await makeRequest(updateOptions, zipData);
      log('Function updated successfully!', colors.green);
      
    } catch (error) {
      // Function doesn't exist, create it
      if (error.statusCode === 404) {
        log('Function does not exist, creating new function...', colors.blue);
        
        const createOptions = {
          hostname: 'api.supabase.com',
          path: `/v1/projects/${PROJECT_REF}/functions`,
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${SUPABASE_ACCESS_TOKEN}`,
            'Content-Type': 'application/json'
          }
        };
        
        // First create function metadata
        const createData = JSON.stringify({
          name: FUNCTION_NAME,
          verify_jwt: false
        });
        
        await makeRequest(createOptions, createData);
        log('Function created, uploading code...', colors.blue);
        
        // Then upload the code
        const uploadOptions = {
          hostname: 'api.supabase.com',
          path: `/v1/projects/${PROJECT_REF}/functions/${FUNCTION_NAME}`,
          method: 'PATCH',
          headers: {
            'Authorization': `Bearer ${SUPABASE_ACCESS_TOKEN}`,
            'Content-Type': 'application/octet-stream'
          }
        };
        
        await makeRequest(uploadOptions, zipData);
        log('Function code uploaded successfully!', colors.green);
      } else {
        throw error;
      }
    }
    
    // 7. Clean up
    try {
      fs.rmSync(tempDir, { recursive: true, force: true });
      log('Temporary files cleaned up', colors.blue);
    } catch (error) {
      log(`Warning: Failed to clean up temp directory: ${error.message}`, colors.yellow);
    }
    
    // 8. Verify the function is deployed
    log('Verifying function deployment...', colors.yellow);
    
    const verifyOptions = {
      hostname: `${PROJECT_REF}.supabase.co`,
      path: `/functions/v1/${FUNCTION_NAME}`,
      method: 'OPTIONS',
      headers: {
        'Content-Type': 'application/json'
      }
    };
    
    try {
      await makeRequest(verifyOptions);
      log(`✅ Function deployed and accessible at:`, colors.green);
      log(`https://${PROJECT_REF}.supabase.co/functions/v1/${FUNCTION_NAME}`, colors.green);
      
      // 9. Update client code
      log('Updating client code...', colors.yellow);
      try {
        const clientCode = fs.readFileSync(path.join(process.cwd(), 'src/hooks/chat/useMessageHandling.ts'), 'utf8');
        const updatedCode = clientCode.replace(
          /const EDGE_FUNCTION_NAME = .*/,
          `const EDGE_FUNCTION_NAME = '${FUNCTION_NAME}';`
        );
        fs.writeFileSync(path.join(process.cwd(), 'src/hooks/chat/useMessageHandling.ts'), updatedCode);
        log('Client code updated to use the new function', colors.green);
      } catch (error) {
        log(`Warning: Could not update client code: ${error.message}`, colors.yellow);
        log(`Please manually set EDGE_FUNCTION_NAME to '${FUNCTION_NAME}' in src/hooks/chat/useMessageHandling.ts`, colors.yellow);
      }
      
      log('\nDeployment completed successfully! Your app is ready to use the new edge function.', colors.green);
      log('Test your application at http://localhost:8081', colors.green);
      
    } catch (error) {
      log(`Warning: Could not verify function: ${error.message}`, colors.yellow);
      log('The function may still be deploying, check the Supabase dashboard.', colors.yellow);
    }
    
  } catch (error) {
    log(`Error: ${error.message}`, colors.red);
    if (error.data) {
      log(`Response data: ${error.data}`, colors.red);
    }
    if (error.stack) {
      log(`Stack trace: ${error.stack}`, colors.red);
    }
    process.exit(1);
  }
}

// Execute the script
deployFunction(); 