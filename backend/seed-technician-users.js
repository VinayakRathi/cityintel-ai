require('dotenv').config();
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const User = require('./models/User');

const technicians = [
  // ROAD DEPARTMENT (5 technicians)
  {
    fullName: 'Rajesh Kumar',
    name: 'Rajesh Kumar',
    email: 'rajesh.tech@cityintel.com',
    password: 'tech123',
    phone: '+91 98765 43210',
    gender: 'male',
    dob: new Date('1990-05-15'),
    age: 34,
    permanentAddress: 'Malkapur, Maharashtra',
    role: 'technician',
    department: 'road',
    active_task_count: 0,
    isVerified: true
  },
  {
    fullName: 'Vikram Singh',
    name: 'Vikram Singh',
    email: 'vikram.tech@cityintel.com',
    password: 'tech123',
    phone: '+91 98765 43214',
    gender: 'male',
    dob: new Date('1991-07-18'),
    age: 33,
    permanentAddress: 'Malkapur, Maharashtra',
    role: 'technician',
    department: 'road',
    active_task_count: 0,
    isVerified: true
  },
  {
    fullName: 'Ramesh Patil',
    name: 'Ramesh Patil',
    email: 'ramesh.tech@cityintel.com',
    password: 'tech123',
    phone: '+91 98765 43220',
    gender: 'male',
    dob: new Date('1989-04-12'),
    age: 35,
    permanentAddress: 'Malkapur, Maharashtra',
    role: 'technician',
    department: 'road',
    active_task_count: 0,
    isVerified: true
  },
  {
    fullName: 'Suresh Kale',
    name: 'Suresh Kale',
    email: 'suresh.tech@cityintel.com',
    password: 'tech123',
    phone: '+91 98765 43221',
    gender: 'male',
    dob: new Date('1992-06-08'),
    age: 32,
    permanentAddress: 'Malkapur, Maharashtra',
    role: 'technician',
    department: 'road',
    active_task_count: 0,
    isVerified: true
  },
  {
    fullName: 'Prakash More',
    name: 'Prakash More',
    email: 'prakash.tech@cityintel.com',
    password: 'tech123',
    phone: '+91 98765 43222',
    gender: 'male',
    dob: new Date('1994-09-22'),
    age: 30,
    permanentAddress: 'Malkapur, Maharashtra',
    role: 'technician',
    department: 'road',
    active_task_count: 0,
    isVerified: true
  },

  // WATER DEPARTMENT (5 technicians)
  {
    fullName: 'Priya Sharma',
    name: 'Priya Sharma',
    email: 'priya.tech@cityintel.com',
    password: 'tech123',
    phone: '+91 98765 43211',
    gender: 'female',
    dob: new Date('1992-08-20'),
    age: 32,
    permanentAddress: 'Malkapur, Maharashtra',
    role: 'technician',
    department: 'water',
    active_task_count: 0,
    isVerified: true
  },
  {
    fullName: 'Anjali Desai',
    name: 'Anjali Desai',
    email: 'anjali.tech@cityintel.com',
    password: 'tech123',
    phone: '+91 98765 43215',
    gender: 'female',
    dob: new Date('1993-09-30'),
    age: 31,
    permanentAddress: 'Malkapur, Maharashtra',
    role: 'technician',
    department: 'water',
    active_task_count: 0,
    isVerified: true
  },
  {
    fullName: 'Santosh Jadhav',
    name: 'Santosh Jadhav',
    email: 'santosh.tech@cityintel.com',
    password: 'tech123',
    phone: '+91 98765 43223',
    gender: 'male',
    dob: new Date('1990-03-15'),
    age: 34,
    permanentAddress: 'Malkapur, Maharashtra',
    role: 'technician',
    department: 'water',
    active_task_count: 0,
    isVerified: true
  },
  {
    fullName: 'Vijay Deshmukh',
    name: 'Vijay Deshmukh',
    email: 'vijay.tech@cityintel.com',
    password: 'tech123',
    phone: '+91 98765 43224',
    gender: 'male',
    dob: new Date('1991-11-28'),
    age: 33,
    permanentAddress: 'Malkapur, Maharashtra',
    role: 'technician',
    department: 'water',
    active_task_count: 0,
    isVerified: true
  },
  {
    fullName: 'Deepak Shinde',
    name: 'Deepak Shinde',
    email: 'deepak.tech@cityintel.com',
    password: 'tech123',
    phone: '+91 98765 43225',
    gender: 'male',
    dob: new Date('1993-07-05'),
    age: 31,
    permanentAddress: 'Malkapur, Maharashtra',
    role: 'technician',
    department: 'water',
    active_task_count: 0,
    isVerified: true
  },

  // ELECTRICITY DEPARTMENT (5 technicians)
  {
    fullName: 'Amit Patel',
    name: 'Amit Patel',
    email: 'amit.tech@cityintel.com',
    password: 'tech123',
    phone: '+91 98765 43212',
    gender: 'male',
    dob: new Date('1988-03-10'),
    age: 36,
    permanentAddress: 'Malkapur, Maharashtra',
    role: 'technician',
    department: 'electricity',
    active_task_count: 0,
    isVerified: true
  },
  {
    fullName: 'Rahul Mehta',
    name: 'Rahul Mehta',
    email: 'rahul.tech@cityintel.com',
    password: 'tech123',
    phone: '+91 98765 43226',
    gender: 'male',
    dob: new Date('1990-12-18'),
    age: 34,
    permanentAddress: 'Malkapur, Maharashtra',
    role: 'technician',
    department: 'electricity',
    active_task_count: 0,
    isVerified: true
  },
  {
    fullName: 'Kiran Joshi',
    name: 'Kiran Joshi',
    email: 'kiran.tech@cityintel.com',
    password: 'tech123',
    phone: '+91 98765 43227',
    gender: 'male',
    dob: new Date('1992-05-25'),
    age: 32,
    permanentAddress: 'Malkapur, Maharashtra',
    role: 'technician',
    department: 'electricity',
    active_task_count: 0,
    isVerified: true
  },
  {
    fullName: 'Pooja Kulkarni',
    name: 'Pooja Kulkarni',
    email: 'pooja.tech@cityintel.com',
    password: 'tech123',
    phone: '+91 98765 43228',
    gender: 'female',
    dob: new Date('1994-08-14'),
    age: 30,
    permanentAddress: 'Malkapur, Maharashtra',
    role: 'technician',
    department: 'electricity',
    active_task_count: 0,
    isVerified: true
  },
  {
    fullName: 'Manoj Rane',
    name: 'Manoj Rane',
    email: 'manoj.tech@cityintel.com',
    password: 'tech123',
    phone: '+91 98765 43229',
    gender: 'male',
    dob: new Date('1989-10-30'),
    age: 35,
    permanentAddress: 'Malkapur, Maharashtra',
    role: 'technician',
    department: 'electricity',
    active_task_count: 0,
    isVerified: true
  },

  // SANITATION DEPARTMENT (5 technicians)
  {
    fullName: 'Sunita Verma',
    name: 'Sunita Verma',
    email: 'sunita.tech@cityintel.com',
    password: 'tech123',
    phone: '+91 98765 43213',
    gender: 'female',
    dob: new Date('1995-11-25'),
    age: 29,
    permanentAddress: 'Malkapur, Maharashtra',
    role: 'technician',
    department: 'sanitation',
    active_task_count: 0,
    isVerified: true
  },
  {
    fullName: 'Ganesh Bhosale',
    name: 'Ganesh Bhosale',
    email: 'ganesh.tech@cityintel.com',
    password: 'tech123',
    phone: '+91 98765 43230',
    gender: 'male',
    dob: new Date('1991-02-14'),
    age: 33,
    permanentAddress: 'Malkapur, Maharashtra',
    role: 'technician',
    department: 'sanitation',
    active_task_count: 0,
    isVerified: true
  },
  {
    fullName: 'Kavita Pawar',
    name: 'Kavita Pawar',
    email: 'kavita.tech@cityintel.com',
    password: 'tech123',
    phone: '+91 98765 43231',
    gender: 'female',
    dob: new Date('1993-06-20'),
    age: 31,
    permanentAddress: 'Malkapur, Maharashtra',
    role: 'technician',
    department: 'sanitation',
    active_task_count: 0,
    isVerified: true
  },
  {
    fullName: 'Sachin Gaikwad',
    name: 'Sachin Gaikwad',
    email: 'sachin.tech@cityintel.com',
    password: 'tech123',
    phone: '+91 98765 43232',
    gender: 'male',
    dob: new Date('1990-09-08'),
    age: 34,
    permanentAddress: 'Malkapur, Maharashtra',
    role: 'technician',
    department: 'sanitation',
    active_task_count: 0,
    isVerified: true
  },
  {
    fullName: 'Rekha Sawant',
    name: 'Rekha Sawant',
    email: 'rekha.tech@cityintel.com',
    password: 'tech123',
    phone: '+91 98765 43233',
    gender: 'female',
    dob: new Date('1992-12-03'),
    age: 32,
    permanentAddress: 'Malkapur, Maharashtra',
    role: 'technician',
    department: 'sanitation',
    active_task_count: 0,
    isVerified: true
  },

  // FINANCE DEPARTMENT (5 technicians)
  {
    fullName: 'Anil Gupta',
    name: 'Anil Gupta',
    email: 'anil.tech@cityintel.com',
    password: 'tech123',
    phone: '+91 98765 43234',
    gender: 'male',
    dob: new Date('1988-01-20'),
    age: 36,
    permanentAddress: 'Malkapur, Maharashtra',
    role: 'technician',
    department: 'finance',
    active_task_count: 0,
    isVerified: true
  },
  {
    fullName: 'Neha Agarwal',
    name: 'Neha Agarwal',
    email: 'neha.tech@cityintel.com',
    password: 'tech123',
    phone: '+91 98765 43235',
    gender: 'female',
    dob: new Date('1991-04-16'),
    age: 33,
    permanentAddress: 'Malkapur, Maharashtra',
    role: 'technician',
    department: 'finance',
    active_task_count: 0,
    isVerified: true
  },
  {
    fullName: 'Sanjay Thakur',
    name: 'Sanjay Thakur',
    email: 'sanjay.tech@cityintel.com',
    password: 'tech123',
    phone: '+91 98765 43236',
    gender: 'male',
    dob: new Date('1990-07-22'),
    age: 34,
    permanentAddress: 'Malkapur, Maharashtra',
    role: 'technician',
    department: 'finance',
    active_task_count: 0,
    isVerified: true
  },
  {
    fullName: 'Meera Nair',
    name: 'Meera Nair',
    email: 'meera.tech@cityintel.com',
    password: 'tech123',
    phone: '+91 98765 43237',
    gender: 'female',
    dob: new Date('1993-10-11'),
    age: 31,
    permanentAddress: 'Malkapur, Maharashtra',
    role: 'technician',
    department: 'finance',
    active_task_count: 0,
    isVerified: true
  },
  {
    fullName: 'Ravi Iyer',
    name: 'Ravi Iyer',
    email: 'ravi.tech@cityintel.com',
    password: 'tech123',
    phone: '+91 98765 43238',
    gender: 'male',
    dob: new Date('1989-05-28'),
    age: 35,
    permanentAddress: 'Malkapur, Maharashtra',
    role: 'technician',
    department: 'finance',
    active_task_count: 0,
    isVerified: true
  }
];

