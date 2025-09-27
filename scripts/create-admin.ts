import { PrismaClient, UserRole } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function createAdmin() {
  try {
    const adminPhone = '254700000000';
    const adminPassword = 'Admin@123';
    const hashedPassword = await bcrypt.hash(adminPassword, 12);

    console.log('🔄 Attempting to create admin user...');
    
    const admin = await prisma.user.upsert({
      where: { phoneNumber: adminPhone },
      update: {
        password: hashedPassword,
        role: UserRole.ADMIN,
        name: 'System Administrator',
      },
      create: {
        phoneNumber: adminPhone,
        password: hashedPassword,
        role: UserRole.ADMIN,
        name: 'System Administrator',
      },
    });

    console.log('✅ Admin user created/updated successfully!');
    console.log('📋 Admin credentials:');
    console.log(`Phone: ${adminPhone}`);
    console.log(`Password: ${adminPassword}`);
    
  } catch (error) {
    console.error('❌ Error creating admin user:');
    console.error(error);
  } finally {
    await prisma.$disconnect();
  }
}

createAdmin();
