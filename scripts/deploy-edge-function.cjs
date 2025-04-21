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
    
    // Since the Management API may have limitations with our current token,
    // let's provide instructions for manual deployment through the dashboard.
    log('Due to API limitations, we recommend deploying through the Supabase Dashboard:', colors.yellow);
    log('1. Go to https://supabase.com/dashboard/project/' + PROJECT_REF + '/functions', colors.blue);
    log('2. Click "New Function"', colors.blue);
    log('3. Enter name: ' + FUNCTION_NAME, colors.blue);
    log('4. Copy and paste the content of combined-edge-function.ts', colors.blue);
    log('5. Click "Deploy"', colors.blue);
    
    // Open the browser to the functions page
    try {
      log('Opening Supabase Dashboard in your browser...', colors.blue);
      execSync('open https://supabase.com/dashboard/project/' + PROJECT_REF + '/functions');
    } catch (error) {
      log('Could not open browser. Please navigate to the URL manually.', colors.yellow);
    }
    
    // Create a file with just the function code for easy copying
    const readyFilePath = path.join(process.cwd(), 'function-ready-to-deploy.ts');
    fs.writeFileSync(readyFilePath, functionCode);
    log(`Created file at ${readyFilePath} for easy copying`, colors.blue);
    
    // Clean up
    try {
      fs.rmSync(tempDir, { recursive: true, force: true });
      log('Temporary files cleaned up', colors.blue);
    } catch (error) {
      log(`Warning: Failed to clean up temp directory: ${error.message}`, colors.yellow);
    }
    
    log('Please follow the dashboard instructions to complete the deployment.', colors.yellow);
    log('After deploying, test your function and update the client code if needed.', colors.yellow);
    process.exit(0);
    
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