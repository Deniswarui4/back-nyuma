# Production Database Fix Guide

## Issues Identified

1. **`meters.kwhRate` column error**: Code is trying to access a non-existent column
2. **`photoPath` nullable error**: Database schema mismatch between local and production

## Root Causes

1. **Outdated deployed code**: Production might be running an older version that references `kwhRate` on meters
2. **Missing migrations**: The migration that made `photoPath` nullable wasn't applied to production
3. **Prisma client cache**: Outdated generated client

## Fixes Applied

### 1. Code Changes
- ✅ Updated `getReadings()` to use explicit `select` instead of `include` to avoid schema conflicts
- ✅ Added explicit `photoPath: null` for historical readings
- ✅ Enhanced null handling for `photoPath` field

### 2. Database Migration Script
- ✅ Created `scripts/fix-production-db.sql` to fix database schema issues

## Deployment Steps

### Step 1: Fix Database Connection Timeout Issue
The deployment was failing due to Prisma migration timeouts. We've separated the migration from the build process.

### Step 2: Deploy Code First (Without Migrations)
```bash
# The build script now only generates Prisma client and compiles TypeScript
# Migrations are handled separately to avoid timeouts

git add .
git commit -m "Fix deployment timeout issues"
git push
```

### Step 3: Run Database Migrations Separately
After the code is deployed, run migrations manually:
```bash
# Option 1: Run the migration script locally
node scripts/migrate-production.js

# Option 2: Run Prisma migrate directly with longer timeout
DATABASE_TIMEOUT=60000 npx prisma migrate deploy

# Option 3: Run the SQL fix script directly on your database
# Use the contents of scripts/fix-production-db.sql
```

### Step 3: Verify Deployment
After deployment, check these endpoints:
- `GET /api/meters` - Should return meters without kwhRate error
- `GET /api/readings` - Should handle null photoPath values
- `GET /health` - Should return 200 OK

## Prevention

1. **Always run migrations in production** before deploying code changes
2. **Use explicit field selection** instead of `include` when dealing with potentially missing fields
3. **Test with production-like data** that includes null values
4. **Version your database schema** and ensure migrations are applied in order

## Rollback Plan

If issues persist:
1. Revert to previous working deployment
2. Check database migration status: `npx prisma migrate status`
3. Apply missing migrations: `npx prisma migrate deploy`
4. Redeploy with fresh build

## Monitoring

Watch these logs after deployment:
- Vercel function logs for any Prisma errors
- Database connection errors
- 500 errors on `/api/meters` and `/api/readings`
