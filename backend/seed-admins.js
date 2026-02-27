require('dotenv').config();
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const User = require('./models/User');

const seedAdmins = async () => {
  try {
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('MongoDB connected');

    // Hash password
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash('admin123', salt);

    // Create department admins
    const admins = [
      {
        name: 'Road Department Admin',
        email: 'road@admin.com',
        password: hashedPassword,
        phone: '+91 98765 00001',
        role: 'admin',
        department: 'road',
        isVerified: true
      },
      {
        name: 'Water Department Admin',
        email: 'water@admin.com',
        password: hashedPassword,
        phone: '+91 98765 00002',
        role: 'admin',
        department: 'water',
        isVerified: true
      },
      {
        name: 'Electricity Department Admin',
        email: 'electricity@admin.com',
        password: hashedPassword,
        phone: '+91 98765 00003',
        role: 'admin',
        department: 'electricity',
        isVerified: true
      },
      {
        name: 'Sanitation Department Admin',
        email: 'sanitation@admin.com',
        password: hashedPassword,
        phone: '+91 98765 00004',
        role: 'admin',
        department: 'sanitation',
        isVerified: true
      },
      {
        name: 'Finance Department Admin',
        email: 'finance@admin.com',
        password: hashedPassword,
        phone: '+91 98765 00005',
        role: 'admin',
        department: 'finance',
        isVerified: true
      }
    ];

    // Remove existing department admins
    await User.deleteMany({ role: 'admin', department: { $ne: null } });
    console.log('Cleared existing department admins');

    // Insert new admins
    await User.insertMany(admins);
    console.log('\n✅ Department admins created successfully!');
    console.log('\n📝 Login credentials (ALL USE SAME PASSWORD):');
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
    
    admins.forEach(admin => {
      console.log(`\n🏢 ${admin.name}`);
      console.log(`   Department: ${admin.department}`);
      console.log(`   Email: ${admin.email}`);
      console.log(`   Password: admin123`);
      console.log(`   Route: /admin/${admin.department}`);
    });
    
    console.log('\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
    console.log('\n🔐 Admin Login URL: http://localhost:3001/admin-login');
    console.log('🔒 Passwords are now securely hashed with bcrypt');
    console.log('\n');

    process.exit(0);
  } catch (error) {
    console.error('❌ Error seeding admins:', error);
    process.exit(1);
  }
};

seedAdmins();
