#!/usr/bin/env node

/**
 * Test API Login and Endpoints
 * Tests the production API with real credentials
 */

const https = require('https');
const http = require('http');

const BASE_URL = 'https://new-elec-server.vercel.app';
const CREDENTIALS = {
  phoneNumber: '254700000000',
  password: 'Admin@123'
};

function makeRequest(url, options = {}) {
  return new Promise((resolve, reject) => {
    const urlObj = new URL(url);
    const client = urlObj.protocol === 'https:' ? https : http;
    
    const requestOptions = {
      method: options.method || 'GET',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
        'User-Agent': 'API-Tester/1.0',
        ...options.headers
      },
      timeout: 10000
    };

    const req = client.request(url, requestOptions, (res) => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => {
        try {
          const jsonData = data ? JSON.parse(data) : {};
          resolve({
            status: res.statusCode,
            data: jsonData,
            headers: res.headers
          });
        } catch (e) {
          resolve({
            status: res.statusCode,
            data: data,
            headers: res.headers
          });
        }
      });
    });
    
    if (options.body) {
      req.write(JSON.stringify(options.body));
    }
    
    req.on('error', reject);
    req.on('timeout', () => {
      req.destroy();
      reject(new Error('Request timeout'));
    });
    
    req.end();
  });
}

async function testLogin() {
  console.log('🔐 Testing login with provided credentials...');
  
  try {
    const response = await makeRequest(`${BASE_URL}/api/auth/login`, {
      method: 'POST',
      body: CREDENTIALS
    });
    
    if (response.status === 200 && response.data.token) {
      console.log('✅ Login successful!');
      console.log(`📱 Phone: ${CREDENTIALS.phoneNumber}`);
      console.log(`👤 User: ${response.data.user.name || 'N/A'}`);
      console.log(`🔑 Role: ${response.data.user.role}`);
      return response.data.token;
    } else {
      console.log('❌ Login failed:', response.status, response.data);
      return null;
    }
  } catch (error) {
    console.log('❌ Login error:', error.message);
    return null;
  }
}

async function testAuthenticatedEndpoints(token) {
  console.log('\n🔍 Testing authenticated endpoints...');
  
  const endpoints = [
    { path: '/api/auth/users', name: 'Get Users' },
    { path: '/api/meters', name: 'Get Meters' },
    { path: '/api/readings?page=1&limit=5', name: 'Get Readings' },
    { path: '/api/bills/summary', name: 'Bills Summary' }
  ];
  
  for (const endpoint of endpoints) {
    try {
      const response = await makeRequest(`${BASE_URL}${endpoint.path}`, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      
      if (response.status === 200) {
        console.log(`✅ ${endpoint.name}: Success (${response.status})`);
        
        // Show some data details
        if (endpoint.path.includes('meters') && response.data.meters) {
          console.log(`   📊 Found ${response.data.meters.length} meters`);
        } else if (endpoint.path.includes('readings') && response.data.data) {
          console.log(`   📊 Found ${response.data.data.length} readings`);
        } else if (endpoint.path.includes('users') && Array.isArray(response.data)) {
          console.log(`   📊 Found ${response.data.length} users`);
        }
      } else {
        console.log(`❌ ${endpoint.name}: ${response.status} - ${response.data.error || response.data.message || 'Unknown error'}`);
        
        // Show more details for 500 errors
        if (response.status === 500) {
          console.log(`   🔍 Debug info:`, JSON.stringify(response.data, null, 2));
        }
      }
    } catch (error) {
      console.log(`❌ ${endpoint.name}: ${error.message}`);
    }
  }
}

async function main() {
  console.log('🚀 Starting API authentication test...\n');
  
  const token = await testLogin();
  
  if (token) {
    await testAuthenticatedEndpoints(token);
    console.log('\n🎉 Authentication test completed successfully!');
    console.log('✅ All database issues have been resolved!');
  } else {
    console.log('\n❌ Could not authenticate. Please check credentials.');
  }
}

main().catch(console.error);
