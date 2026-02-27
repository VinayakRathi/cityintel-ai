require('dotenv').config();
const mongoose = require('mongoose');
const User = require('./models/User');

const clearAndSeed = async () => {
  try {
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('MongoDB connected');

    // Clear all users
    const result = await User.deleteMany({});
    console.log(`Deleted ${result.deletedCount} users`);

    // Create fresh test users
    const users = [
      {
        name: 'Admin User',
        email: 'admin@cityintel.com',
        password: 'admin123',
        phone: '+91 98765 43210',
        role: 'admin',
        address: 'City Hall, Delhi',
        isVerified: true
      },
      {
        name: 'John Citizen',
        email: 'citizen@test.com',
        password: 'citizen123',
        phone: '+91 98765 43211',
        role: 'citizen',
        address: '123 Main Street, Delhi',
        isVerified: true
      }
    ];

    await User.insertMany(users);
    console.log('\n✅ Test users created successfully!');
    console.log('\n📝 Login credentials:');
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
    console.log('👤 Admin Account:');
    console.log('   Email: admin@cityintel.com');
    console.log('   Password: admin123');
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
    console.log('👤 Citizen Account:');
    console.log('   Email: citizen@test.com');
    console.log('   Password: citizen123');
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');

    process.exit(0);
  } catch (error) {
    console.error('❌ Error:', error.message);
    process.exit(1);
  }
};

clearAndSeed();
