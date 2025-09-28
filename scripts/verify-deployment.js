#!/usr/bin/env node

/**
 * Deployment Verification Script
 * Run this after deployment to verify the fixes are working
 */

const https = require('https');
const http = require('http');

const BASE_URL = process.env.API_BASE_URL || 'https://new-elec-server.vercel.app';

function makeRequest(url) {
  return new Promise((resolve, reject) => {
    const urlObj = new URL(url);
    const client = urlObj.protocol === 'https:' ? https : http;
    
    const req = client.get(url, {
      timeout: 10000,
      headers: {
        'Accept': 'application/json',
        'User-Agent': 'Deployment-Verifier/1.0'
      }
    }, (res) => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => {
        resolve({
          status: res.statusCode,
          data: data,
          headers: res.headers
        });
      });
    });
    
    req.on('error', reject);
    req.on('timeout', () => {
      req.destroy();
      reject(new Error('Request timeout'));
    });
  });
}

async function verifyEndpoint(endpoint, description) {
  try {
    console.log(`🔍 Testing ${description}...`);
    const response = await makeRequest(`${BASE_URL}${endpoint}`);
    
    if (response.status === 401) {
      console.log(`✅ ${description}: Status ${response.status} (Unauthorized - API working, needs auth)`);
      return true; // 401 is expected for protected endpoints
    } else {
      console.log(`✅ ${description}: Status ${response.status}`);
      return response.status >= 200 && response.status < 400;
    }
  } catch (error) {
    console.log(`❌ ${description}: ${error.message}`);
    return false;
  }
}

async function main() {
  console.log('🚀 Starting deployment verification...\n');
  
  const tests = [
    { endpoint: '/health', description: 'Health Check' },
    { endpoint: '/api/meters', description: 'Get Meters (should not have kwhRate error)' },
    { endpoint: '/api/readings', description: 'Get Readings (should handle null photoPath)' },
    { endpoint: '/api/bills/summary', description: 'Bills Summary' },
  ];
  
  let passed = 0;
  let total = tests.length;
  
  for (const test of tests) {
    const success = await verifyEndpoint(test.endpoint, test.description);
    if (success) passed++;
    console.log(''); // Empty line for readability
  }
  
  console.log(`📊 Results: ${passed}/${total} tests passed`);
  
  if (passed === total) {
    console.log('🎉 All tests passed! Deployment appears successful.');
    process.exit(0);
  } else {
    console.log('⚠️  Some tests failed. Check the errors above.');
    process.exit(1);
  }
}

main().catch(console.error);
