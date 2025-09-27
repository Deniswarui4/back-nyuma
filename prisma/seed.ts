import { PrismaClient, UserRole } from '@prisma/client';
import bcrypt from 'bcryptjs';
import fs from 'fs';
import path from 'path';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Starting seed...');

  // Create default admin user
  const hashedPassword = await bcrypt.hash('admin123', 12);
  
  const admin = await prisma.user.upsert({
    where: { phoneNumber: '0700000000' },
    update: {},
    create: {
      phoneNumber: '0700000000',
      password: hashedPassword,
      role: UserRole.ADMIN,
      name: 'System Administrator',
    },
  });

  console.log('✅ Created admin user:', admin.phoneNumber);

  // Create default system settings
  const defaultSettings = [
    {
      key: 'kwh_rate',
      value: '25.0',
      description: 'Default rate per KWh in Kenyan Shillings'
    },
    {
      key: 'company_name',
      value: 'Electricity Billing System',
      description: 'Company name for billing'
    },
    {
      key: 'billing_cycle_days',
      value: '30',
      description: 'Default billing cycle in days'
    }
  ];

  for (const setting of defaultSettings) {
    await prisma.systemSettings.upsert({
      where: { key: setting.key },
      update: { value: setting.value },
      create: setting,
    });
  }

  console.log('✅ Created system settings');

  // Create basic users for testing
  const landlord = await prisma.user.upsert({
    where: { phoneNumber: '0711111111' },
    update: {},
    create: {
      phoneNumber: '0711111111',
      password: await bcrypt.hash('test123', 12),
      role: UserRole.LANDLORD,
      name: 'Test Landlord',
    },
  });

  const technician = await prisma.user.upsert({
    where: { phoneNumber: '0722222222' },
    update: {},
    create: {
      phoneNumber: '0722222222',
      password: await bcrypt.hash('test123', 12),
      role: UserRole.TECHNICIAN,
      name: 'Test Technician',
    },
  });

  console.log('✅ Created test users');

  // Create meters
  const meter1 = await prisma.meter.upsert({
    where: { meterNumber: 'MTR-1001' },
    update: {},
    create: {
      meterNumber: 'MTR-1001',
      plotNumber: 'PL-01',
      landlordId: landlord.id,
      location: 'Block A',
    },
  });
  const meter2 = await prisma.meter.upsert({
    where: { meterNumber: 'MTR-1002' },
    update: {},
    create: {
      meterNumber: 'MTR-1002',
      plotNumber: 'PL-02',
      landlordId: landlord.id,
      location: 'Block B',
    },
  });
  const meter3 = await prisma.meter.upsert({
    where: { meterNumber: 'MTR-1003' },
    update: {},
    create: {
      meterNumber: 'MTR-1003',
      plotNumber: 'PL-03',
      landlordId: landlord.id,
      location: 'Block C',
    },
  });

  console.log('✅ Created test meters');

  // Ensure uploads directory and create tiny placeholder images
  const uploadsDir = path.join(__dirname, '..', 'uploads');
  if (!fs.existsSync(uploadsDir)) {
    fs.mkdirSync(uploadsDir, { recursive: true });
  }
  const placeholderFiles = ['seed-1.jpg', 'seed-2.jpg', 'seed-3.jpg'];
  for (const f of placeholderFiles) {
    const p = path.join(uploadsDir, f);
    if (!fs.existsSync(p)) {
      // Write minimal JPEG header bytes as placeholder
      fs.writeFileSync(p, Buffer.from([0xFF, 0xD8, 0xFF, 0xD9]));
    }
  }

  // Create three readings, lightly spaced values
  const readingsInput = [
    { meterId: meter1.id, reading: 120.5, prev: 100.0, file: 'uploads/seed-1.jpg' },
    { meterId: meter2.id, reading: 230.0, prev: 200.0, file: 'uploads/seed-2.jpg' },
    { meterId: meter3.id, reading: 75.25, prev: 60.0, file: 'uploads/seed-3.jpg' },
  ];

  for (const r of readingsInput) {
    await prisma.meterReading.create({
      data: {
        meterId: r.meterId,
        reading: r.reading,
        previousReading: r.prev,
        unitsConsumed: r.reading - (r.prev || 0),
        technicianId: technician.id,
        photoPath: r.file,
      },
    });
  }

  console.log('✅ Created 3 test meter readings with placeholder photos');
  console.log('🎉 Seed completed!');
}

main()
  .catch((e) => {
    console.error('❌ Seed failed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });