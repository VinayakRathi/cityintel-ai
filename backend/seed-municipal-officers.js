require('dotenv').config();
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const User = require('./models/User');

const seedMunicipalOfficers = async () => {
  try {
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('MongoDB connected');

    // Hash password
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash('officer123', salt);

    // Create municipal officers
    const officers = [
      // Junior Engineers (JE) - One per department
      {
        name: 'Rajesh Kumar (JE - Water)',
        email: 'je.water@municipal.com',
        password: hashedPassword,
        phone: '+91 98765 10001',
        role: 'je',
        department: 'water',
        isVerified: true
      },
      {
        name: 'Priya Sharma (JE - Roads)',
        email: 'je.road@municipal.com',
        password: hashedPassword,
        phone: '+91 98765 10002',
        role: 'je',
        department: 'road',
        isVerified: true
      },
      {
        name: 'Amit Patel (JE - Electricity)',
        email: 'je.electricity@municipal.com',
        password: hashedPassword,
        phone: '+91 98765 10003',
        role: 'je',
        department: 'electricity',
        isVerified: true
      },
      {
        name: 'Sunita Verma (JE - Sanitation)',
        email: 'je.sanitation@municipal.com',
        password: hashedPassword,
        phone: '+91 98765 10004',
        role: 'je',
        department: 'sanitation',
        isVerified: true
      },
      {
        name: 'Vikram Singh (JE - Finance)',
        email: 'je.finance@municipal.com',
        password: hashedPassword,
        phone: '+91 98765 10005',
        role: 'je',
        department: 'finance',
        isVerified: true
      },

      // Ward Officers
      {
        name: 'Anjali Desai (Ward Officer)',
        email: 'ward.officer@municipal.com',
        password: hashedPassword,
        phone: '+91 98765 20001',
        role: 'ward-officer',
        department: null,
        isVerified: true
      },
      {
        name: 'Rahul Mehta (Ward Officer)',
        email: 'ward.officer2@municipal.com',
        password: hashedPassword,
        phone: '+91 98765 20002',
        role: 'ward-officer',
        department: null,
        isVerified: true
      },

      // Municipal Commissioner
      {
        name: 'Dr. Suresh Reddy (Commissioner)',
        email: 'commissioner@municipal.com',
        password: hashedPassword,
        phone: '+91 98765 30001',
        role: 'commissioner',
        department: null,
        isVerified: true
      }
    ];

    // Remove existing municipal officers
    await User.deleteMany({ role: { $in: ['je', 'ward-officer', 'commissioner'] } });
    console.log('Cleared existing municipal officers');

    // Insert new officers
    await User.insertMany(officers);
    console.log('\n✅ Municipal officers created successfully!');
    console.log('\n📝 Login credentials (ALL USE SAME PASSWORD: officer123):');
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
    
    console.log('\n👷 JUNIOR ENGINEERS (JE):');
    officers.filter(o => o.role === 'je').forEach(officer => {
      console.log(`\n   ${officer.name}`);
      console.log(`   Email: ${officer.email}`);
      console.log(`   Department: ${officer.department}`);
      console.log(`   Password: officer123`);
    });

    console.log('\n\n👔 WARD OFFICERS:');
    officers.filter(o => o.role === 'ward-officer').forEach(officer => {
      console.log(`\n   ${officer.name}`);
      console.log(`   Email: ${officer.email}`);
      console.log(`   Password: officer123`);
    });

    console.log('\n\n🏛️ MUNICIPAL COMMISSIONER:');
    officers.filter(o => o.role === 'commissioner').forEach(officer => {
      console.log(`\n   ${officer.name}`);
      console.log(`   Email: ${officer.email}`);
      console.log(`   Password: officer123`);
    });
    
    console.log('\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
    console.log('\n🔐 Municipal Dashboard URL: http://localhost:3001/municipal');
    console.log('🔒 All passwords are securely hashed with bcrypt');
    console.log('\n📊 ESCALATION HIERARCHY:');
    console.log('   Citizen → JE → Ward Officer → Commissioner');
    console.log('\n⏰ AUTO-ESCALATION TIMERS:');
    console.log('   JE Level: 48 hours');
    console.log('   Ward Officer Level: 24 hours');
    console.log('\n');

    process.exit(0);
  } catch (error) {
    console.error('❌ Error seeding municipal officers:', error);
    process.exit(1);
  }
};

seedMunicipalOfficers();
