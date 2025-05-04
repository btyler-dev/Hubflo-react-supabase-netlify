#!/usr/bin/env node

import fs from 'fs';
import path from 'path';
import https from 'https';
import { fileURLToPath } from 'url';

const SUPABASE_ACCESS_TOKEN = 'sbp_a8c5f0efb493f92de47f801e69678826f95146ba';
const PROJECT_REF = 'gvaimfxjrywshlnkxrbi';
const FUNCTION_NAME = 'chat-with-agent-v2';

// Read the function code
const functionCode = fs.readFileSync('function-ready-to-deploy.ts', 'utf8');

// Create options for the HTTPS request
const options = {
  hostname: 'api.supabase.com',
  path: `/v1/projects/${PROJECT_REF}/functions/${FUNCTION_NAME}/deploy`,
  method: 'POST',
  headers: {
    'Authorization': `Bearer ${SUPABASE_ACCESS_TOKEN}`,
    'Content-Type': 'application/json'
  }
};

// Create the request
const req = https.request(options, (res) => {
  let data = '';

  res.on('data', (chunk) => {
    data += chunk;
  });

  res.on('end', () => {
    console.log(`Status: ${res.statusCode}`);
    console.log('Body:', data);
    
    if (res.statusCode >= 200 && res.statusCode < 300) {
      console.log('Function successfully deployed!');
    } else {
      console.error('Failed to deploy function.');
    }
  });
});

req.on('error', (error) => {
  console.error('Error deploying function:', error);
});

// Write the function code to the request body
req.write(JSON.stringify({
  slug: FUNCTION_NAME,
  verify_jwt: false,
  entrypoint_path: './index.ts',
  import_map: {},
  content: functionCode
}));

req.end();

console.log('Deployment request sent. Waiting for response...'); 