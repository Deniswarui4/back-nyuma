-- Fix production database issues
-- This script should be run on the production database to resolve the current errors

-- 1. Make photoPath nullable if it isn't already
-- This handles the case where the migration wasn't applied in production
ALTER TABLE "public"."meter_readings" ALTER COLUMN "photoPath" DROP NOT NULL;

-- 2. Update any existing NULL photoPath values to empty string for consistency
UPDATE "public"."meter_readings" 
SET "photoPath" = '' 
WHERE "photoPath" IS NULL;

-- 3. Add isHistorical column if it doesn't exist
-- This is safe to run multiple times
DO $$ 
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'meter_readings' 
        AND column_name = 'isHistorical'
        AND table_schema = 'public'
    ) THEN
        ALTER TABLE "public"."meter_readings" 
        ADD COLUMN "isHistorical" BOOLEAN NOT NULL DEFAULT false;
    END IF;
END $$;

-- 4. Ensure system settings table has the kwh_rate setting
INSERT INTO "public"."system_settings" (id, key, value, description, "updatedAt")
VALUES (
    gen_random_uuid()::text,
    'kwh_rate',
    '25.0',
    'Default rate per KWh in Kenyan Shillings',
    NOW()
) ON CONFLICT (key) DO NOTHING;

-- Verify the fixes
SELECT 
    'meter_readings' as table_name,
    column_name,
    is_nullable,
    data_type
FROM information_schema.columns 
WHERE table_name = 'meter_readings' 
AND table_schema = 'public'
AND column_name IN ('photoPath', 'isHistorical')
ORDER BY column_name;

SELECT 
    'system_settings check' as info,
    key,
    value
FROM "public"."system_settings"
WHERE key = 'kwh_rate';
