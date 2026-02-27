require('dotenv').config();
const mongoose = require('mongoose');
const Grievance = require('./models/Grievance');

const seedMunicipalSampleData = async () => {
  try {
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('MongoDB connected');

    // Clear existing grievances
    await Grievance.deleteMany({});
    console.log('Cleared existing grievances');

    const now = new Date();

    // Sample tickets for different scenarios
    const sampleTickets = [
      // 1. ADMIN LEVEL - Pending (Fresh ticket)
      {
        title: 'Water Pipeline Burst on Main Road',
        description: 'Major water pipeline burst causing flooding on the main road. Immediate attention required.',
        category: 'water',
        department: 'water',
        location: {
          type: 'Point',
          coordinates: [76.2000, 20.8833]
        },
        address: 'Main Road, Malkapur, Maharashtra',
        severity: 5,
        frequency: 1,
        priorityScore: 6,
        status: 'pending',
        currentLevel: 'admin',
        slaDeadline: new Date(now.getTime() + 24 * 60 * 60 * 1000),
        escalationDeadline: new Date(now.getTime() + 48 * 60 * 60 * 1000),
        citizenId: 'citizen001',
        citizenName: 'Ramesh Patil',
        citizenEmail: 'ramesh.patil@example.com',
        images: [],
        handledBy: [{
          userId: 'citizen001',
          userName: 'Ramesh Patil',
          userRole: 'citizen',
          action: 'Ticket created',
          reason: 'Water pipeline burst reported',
          timestamp: now
        }]
      },

      // 2. ADMIN LEVEL - In Progress
      {
        title: 'Pothole on Highway Near School',
        description: 'Large pothole causing accidents near school area. Multiple complaints received.',
        category: 'pothole',
        department: 'road',
        location: {
          type: 'Point',
          coordinates: [76.2050, 20.8850]
        },
        address: 'Highway Road, Near Government School, Malkapur',
        severity: 4,
        frequency: 3,
        priorityScore: 7,
        status: 'in-progress',
        currentLevel: 'admin',
        slaDeadline: new Date(now.getTime() + 12 * 60 * 60 * 1000),
        escalationDeadline: new Date(now.getTime() + 36 * 60 * 60 * 1000),
        citizenId: 'citizen002',
        citizenName: 'Sunita Sharma',
        citizenEmail: 'sunita.sharma@example.com',
        images: [],
        handledBy: [
          {
            userId: 'citizen002',
            userName: 'Sunita Sharma',
            userRole: 'citizen',
            action: 'Ticket created',
            reason: 'Pothole reported',
            timestamp: new Date(now.getTime() - 6 * 60 * 60 * 1000)
          },
          {
            userId: 'je002',
            userName: 'Priya Sharma',
            userRole: 'admin',
            action: 'Marked as In Progress',
            reason: 'Repair team dispatched',
            timestamp: new Date(now.getTime() - 2 * 60 * 60 * 1000)
          }
        ]
      },

      // 3. ADMIN LEVEL - About to Escalate (Overdue)
      {
        title: 'Street Light Not Working - Multiple Poles',
        description: 'Street lights not working on entire street for past 3 days. Safety concern.',
        category: 'streetlight',
        department: 'electricity',
        location: {
          type: 'Point',
          coordinates: [76.1980, 20.8820]
        },
        address: 'Gandhi Nagar, Malkapur',
        severity: 3,
        frequency: 1,
        priorityScore: 4,
        status: 'pending',
        currentLevel: 'admin',
        slaDeadline: new Date(now.getTime() - 12 * 60 * 60 * 1000), // Overdue
        escalationDeadline: new Date(now.getTime() - 2 * 60 * 60 * 1000), // Should escalate
        citizenId: 'citizen003',
        citizenName: 'Amit Kumar',
        citizenEmail: 'amit.kumar@example.com',
        images: [],
        handledBy: [{
          userId: 'citizen003',
          userName: 'Amit Kumar',
          userRole: 'citizen',
          action: 'Ticket created',
          reason: 'Street lights not working',
          timestamp: new Date(now.getTime() - 50 * 60 * 60 * 1000)
        }]
      },

      // 4. Ward Officer Level - Auto-Escalated from admin
      {
        title: 'Garbage Not Collected for 5 Days',
        description: 'Garbage accumulation causing health hazard. No collection for 5 days despite multiple complaints.',
        category: 'garbage',
        department: 'sanitation',
        location: {
          type: 'Point',
          coordinates: [76.2020, 20.8840]
        },
        address: 'Shivaji Nagar, Malkapur',
        severity: 4,
        frequency: 2,
        priorityScore: 6,
        status: 'overdue',
        currentLevel: 'ward-officer',
        escalationType: 'auto-sla',
        escalationReason: 'No action taken within deadline. Auto-escalated from admin.',
        slaDeadline: new Date(now.getTime() - 24 * 60 * 60 * 1000),
        escalationDeadline: new Date(now.getTime() + 20 * 60 * 60 * 1000),
        citizenId: 'citizen004',
        citizenName: 'Priya Desai',
        citizenEmail: 'priya.desai@example.com',
        images: [],
        escalatedFrom: {
          userId: 'je004',
          userName: 'Sunita Verma',
          userRole: 'admin',
          timestamp: new Date(now.getTime() - 4 * 60 * 60 * 1000)
        },
        handledBy: [
          {
            userId: 'citizen004',
            userName: 'Priya Desai',
            userRole: 'citizen',
            action: 'Ticket created',
            reason: 'Garbage not collected',
            timestamp: new Date(now.getTime() - 52 * 60 * 60 * 1000)
          },
          {
            userId: 'system',
            userName: 'System Auto-Escalation',
            userRole: 'admin',
            action: 'Escalated to ward-officer',
            reason: 'No action taken within deadline. Auto-escalated from admin.',
            timestamp: new Date(now.getTime() - 4 * 60 * 60 * 1000)
          }
        ]
      },

      // 5. Ward Officer Level - Manual Escalation (Critical)
      {
        title: 'Water Contamination - Urgent Health Risk',
        description: 'Water supply contaminated with sewage. Multiple people reported illness. CRITICAL SITUATION.',
        category: 'water',
        department: 'water',
        location: {
          type: 'Point',
          coordinates: [76.2010, 20.8860]
        },
        address: 'Ambedkar Colony, Malkapur',
        severity: 5,
        frequency: 5,
        priorityScore: 10,
        status: 'escalated',
        currentLevel: 'ward-officer',
        escalationType: 'critical',
        escalationReason: 'Critical health emergency - water contamination affecting 500+ families',
        slaDeadline: new Date(now.getTime() + 6 * 60 * 60 * 1000),
        escalationDeadline: new Date(now.getTime() + 18 * 60 * 60 * 1000),
        citizenId: 'citizen005',
        citizenName: 'Dr. Rajesh Mehta',
        citizenEmail: 'rajesh.mehta@example.com',
        images: [],
        escalatedFrom: {
          userId: 'je001',
          userName: 'Rajesh Kumar',
          userRole: 'admin',
          timestamp: new Date(now.getTime() - 1 * 60 * 60 * 1000)
        },
        handledBy: [
          {
            userId: 'citizen005',
            userName: 'Dr. Rajesh Mehta',
            userRole: 'citizen',
            action: 'Ticket created',
            reason: 'Water contamination emergency',
            timestamp: new Date(now.getTime() - 3 * 60 * 60 * 1000)
          },
          {
            userId: 'je001',
            userName: 'Rajesh Kumar',
            userRole: 'admin',
            action: 'Escalated to ward-officer',
            reason: 'Critical health emergency - water contamination affecting 500+ families',
            timestamp: new Date(now.getTime() - 1 * 60 * 60 * 1000)
          }
        ]
      },

      // 6. Commissioner Level - Auto-Escalated from Ward Officer
      {
        title: 'Major Road Collapse - Traffic Blocked',
        description: 'Major road section collapsed due to heavy rain. Main highway blocked. Emergency situation.',
        category: 'pothole',
        department: 'road',
        location: {
          type: 'Point',
          coordinates: [76.2040, 20.8870]
        },
        address: 'National Highway 53, Malkapur',
        severity: 5,
        frequency: 1,
        priorityScore: 8,
        status: 'overdue',
        currentLevel: 'commissioner',
        escalationType: 'auto-sla',
        escalationReason: 'No action taken within deadline. Auto-escalated from ward-officer.',
        slaDeadline: new Date(now.getTime() - 36 * 60 * 60 * 1000),
        escalationDeadline: null,
        citizenId: 'citizen006',
        citizenName: 'Vijay Singh',
        citizenEmail: 'vijay.singh@example.com',
        images: [],
        escalatedFrom: {
          userId: 'ward001',
          userName: 'Anjali Desai',
          userRole: 'ward-officer',
          timestamp: new Date(now.getTime() - 2 * 60 * 60 * 1000)
        },
        handledBy: [
          {
            userId: 'citizen006',
            userName: 'Vijay Singh',
            userRole: 'citizen',
            action: 'Ticket created',
            reason: 'Road collapse emergency',
            timestamp: new Date(now.getTime() - 76 * 60 * 60 * 1000)
          },
          {
            userId: 'system',
            userName: 'System Auto-Escalation',
            userRole: 'admin',
            action: 'Escalated to ward-officer',
            reason: 'No action taken within deadline. Auto-escalated from admin.',
            timestamp: new Date(now.getTime() - 26 * 60 * 60 * 1000)
          },
          {
            userId: 'system',
            userName: 'System Auto-Escalation',
            userRole: 'ward-officer',
            action: 'Escalated to commissioner',
            reason: 'No action taken within deadline. Auto-escalated from ward-officer.',
            timestamp: new Date(now.getTime() - 2 * 60 * 60 * 1000)
          }
        ]
      },

      // 7. Commissioner Level - Critical Manual Escalation
      {
        title: 'Electricity Transformer Explosion Risk',
        description: 'Transformer showing sparks and smoke. Risk of explosion. Entire area power supply at risk.',
        category: 'electricity',
        department: 'electricity',
        location: {
          type: 'Point',
          coordinates: [76.1990, 20.8810]
        },
        address: 'Industrial Area, Malkapur',
        severity: 5,
        frequency: 1,
        priorityScore: 9,
        status: 'escalated',
        currentLevel: 'commissioner',
        escalationType: 'critical',
        escalationReason: 'Life-threatening emergency - transformer explosion risk',
        slaDeadline: new Date(now.getTime() + 3 * 60 * 60 * 1000),
        escalationDeadline: null,
        citizenId: 'citizen007',
        citizenName: 'Anita Patel',
        citizenEmail: 'anita.patel@example.com',
        images: [],
        escalatedFrom: {
          userId: 'ward002',
          userName: 'Rahul Mehta',
          userRole: 'ward-officer',
          timestamp: new Date(now.getTime() - 30 * 60 * 1000)
        },
        handledBy: [
          {
            userId: 'citizen007',
            userName: 'Anita Patel',
            userRole: 'citizen',
            action: 'Ticket created',
            reason: 'Transformer emergency',
            timestamp: new Date(now.getTime() - 2 * 60 * 60 * 1000)
          },
          {
            userId: 'je003',
            userName: 'Amit Patel',
            userRole: 'admin',
            action: 'Escalated to ward-officer',
            reason: 'Emergency situation - immediate action required',
            timestamp: new Date(now.getTime() - 1.5 * 60 * 60 * 1000)
          },
          {
            userId: 'ward002',
            userName: 'Rahul Mehta',
            userRole: 'ward-officer',
            action: 'Escalated to commissioner',
            reason: 'Life-threatening emergency - transformer explosion risk',
            timestamp: new Date(now.getTime() - 30 * 60 * 1000)
          }
        ]
      },

      // 8. Resolved Ticket
      {
        title: 'Street Light Repair Completed',
        description: 'Street light pole damaged and not working.',
        category: 'streetlight',
        department: 'electricity',
        location: {
          type: 'Point',
          coordinates: [76.2030, 20.8825]
        },
        address: 'MG Road, Malkapur',
        severity: 2,
        frequency: 1,
        priorityScore: 3,
        status: 'resolved',
        currentLevel: 'admin',
        slaDeadline: new Date(now.getTime() - 10 * 60 * 60 * 1000),
        escalationDeadline: new Date(now.getTime() + 38 * 60 * 60 * 1000),
        resolvedAt: new Date(now.getTime() - 2 * 60 * 60 * 1000),
        citizenId: 'citizen008',
        citizenName: 'Suresh Reddy',
        citizenEmail: 'suresh.reddy@example.com',
        images: [],
        handledBy: [
          {
            userId: 'citizen008',
            userName: 'Suresh Reddy',
            userRole: 'citizen',
            action: 'Ticket created',
            reason: 'Street light not working',
            timestamp: new Date(now.getTime() - 20 * 60 * 60 * 1000)
          },
          {
            userId: 'je003',
            userName: 'Amit Patel',
            userRole: 'admin',
            action: 'Marked as In Progress',
            reason: 'Electrician assigned',
            timestamp: new Date(now.getTime() - 15 * 60 * 60 * 1000)
          },
          {
            userId: 'je003',
            userName: 'Amit Patel',
            userRole: 'admin',
            action: 'Marked as Resolved',
            reason: 'Street light repaired and tested',
            timestamp: new Date(now.getTime() - 2 * 60 * 60 * 1000)
          }
        ],
        statusHistory: [
          {
            previousStatus: 'pending',
            newStatus: 'in-progress',
            changedBy: 'Amit Patel',
            changedByrole: 'admin',
            reason: 'Electrician assigned',
            timestamp: new Date(now.getTime() - 15 * 60 * 60 * 1000)
          },
          {
            previousStatus: 'in-progress',
            newStatus: 'resolved',
            changedBy: 'Amit Patel',
            changedByrole: 'admin',
            reason: 'Street light repaired and tested',
            timestamp: new Date(now.getTime() - 2 * 60 * 60 * 1000)
          }
        ]
      },

      // 9. Multiple Department Tickets
      {
        title: 'Sewage Overflow on Street',
        description: 'Sewage overflowing from manhole causing health hazard and bad smell.',
        category: 'garbage',
        department: 'sanitation',
        location: {
          type: 'Point',
          coordinates: [76.2015, 20.8845]
        },
        address: 'Nehru Nagar, Malkapur',
        severity: 4,
        frequency: 1,
        priorityScore: 5,
        status: 'assigned',
        currentLevel: 'admin',
        slaDeadline: new Date(now.getTime() + 18 * 60 * 60 * 1000),
        escalationDeadline: new Date(now.getTime() + 42 * 60 * 60 * 1000),
        citizenId: 'citizen009',
        citizenName: 'Meena Joshi',
        citizenEmail: 'meena.joshi@example.com',
        images: [],
        handledBy: [
          {
            userId: 'citizen009',
            userName: 'Meena Joshi',
            userRole: 'citizen',
            action: 'Ticket created',
            reason: 'Sewage overflow',
            timestamp: new Date(now.getTime() - 8 * 60 * 60 * 1000)
          },
          {
            userId: 'je004',
            userName: 'Sunita Verma',
            userRole: 'admin',
            action: 'Marked as Assigned',
            reason: 'Sanitation team assigned',
            timestamp: new Date(now.getTime() - 4 * 60 * 60 * 1000)
          }
        ]
      },

      // 10. Finance Department Ticket
      {
        title: 'Property Tax Payment Issue',
        description: 'Unable to pay property tax online. System showing error for past 3 days.',
        category: 'other',
        department: 'finance',
        location: {
          type: 'Point',
          coordinates: [76.2005, 20.8835]
        },
        address: 'Municipal Office, Malkapur',
        severity: 2,
        frequency: 1,
        priorityScore: 3,
        status: 'pending',
        currentLevel: 'admin',
        slaDeadline: new Date(now.getTime() + 36 * 60 * 60 * 1000),
        escalationDeadline: new Date(now.getTime() + 44 * 60 * 60 * 1000),
        citizenId: 'citizen010',
        citizenName: 'Kiran Deshmukh',
        citizenEmail: 'kiran.deshmukh@example.com',
        images: [],
        handledBy: [{
          userId: 'citizen010',
          userName: 'Kiran Deshmukh',
          userRole: 'citizen',
          action: 'Ticket created',
          reason: 'Online payment system error',
          timestamp: new Date(now.getTime() - 5 * 60 * 60 * 1000)
        }]
      }
    ];

    // Insert sample tickets
    await Grievance.insertMany(sampleTickets);

    console.log('\n✅ Sample data created successfully!');
    console.log('\n📊 SAMPLE DATA SUMMARY:');
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
    console.log('\n🔧 ADMIN LEVEL TICKETS:');
    console.log('   - 2 Pending tickets');
    console.log('   - 1 In Progress ticket');
    console.log('   - 1 Overdue ticket (ready for auto-escalation)');
    console.log('   - 1 Assigned ticket');
    console.log('   - 1 Resolved ticket');
    
    console.log('\n👔 WARD OFFICER LEVEL TICKETS:');
    console.log('   - 1 Auto-escalated ticket (from admin)');
    console.log('   - 1 Critical manual escalation');
    
    console.log('\n🏛️ COMMISSIONER LEVEL TICKETS:');
    console.log('   - 1 Auto-escalated ticket (from Ward Officer)');
    console.log('   - 1 Critical emergency escalation');
    
    console.log('\n📋 BY DEPARTMENT:');
    console.log('   - Water: 2 tickets');
    console.log('   - Roads: 2 tickets');
    console.log('   - Electricity: 3 tickets');
    console.log('   - Sanitation: 2 tickets');
    console.log('   - Finance: 1 ticket');
    
    console.log('\n🚨 ESCALATION SCENARIOS:');
    console.log('   - Auto-escalated (SLA breach): 2 tickets');
    console.log('   - Manual critical escalation: 2 tickets');
    console.log('   - Ready for auto-escalation: 1 ticket');
    
    console.log('\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
    console.log('\n🎯 TEST SCENARIOS:');
    console.log('\n1. Login as JE (Water):');
    console.log('   Email: je.water@municipal.com');
    console.log('   Should see: 1 pending water ticket');
    
    console.log('\n2. Login as Ward Officer:');
    console.log('   Email: ward.officer@municipal.com');
    console.log('   Should see: 2 escalated tickets (1 auto, 1 critical)');
    
    console.log('\n3. Login as Commissioner:');
    console.log('   Email: commissioner@municipal.com');
    console.log('   Should see: 2 tickets with red alert badges');
    
    console.log('\n4. Test Auto-Escalation:');
    console.log('   Run: curl -X POST http://localhost:3000/api/grievances/check-escalations');
    console.log('   Should escalate 1 overdue ticket from admin to Ward Officer');
    
    console.log('\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');

    process.exit(0);
  } catch (error) {
    console.error('❌ Error seeding sample data:', error);
    process.exit(1);
  }
};

seedMunicipalSampleData();
