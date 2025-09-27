/*
  Warnings:

  - Added the required column `photoPath` to the `meter_readings` table without a default value. This is not possible if the table is not empty.

*/
-- AlterTable
ALTER TABLE "public"."meter_readings" ADD COLUMN     "photoPath" TEXT NOT NULL;
