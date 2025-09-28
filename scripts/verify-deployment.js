#!/usr/bin/env node

/**
 * Deployment Verification Script
 * Run this after deployment to verify the fixes are working
 */

const axios = require('axios');

const BASE_URL = process.env.API_BASE_URL || 'https://new-elec-server.vercel.app';

async function verifyEndpoint(endpoint, description) {
  try {
    console.log(`🔍 Testing ${description}...`);
    const response = await axios.get(`${BASE_URL}${endpoint}`, {
      timeout: 10000,
      headers: {
        'Accept': 'application/json'
      }
    });
    
    console.log(`✅ ${description}: Status ${response.status}`);
    return true;
  } catch (error) {
    console.log(`❌ ${description}: ${error.response?.status || 'Network Error'} - ${error.response?.data?.error || error.message}`);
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