async function seedTechnicians() {
  try {
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('Connected to MongoDB');

    // Remove existing technicians
    await User.deleteMany({ role: 'technician' });
    console.log('Cleared existing technicians');

    // Hash passwords and create technicians
    for (const tech of technicians) {
      const salt = await bcrypt.genSalt(10);
      tech.password = await bcrypt.hash(tech.password, salt);
      
      const newTech = new User(tech);
      await newTech.save();
      console.log(`Created technician: ${tech.name} (${tech.department})`);
    }

    console.log('\n✅ Technician seeding completed successfully!');
    console.log(`\n📊 Total Technicians Created: ${technicians.length}`);
    console.log('\n🏢 Department Distribution:');
    console.log('   Road: 5 technicians');
    console.log('   Water: 5 technicians');
    console.log('   Electricity: 5 technicians');
    console.log('   Sanitation: 5 technicians');
    console.log('   Finance: 5 technicians');
    console.log('\n🔑 Sample Login Credentials (Password: tech123):');
    console.log('   Road: rajesh.tech@cityintel.com');
    console.log('   Water: priya.tech@cityintel.com');
    console.log('   Electricity: amit.tech@cityintel.com');
    console.log('   Sanitation: sunita.tech@cityintel.com');
    console.log('   Finance: anil.tech@cityintel.com');

    process.exit(0);
  } catch (error) {
    console.error('Error seeding technicians:', error);
    process.exit(1);
  }
}

seedTechnicians();
