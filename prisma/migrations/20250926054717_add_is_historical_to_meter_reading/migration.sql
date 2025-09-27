-- AlterTable
ALTER TABLE "public"."meter_readings" ADD COLUMN     "isHistorical" BOOLEAN NOT NULL DEFAULT false,
ALTER COLUMN "photoPath" DROP NOT NULL;
