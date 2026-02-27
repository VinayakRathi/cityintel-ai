const mongoose = require('mongoose');
const Technician = require('./models/Technician');
require('dotenv').config();

const technicians = [
  // Road Department
  { technicianId: 'tech_001', name: 'Rajesh Kumar', department: 'road', phone: '+91 98765 43210', email: 'rajesh.kumar@cityintel.gov' },
  { technicianId: 'tech_002', name: 'Priya Sharma', department: 'road', phone: '+91 98765 43211', email: 'priya.sharma@cityintel.gov' },
  { technicianId: 'tech_003', name: 'Amit Patel', department: 'road', phone: '+91 98765 43212', email: 'amit.patel@cityintel.gov' },
  
  // Water Department
  { technicianId: 'tech_004', name: 'Sunita Verma', department: 'water', phone: '+91 98765 43213', email: 'sunita.verma@cityintel.gov' },
  { technicianId: 'tech_005', name: 'Vikram Singh', department: 'water', phone: '+91 98765 43214', email: 'vikram.singh@cityintel.gov' },
  { technicianId: 'tech_006', name: 'Anjali Desai', department: 'water', phone: '+91 98765 43215', email: 'anjali.desai@cityintel.gov' },
  
  // Electricity Department
  { technicianId: 'tech_007', name: 'Ramesh Gupta', department: 'electricity', phone: '+91 98765 43216', email: 'ramesh.gupta@cityintel.gov' },
  { technicianId: 'tech_008', name: 'Kavita Joshi', department: 'electricity', phone: '+91 98765 43217', email: 'kavita.joshi@cityintel.gov' },
  { technicianId: 'tech_009', name: 'Suresh Yadav', department: 'electricity', phone: '+91 98765 43218', email: 'suresh.yadav@cityintel.gov' },
  
  // Sanitation Department
  { technicianId: 'tech_010', name: 'Meena Reddy', department: 'sanitation', phone: '+91 98765 43219', email: 'meena.reddy@cityintel.gov' },
  { technicianId: 'tech_011', name: 'Prakash Nair', department: 'sanitation', phone: '+91 98765 43220', email: 'prakash.nair@cityintel.gov' },
  { technicianId: 'tech_012', name: 'Deepa Iyer', department: 'sanitation', phone: '+91 98765 43221', email: 'deepa.iyer@cityintel.gov' },
  
  // Finance Department
  { technicianId: 'tech_013', name: 'Arun Mehta', department: 'finance', phone: '+91 98765 43222', email: 'arun.mehta@cityintel.gov' },
  { technicianId: 'tech_014', name: 'Pooja Kapoor', department: 'finance', phone: '+91 98765 43223', email: 'pooja.kapoor@cityintel.gov' },
  { technicianId: 'tech_015', name: 'Sanjay Rao', department: 'finance', phone: '+91 98765 43224', email: 'sanjay.rao@cityintel.gov' },
];

async function seedTechnicians() {
  try {
    console.log('🔌 Connecting to MongoDB...');
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('✅ Connected to MongoDB');

    // Clear existing technicians
    const deleteResult = await Technician.deleteMany({});
    console.log(`🗑️  Cleared ${deleteResult.deletedCount} existing technicians`);

    // Insert new technicians
    const insertResult = await Technician.insertMany(technicians);
    console.log(`✅ Seeded ${insertResult.length} technicians successfully`);

    // Display summary
    console.log('\n📊 Technicians by Department:');
    const departments = ['road', 'water', 'electricity', 'sanitation', 'finance'];
    for (const dept of departments) {
      const count = technicians.filter(t => t.department === dept).length;
      console.log(`   ${dept.padEnd(15)}: ${count} technicians`);
    }

    console.log('\n✅ Seeding complete!');
    mongoose.connection.close();
  } catch (error) {
    console.error('❌ Error seeding technicians:', error);
    process.exit(1);
  }
}

seedTechnicians();
