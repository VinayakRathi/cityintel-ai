require('dotenv').config();
const mongoose = require('mongoose');
const User = require('./models/User');

const seedUsers = async () => {
  try {
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('MongoDB connected');

    // Clear existing users (optional)
    await User.deleteMany({});
    console.log('Cleared existing users');

    // Create test users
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
    console.log('Test users created successfully!');
    console.log('\nLogin credentials:');
    console.log('Admin - Email: admin@cityintel.com, Password: admin123');
    console.log('Citizen - Email: citizen@test.com, Password: citizen123');

    process.exit(0);
  } catch (error) {
    console.error('Error seeding database:', error);
    process.exit(1);
  }
};

seedUsers();
