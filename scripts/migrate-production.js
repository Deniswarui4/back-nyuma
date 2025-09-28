#!/usr/bin/env node

/**
 * Production Database Migration Script
 * Run this manually to apply migrations to production database
 * This avoids timeout issues during Vercel deployment
 */

const { execSync } = require('child_process');

async function runMigrations() {
  console.log('🔄 Starting production database migrations...');
  
  try {
    // Set longer timeout for migrations
    process.env.DATABASE_TIMEOUT = '60000'; // 60 seconds
    
    console.log('📊 Checking migration status...');
    execSync('npx prisma migrate status', { 
      stdio: 'inherit',
      timeout: 60000 
    });
    
    console.log('🚀 Deploying migrations...');
    execSync('npx prisma migrate deploy', { 
      stdio: 'inherit',
      timeout: 120000 // 2 minutes
    });
    
    console.log('✅ Migrations completed successfully!');
    
  } catch (error) {
    console.error('❌ Migration failed:', error.message);
    
    if (error.message.includes('timeout') || error.message.includes('P1002')) {
      console.log('\n💡 Timeout detected. Possible solutions:');
      console.log('1. Check if your database is sleeping (Neon free tier)');
      console.log('2. Try running the migration again');
      console.log('3. Check database connection limits');
      console.log('4. Consider upgrading database plan if on free tier');
    }
    
    process.exit(1);
  }
}

if (require.main === module) {
  runMigrations();
}

module.exports = { runMigrations };
