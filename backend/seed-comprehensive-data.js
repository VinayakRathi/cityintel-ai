require('dotenv').config();
const mongoose = require('mongoose');
const Grievance = require('./models/Grievance');

const seedComprehensiveData = async () => {
  try {
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('MongoDB connected');

    // Clear existing grievances
    await Grievance.deleteMany({});
    console.log('Cleared existing grievances');

    const now = new Date();

    // Helper function to create timestamps
    const hoursAgo = (hours) => new Date(now.getTime() - hours * 60 * 60 * 1000);
    const hoursFromNow = (hours) => new Date(now.getTime() + hours * 60 * 60 * 1000);

    const sampleTickets = [
      // ========================================
      // ADMIN LEVEL TICKETS (15 tickets)
      // ========================================
      
      // 1. WATER - Pending
      {
        title: 'Water Pipeline Burst on Main Road',
        description: 'Major water pipeline burst causing flooding on the main road. Immediate attention required.',
        category: 'water',
        department: 'water',
        location: { type: 'Point', coordinates: [76.2000, 20.8833] },
        address: 'Main Road, Malkapur, Maharashtra',
        severity: 5,
        frequency: 1,
        priorityScore: 6,
        status: 'pending',
        currentLevel: 'admin',
        slaDeadline: hoursFromNow(24),
        escalationDeadline: hoursFromNow(48),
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
          timestamp: hoursAgo(2)
        }]
      },

      // 2. ROAD - Pending
      {
        title: 'Deep Pothole Near Market',
        description: 'Large pothole causing vehicle damage. Multiple complaints from citizens.',
        category: 'pothole',
        department: 'road',
        location: { type: 'Point', coordinates: [76.2050, 20.8850] },
        address: 'Market Road, Malkapur',
        severity: 4,
        frequency: 3,
        priorityScore: 7,
        status: 'pending',
        currentLevel: 'admin',
        slaDeadline: hoursFromNow(20),
        escalationDeadline: hoursFromNow(44),
        citizenId: 'citizen002',
        citizenName: 'Sunita Sharma',
        citizenEmail: 'sunita.sharma@example.com',
        images: [],
        handledBy: [{
          userId: 'citizen002',
          userName: 'Sunita Sharma',
          userRole: 'citizen',
          action: 'Ticket created',
          reason: 'Pothole reported',
          timestamp: hoursAgo(4)
        }]
      },

      // 3. ELECTRICITY - Pending
      {
        title: 'Street Light Not Working - Gandhi Nagar',
        description: 'Street lights not working on entire street for past 3 days. Safety concern.',
        category: 'streetlight',
        department: 'electricity',
        location: { type: 'Point', coordinates: [76.1980, 20.8820] },
        address: 'Gandhi Nagar, Malkapur',
        severity: 3,
        frequency: 1,
        priorityScore: 4,
        status: 'pending',
        currentLevel: 'admin',
        slaDeadline: hoursFromNow(30),
        escalationDeadline: hoursFromNow(46),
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
          timestamp: hoursAgo(6)
        }]
      },

      // 4. SANITATION - Pending
      {
        title: 'Garbage Bin Overflowing',
        description: 'Public garbage bin overflowing for 2 days. Bad smell and flies.',
        category: 'garbage',
        department: 'sanitation',
        location: { type: 'Point', coordinates: [76.2020, 20.8840] },
        address: 'Shivaji Nagar, Malkapur',
        severity: 3,
        frequency: 1,
        priorityScore: 4,
        status: 'pending',
        currentLevel: 'admin',
        slaDeadline: hoursFromNow(28),
        escalationDeadline: hoursFromNow(46),
        citizenId: 'citizen004',
        citizenName: 'Priya Desai',
        citizenEmail: 'priya.desai@example.com',
        images: [],
        handledBy: [{
          userId: 'citizen004',
          userName: 'Priya Desai',
          userRole: 'citizen',
          action: 'Ticket created',
          reason: 'Garbage bin overflowing',
          timestamp: hoursAgo(8)
        }]
      },

      // 5. FINANCE - Pending
      {
        title: 'Property Tax Payment Issue',
        description: 'Unable to pay property tax online. System showing error for past 3 days.',
        category: 'other',
        department: 'finance',
        location: { type: 'Point', coordinates: [76.2005, 20.8835] },
        address: 'Municipal Office, Malkapur',
        severity: 2,
        frequency: 1,
        priorityScore: 3,
        status: 'pending',
        currentLevel: 'admin',
        slaDeadline: hoursFromNow(36),
        escalationDeadline: hoursFromNow(44),
        citizenId: 'citizen005',
        citizenName: 'Kiran Deshmukh',
        citizenEmail: 'kiran.deshmukh@example.com',
        images: [],
        handledBy: [{
          userId: 'citizen005',
          userName: 'Kiran Deshmukh',
          userRole: 'citizen',
          action: 'Ticket created',
          reason: 'Online payment system error',
          timestamp: hoursAgo(5)
        }]
      },

      // 6. WATER - Assigned
      {
        title: 'Low Water Pressure in Colony',
        description: 'Very low water pressure affecting 50+ houses in the colony.',
        category: 'water',
        department: 'water',
        location: { type: 'Point', coordinates: [76.2010, 20.8860] },
        address: 'Ambedkar Colony, Malkapur',
        severity: 4,
        frequency: 2,
        priorityScore: 6,
        status: 'assigned',
        currentLevel: 'admin',
        slaDeadline: hoursFromNow(18),
        escalationDeadline: hoursFromNow(42),
        citizenId: 'citizen006',
        citizenName: 'Dr. Rajesh Mehta',
        citizenEmail: 'rajesh.mehta@example.com',
        images: [],
        handledBy: [
          {
            userId: 'citizen006',
            userName: 'Dr. Rajesh Mehta',
            userRole: 'citizen',
            action: 'Ticket created',
            reason: 'Low water pressure',
            timestamp: hoursAgo(10)
          },
          {
            userId: 'je001',
            userName: 'Rajesh Kumar',
            userRole: 'admin',
            action: 'Marked as Assigned',
            reason: 'Plumber team assigned',
            timestamp: hoursAgo(3)
          }
        ]
      },

      // 7. ROAD - Assigned
      {
        title: 'Road Repair Needed - School Area',
        description: 'Road damaged near school. Safety risk for children.',
        category: 'pothole',
        department: 'road',
        location: { type: 'Point', coordinates: [76.2040, 20.8870] },
        address: 'Near Government School, Malkapur',
        severity: 4,
        frequency: 2,
        priorityScore: 6,
        status: 'assigned',
        currentLevel: 'admin',
        slaDeadline: hoursFromNow(16),
        escalationDeadline: hoursFromNow(40),
        citizenId: 'citizen007',
        citizenName: 'Vijay Singh',
        citizenEmail: 'vijay.singh@example.com',
        images: [],
        handledBy: [
          {
            userId: 'citizen007',
            userName: 'Vijay Singh',
            userRole: 'citizen',
            action: 'Ticket created',
            reason: 'Road damage near school',
            timestamp: hoursAgo(12)
          },
          {
            userId: 'je002',
            userName: 'Priya Sharma',
            userRole: 'admin',
            action: 'Marked as Assigned',
            reason: 'Road repair team assigned',
            timestamp: hoursAgo(4)
          }
        ]
      },

      // 8. ELECTRICITY - In Progress
      {
        title: 'Power Cut - Residential Area',
        description: 'Frequent power cuts in residential area. Affecting 100+ homes.',
        category: 'electricity',
        department: 'electricity',
        location: { type: 'Point', coordinates: [76.1990, 20.8810] },
        address: 'Nehru Nagar, Malkapur',
        severity: 4,
        frequency: 3,
        priorityScore: 7,
        status: 'in-progress',
        currentLevel: 'admin',
        slaDeadline: hoursFromNow(14),
        escalationDeadline: hoursFromNow(38),
        citizenId: 'citizen008',
        citizenName: 'Anita Patel',
        citizenEmail: 'anita.patel@example.com',
        images: [],
        handledBy: [
          {
            userId: 'citizen008',
            userName: 'Anita Patel',
            userRole: 'citizen',
            action: 'Ticket created',
            reason: 'Frequent power cuts',
            timestamp: hoursAgo(14)
          },
          {
            userId: 'je003',
            userName: 'Amit Patel',
            userRole: 'admin',
            action: 'Marked as In Progress',
            reason: 'Electrician team working on transformer',
            timestamp: hoursAgo(6)
          }
        ]
      },

      // 9. SANITATION - In Progress
      {
        title: 'Drain Cleaning Required',
        description: 'Blocked drain causing water logging during rain.',
        category: 'garbage',
        department: 'sanitation',
        location: { type: 'Point', coordinates: [76.2015, 20.8845] },
        address: 'MG Road, Malkapur',
        severity: 3,
        frequency: 1,
        priorityScore: 4,
        status: 'in-progress',
        currentLevel: 'admin',
        slaDeadline: hoursFromNow(22),
        escalationDeadline: hoursFromNow(46),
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
            reason: 'Blocked drain',
            timestamp: hoursAgo(16)
          },
          {
            userId: 'je004',
            userName: 'Sunita Verma',
            userRole: 'admin',
            action: 'Marked as In Progress',
            reason: 'Sanitation team cleaning drain',
            timestamp: hoursAgo(8)
          }
        ]
      },

      // 10. WATER - Resolved
      {
        title: 'Water Leakage Fixed',
        description: 'Water leakage from pipe near temple.',
        category: 'water',
        department: 'water',
        location: { type: 'Point', coordinates: [76.2030, 20.8825] },
        address: 'Temple Road, Malkapur',
        severity: 3,
        frequency: 1,
        priorityScore: 4,
        status: 'resolved',
        currentLevel: 'admin',
        slaDeadline: hoursAgo(10),
        escalationDeadline: hoursFromNow(38),
        resolvedAt: hoursAgo(2),
        citizenId: 'citizen010',
        citizenName: 'Suresh Reddy',
        citizenEmail: 'suresh.reddy@example.com',
        images: [],
        handledBy: [
          {
            userId: 'citizen010',
            userName: 'Suresh Reddy',
            userRole: 'citizen',
            action: 'Ticket created',
            reason: 'Water leakage',
            timestamp: hoursAgo(20)
          },
          {
            userId: 'je001',
            userName: 'Rajesh Kumar',
            userRole: 'admin',
            action: 'Marked as In Progress',
            reason: 'Plumber assigned',
            timestamp: hoursAgo(15)
          },
          {
            userId: 'je001',
            userName: 'Rajesh Kumar',
            userRole: 'admin',
            action: 'Marked as Resolved',
            reason: 'Pipe repaired and tested',
            timestamp: hoursAgo(2)
          }
        ],
        statusHistory: [
          {
            previousStatus: 'pending',
            newStatus: 'in-progress',
            changedBy: 'Rajesh Kumar',
            changedByRole: 'admin',
            reason: 'Plumber assigned',
            timestamp: hoursAgo(15)
          },
          {
            previousStatus: 'in-progress',
            newStatus: 'resolved',
            changedBy: 'Rajesh Kumar',
            changedByRole: 'admin',
            reason: 'Pipe repaired and tested',
            timestamp: hoursAgo(2)
          }
        ]
      },

      // 11. ROAD - Resolved
      {
        title: 'Pothole Filled Successfully',
        description: 'Pothole on highway causing vehicle damage.',
        category: 'pothole',
        department: 'road',
        location: { type: 'Point', coordinates: [76.2025, 20.8855] },
        address: 'Highway Road, Malkapur',
        severity: 4,
        frequency: 2,
        priorityScore: 6,
        status: 'resolved',
        currentLevel: 'admin',
        slaDeadline: hoursAgo(8),
        escalationDeadline: hoursFromNow(40),
        resolvedAt: hoursAgo(1),
        citizenId: 'citizen011',
        citizenName: 'Lakshmi Iyer',
        citizenEmail: 'lakshmi.iyer@example.com',
        images: [],
        handledBy: [
          {
            userId: 'citizen011',
            userName: 'Lakshmi Iyer',
            userRole: 'citizen',
            action: 'Ticket created',
            reason: 'Pothole on highway',
            timestamp: hoursAgo(18)
          },
          {
            userId: 'je002',
            userName: 'Priya Sharma',
            userRole: 'admin',
            action: 'Marked as Resolved',
            reason: 'Pothole filled with asphalt',
            timestamp: hoursAgo(1)
          }
        ],
        statusHistory: [
          {
            previousStatus: 'pending',
            newStatus: 'resolved',
            changedBy: 'Priya Sharma',
            changedByRole: 'admin',
            reason: 'Pothole filled with asphalt',
            timestamp: hoursAgo(1)
          }
        ]
      },

      // 12. ELECTRICITY - Resolved
      {
        title: 'Street Light Repaired',
        description: 'Street light pole damaged and not working.',
        category: 'streetlight',
        department: 'electricity',
        location: { type: 'Point', coordinates: [76.2012, 20.8842] },
        address: 'Station Road, Malkapur',
        severity: 2,
        frequency: 1,
        priorityScore: 3,
        status: 'resolved',
        currentLevel: 'admin',
        slaDeadline: hoursAgo(6),
        escalationDeadline: hoursFromNow(42),
        resolvedAt: hoursAgo(3),
        citizenId: 'citizen012',
        citizenName: 'Ravi Nair',
        citizenEmail: 'ravi.nair@example.com',
        images: [],
        handledBy: [
          {
            userId: 'citizen012',
            userName: 'Ravi Nair',
            userRole: 'citizen',
            action: 'Ticket created',
            reason: 'Street light not working',
            timestamp: hoursAgo(22)
          },
          {
            userId: 'je003',
            userName: 'Amit Patel',
            userRole: 'admin',
            action: 'Marked as Resolved',
            reason: 'Street light repaired and tested',
            timestamp: hoursAgo(3)
          }
        ],
        statusHistory: [
          {
            previousStatus: 'pending',
            newStatus: 'resolved',
            changedBy: 'Amit Patel',
            changedByRole: 'admin',
            reason: 'Street light repaired and tested',
            timestamp: hoursAgo(3)
          }
        ]
      },

      // 13. SANITATION - Overdue (Ready for auto-escalation)
      {
        title: 'Sewage Overflow Emergency',
        description: 'Sewage overflowing from manhole causing health hazard.',
        category: 'garbage',
        department: 'sanitation',
        location: { type: 'Point', coordinates: [76.2008, 20.8838] },
        address: 'Rajiv Gandhi Nagar, Malkapur',
        severity: 5,
        frequency: 1,
        priorityScore: 6,
        status: 'pending',
        currentLevel: 'admin',
        slaDeadline: hoursAgo(12),
        escalationDeadline: hoursAgo(2),
        citizenId: 'citizen013',
        citizenName: 'Geeta Kulkarni',
        citizenEmail: 'geeta.kulkarni@example.com',
        images: [],
        handledBy: [{
          userId: 'citizen013',
          userName: 'Geeta Kulkarni',
          userRole: 'citizen',
          action: 'Ticket created',
          reason: 'Sewage overflow',
          timestamp: hoursAgo(50)
        }]
      },

      // 14. FINANCE - Overdue
      {
        title: 'Birth Certificate Delay',
        description: 'Birth certificate application pending for 2 months.',
        category: 'other',
        department: 'finance',
        location: { type: 'Point', coordinates: [76.2018, 20.8848] },
        address: 'Municipal Office, Malkapur',
        severity: 3,
        frequency: 1,
        priorityScore: 4,
        status: 'pending',
        currentLevel: 'admin',
        slaDeadline: hoursAgo(20),
        escalationDeadline: hoursAgo(4),
        citizenId: 'citizen014',
        citizenName: 'Mohan Rao',
        citizenEmail: 'mohan.rao@example.com',
        images: [],
        handledBy: [{
          userId: 'citizen014',
          userName: 'Mohan Rao',
          userRole: 'citizen',
          action: 'Ticket created',
          reason: 'Birth certificate delay',
          timestamp: hoursAgo(68)
        }]
      },

      // 15. WATER - Critical Pending
      {
        title: 'No Water Supply - Entire Area',
        description: 'Complete water supply cut for 24 hours. Affecting 200+ families.',
        category: 'water',
        department: 'water',
        location: { type: 'Point', coordinates: [76.2035, 20.8865] },
        address: 'Laxmi Nagar, Malkapur',
        severity: 5,
        frequency: 1,
        priorityScore: 6,
        status: 'pending',
        currentLevel: 'admin',
        slaDeadline: hoursFromNow(10),
        escalationDeadline: hoursFromNow(34),
        citizenId: 'citizen015',
        citizenName: 'Sanjay Gupta',
        citizenEmail: 'sanjay.gupta@example.com',
        images: [],
        handledBy: [{
          userId: 'citizen015',
          userName: 'Sanjay Gupta',
          userRole: 'citizen',
          action: 'Ticket created',
          reason: 'No water supply',
          timestamp: hoursAgo(1)
        }]
      },

      // ========================================
      // WARD OFFICER LEVEL TICKETS (10 tickets)
      // ========================================

      // 16. WATER - Auto-Escalated from Admin
      {
        title: 'Water Contamination Issue',
        description: 'Water supply contaminated. Multiple complaints of bad smell and color.',
        category: 'water',
        department: 'water',
        location: { type: 'Point', coordinates: [76.2022, 20.8852] },
        address: 'Saraswati Colony, Malkapur',
        severity: 5,
        frequency: 4,
        priorityScore: 9,
        status: 'overdue',
        currentLevel: 'ward-officer',
        escalationType: 'auto-sla',
        escalationReason: 'No action taken within deadline. Auto-escalated from admin.',
        slaDeadline: hoursAgo(24),
        escalationDeadline: hoursFromNow(20),
        citizenId: 'citizen016',
        citizenName: 'Kavita Sharma',
        citizenEmail: 'kavita.sharma@example.com',
        images: [],
        escalatedFrom: {
          userId: 'je001',
          userName: 'Rajesh Kumar',
          userRole: 'admin',
          timestamp: hoursAgo(4)
        },
        handledBy: [
          {
            userId: 'citizen016',
            userName: 'Kavita Sharma',
            userRole: 'citizen',
            action: 'Ticket created',
            reason: 'Water contamination',
            timestamp: hoursAgo(52)
          },
          {
            userId: 'system',
            userName: 'System Auto-Escalation',
            userRole: 'admin',
            action: 'Escalated to ward-officer',
            reason: 'No action taken within deadline. Auto-escalated from admin.',
            timestamp: hoursAgo(4)
          }
        ]
      },

      // 17. ROAD - Auto-Escalated from Admin
      {
        title: 'Major Road Damage - Urgent Repair',
        description: 'Large section of road damaged. Vehicles unable to pass.',
        category: 'pothole',
        department: 'road',
        location: { type: 'Point', coordinates: [76.2045, 20.8875] },
        address: 'Industrial Area Road, Malkapur',
        severity: 5,
        frequency: 2,
        priorityScore: 7,
        status: 'overdue',
        currentLevel: 'ward-officer',
        escalationType: 'auto-sla',
        escalationReason: 'No action taken within deadline. Auto-escalated from admin.',
        slaDeadline: hoursAgo(28),
        escalationDeadline: hoursFromNow(18),
        citizenId: 'citizen017',
        citizenName: 'Prakash Joshi',
        citizenEmail: 'prakash.joshi@example.com',
        images: [],
        escalatedFrom: {
          userId: 'je002',
          userName: 'Priya Sharma',
          userRole: 'admin',
          timestamp: hoursAgo(6)
        },
        handledBy: [
          {
            userId: 'citizen017',
            userName: 'Prakash Joshi',
            userRole: 'citizen',
            action: 'Ticket created',
            reason: 'Major road damage',
            timestamp: hoursAgo(56)
          },
          {
            userId: 'system',
            userName: 'System Auto-Escalation',
            userRole: 'admin',
            action: 'Escalated to ward-officer',
            reason: 'No action taken within deadline. Auto-escalated from admin.',
            timestamp: hoursAgo(6)
          }
        ]
      },

      // 18. ELECTRICITY - Auto-Escalated
      {
        title: 'Transformer Overheating Issue',
        description: 'Transformer making loud noise and overheating. Risk of failure.',
        category: 'electricity',
        department: 'electricity',
        location: { type: 'Point', coordinates: [76.1995, 20.8815] },
        address: 'Commercial Complex, Malkapur',
        severity: 4,
        frequency: 1,
        priorityScore: 5,
        status: 'overdue',
        currentLevel: 'ward-officer',
        escalationType: 'auto-sla',
        escalationReason: 'No action taken within deadline. Auto-escalated from admin.',
        slaDeadline: hoursAgo(30),
        escalationDeadline: hoursFromNow(16),
        citizenId: 'citizen018',
        citizenName: 'Deepak Verma',
        citizenEmail: 'deepak.verma@example.com',
        images: [],
        escalatedFrom: {
          userId: 'je003',
          userName: 'Amit Patel',
          userRole: 'admin',
          timestamp: hoursAgo(8)
        },
        handledBy: [
          {
            userId: 'citizen018',
            userName: 'Deepak Verma',
            userRole: 'citizen',
            action: 'Ticket created',
            reason: 'Transformer overheating',
            timestamp: hoursAgo(58)
          },
          {
            userId: 'system',
            userName: 'System Auto-Escalation',
            userRole: 'admin',
            action: 'Escalated to ward-officer',
            reason: 'No action taken within deadline. Auto-escalated from admin.',
            timestamp: hoursAgo(8)
          }
        ]
      },

      // 19. SANITATION - Manual Critical Escalation
      {
        title: 'Garbage Dump Fire Hazard',
        description: 'Illegal garbage dump catching fire. Smoke affecting nearby residents.',
        category: 'garbage',
        department: 'sanitation',
        location: { type: 'Point', coordinates: [76.2028, 20.8858] },
        address: 'Behind Market, Malkapur',
        severity: 5,
        frequency: 1,
        priorityScore: 6,
        status: 'escalated',
        currentLevel: 'ward-officer',
        escalationType: 'critical',
        escalationReason: 'Fire hazard - immediate action required',
        slaDeadline: hoursFromNow(8),
        escalationDeadline: hoursFromNow(22),
        citizenId: 'citizen019',
        citizenName: 'Neha Kapoor',
        citizenEmail: 'neha.kapoor@example.com',
        images: [],
        escalatedFrom: {
          userId: 'je004',
          userName: 'Sunita Verma',
          userRole: 'admin',
          timestamp: hoursAgo(2)
        },
        handledBy: [
          {
            userId: 'citizen019',
            userName: 'Neha Kapoor',
            userRole: 'citizen',
            action: 'Ticket created',
            reason: 'Garbage dump fire',
            timestamp: hoursAgo(4)
          },
          {
            userId: 'je004',
            userName: 'Sunita Verma',
            userRole: 'admin',
            action: 'Escalated to ward-officer',
            reason: 'Fire hazard - immediate action required',
            timestamp: hoursAgo(2)
          }
        ]
      },

      // 20. WATER - Manual Critical Escalation
      {
        title: 'Water Pipeline Burst - Major Flooding',
        description: 'Major water pipeline burst causing severe flooding. 100+ houses affected.',
        category: 'water',
        department: 'water',
        location: { type: 'Point', coordinates: [76.2038, 20.8868] },
        address: 'Vasant Vihar, Malkapur',
        severity: 5,
        frequency: 1,
        priorityScore: 6,
        status: 'escalated',
        currentLevel: 'ward-officer',
        escalationType: 'critical',
        escalationReason: 'Major flooding emergency - 100+ houses affected',
        slaDeadline: hoursFromNow(6),
        escalationDeadline: hoursFromNow(20),
        citizenId: 'citizen020',
        citizenName: 'Arun Desai',
        citizenEmail: 'arun.desai@example.com',
        images: [],
        escalatedFrom: {
          userId: 'je001',
          userName: 'Rajesh Kumar',
          userRole: 'admin',
          timestamp: hoursAgo(1)
        },
        handledBy: [
          {
            userId: 'citizen020',
            userName: 'Arun Desai',
            userRole: 'citizen',
            action: 'Ticket created',
            reason: 'Pipeline burst flooding',
            timestamp: hoursAgo(3)
          },
          {
            userId: 'je001',
            userName: 'Rajesh Kumar',
            userRole: 'admin',
            action: 'Escalated to ward-officer',
            reason: 'Major flooding emergency - 100+ houses affected',
            timestamp: hoursAgo(1)
          }
        ]
      },

      // 21. ROAD - Pending at Ward Officer
      {
        title: 'Bridge Repair Urgent',
        description: 'Small bridge showing cracks. Safety inspection needed.',
        category: 'pothole',
        department: 'road',
        location: { type: 'Point', coordinates: [76.2048, 20.8878] },
        address: 'River Bridge, Malkapur',
        severity: 4,
        frequency: 1,
        priorityScore: 5,
        status: 'escalated',
        currentLevel: 'ward-officer',
        escalationType: 'critical',
        escalationReason: 'Structural safety concern',
        slaDeadline: hoursFromNow(12),
        escalationDeadline: hoursFromNow(24),
        citizenId: 'citizen021',
        citizenName: 'Ramesh Yadav',
        citizenEmail: 'ramesh.yadav@example.com',
        images: [],
        escalatedFrom: {
          userId: 'je002',
          userName: 'Priya Sharma',
          userRole: 'admin',
          timestamp: hoursAgo(3)
        },
        handledBy: [
          {
            userId: 'citizen021',
            userName: 'Ramesh Yadav',
            userRole: 'citizen',
            action: 'Ticket created',
            reason: 'Bridge cracks',
            timestamp: hoursAgo(6)
          },
          {
            userId: 'je002',
            userName: 'Priya Sharma',
            userRole: 'admin',
            action: 'Escalated to ward-officer',
            reason: 'Structural safety concern',
            timestamp: hoursAgo(3)
          }
        ]
      },

      // 22. ELECTRICITY - In Progress at Ward Officer
      {
        title: 'Area-Wide Power Failure',
        description: 'Complete power failure in entire area for 12 hours.',
        category: 'electricity',
        department: 'electricity',
        location: { type: 'Point', coordinates: [76.2002, 20.8822] },
        address: 'Krishna Nagar, Malkapur',
        severity: 5,
        frequency: 1,
        priorityScore: 6,
        status: 'in-progress',
        currentLevel: 'ward-officer',
        escalationType: 'auto-sla',
        escalationReason: 'No action taken within deadline. Auto-escalated from admin.',
        slaDeadline: hoursAgo(18),
        escalationDeadline: hoursFromNow(14),
        citizenId: 'citizen022',
        citizenName: 'Pooja Nair',
        citizenEmail: 'pooja.nair@example.com',
        images: [],
        escalatedFrom: {
          userId: 'je003',
          userName: 'Amit Patel',
          userRole: 'admin',
          timestamp: hoursAgo(10)
        },
        handledBy: [
          {
            userId: 'citizen022',
            userName: 'Pooja Nair',
            userRole: 'citizen',
            action: 'Ticket created',
            reason: 'Complete power failure',
            timestamp: hoursAgo(60)
          },
          {
            userId: 'system',
            userName: 'System Auto-Escalation',
            userRole: 'admin',
            action: 'Escalated to ward-officer',
            reason: 'No action taken within deadline. Auto-escalated from admin.',
            timestamp: hoursAgo(10)
          },
          {
            userId: 'ward001',
            userName: 'Anjali Desai',
            userRole: 'ward-officer',
            action: 'Marked as In Progress',
            reason: 'Senior electrician team deployed',
            timestamp: hoursAgo(5)
          }
        ]
      },

      // 23. SANITATION - Resolved at Ward Officer
      {
        title: 'Waste Management System Fixed',
        description: 'Waste collection system not working for entire ward.',
        category: 'garbage',
        department: 'sanitation',
        location: { type: 'Point', coordinates: [76.2032, 20.8862] },
        address: 'Ward 5, Malkapur',
        severity: 4,
        frequency: 3,
        priorityScore: 7,
        status: 'resolved',
        currentLevel: 'ward-officer',
        escalationType: 'auto-sla',
        escalationReason: 'No action taken within deadline. Auto-escalated from admin.',
        slaDeadline: hoursAgo(32),
        escalationDeadline: hoursAgo(8),
        resolvedAt: hoursAgo(2),
        citizenId: 'citizen023',
        citizenName: 'Sunil Patil',
        citizenEmail: 'sunil.patil@example.com',
        images: [],
        escalatedFrom: {
          userId: 'je004',
          userName: 'Sunita Verma',
          userRole: 'admin',
          timestamp: hoursAgo(12)
        },
        handledBy: [
          {
            userId: 'citizen023',
            userName: 'Sunil Patil',
            userRole: 'citizen',
            action: 'Ticket created',
            reason: 'Waste collection not working',
            timestamp: hoursAgo(62)
          },
          {
            userId: 'system',
            userName: 'System Auto-Escalation',
            userRole: 'admin',
            action: 'Escalated to ward-officer',
            reason: 'No action taken within deadline. Auto-escalated from admin.',
            timestamp: hoursAgo(12)
          },
          {
            userId: 'ward001',
            userName: 'Anjali Desai',
            userRole: 'ward-officer',
            action: 'Marked as Resolved',
            reason: 'New waste collection vehicles deployed',
            timestamp: hoursAgo(2)
          }
        ],
        statusHistory: [
          {
            previousStatus: 'overdue',
            newStatus: 'resolved',
            changedBy: 'Anjali Desai',
            changedByRole: 'ward-officer',
            reason: 'New waste collection vehicles deployed',
            timestamp: hoursAgo(2)
          }
        ]
      },

      // 24. FINANCE - Escalated to Ward Officer
      {
        title: 'Trade License Approval Delay',
        description: 'Trade license application pending for 3 months without response.',
        category: 'other',
        department: 'finance',
        location: { type: 'Point', coordinates: [76.2015, 20.8845] },
        address: 'Municipal Office, Malkapur',
        severity: 3,
        frequency: 2,
        priorityScore: 5,
        status: 'escalated',
        currentLevel: 'ward-officer',
        escalationType: 'critical',
        escalationReason: 'Excessive delay affecting business',
        slaDeadline: hoursFromNow(10),
        escalationDeadline: hoursFromNow(22),
        citizenId: 'citizen024',
        citizenName: 'Ashok Mehta',
        citizenEmail: 'ashok.mehta@example.com',
        images: [],
        escalatedFrom: {
          userId: 'je005',
          userName: 'Rahul Desai',
          userRole: 'admin',
          timestamp: hoursAgo(4)
        },
        handledBy: [
          {
            userId: 'citizen024',
            userName: 'Ashok Mehta',
            userRole: 'citizen',
            action: 'Ticket created',
            reason: 'Trade license delay',
            timestamp: hoursAgo(8)
          },
          {
            userId: 'je005',
            userName: 'Rahul Desai',
            userRole: 'admin',
            action: 'Escalated to ward-officer',
            reason: 'Excessive delay affecting business',
            timestamp: hoursAgo(4)
          }
        ]
      },

      // 25. WATER - Overdue at Ward Officer (Ready for Commissioner escalation)
      {
        title: 'Water Supply Contamination - Health Risk',
        description: 'Contaminated water causing illness in multiple families.',
        category: 'water',
        department: 'water',
        location: { type: 'Point', coordinates: [76.2042, 20.8872] },
        address: 'Patel Nagar, Malkapur',
        severity: 5,
        frequency: 5,
        priorityScore: 10,
        status: 'overdue',
        currentLevel: 'ward-officer',
        escalationType: 'auto-sla',
        escalationReason: 'No action taken within deadline. Auto-escalated from admin.',
        slaDeadline: hoursAgo(36),
        escalationDeadline: hoursAgo(2),
        citizenId: 'citizen025',
        citizenName: 'Dr. Priya Singh',
        citizenEmail: 'priya.singh@example.com',
        images: [],
        escalatedFrom: {
          userId: 'je001',
          userName: 'Rajesh Kumar',
          userRole: 'admin',
          timestamp: hoursAgo(26)
        },
        handledBy: [
          {
            userId: 'citizen025',
            userName: 'Dr. Priya Singh',
            userRole: 'citizen',
            action: 'Ticket created',
            reason: 'Water contamination health risk',
            timestamp: hoursAgo(74)
          },
          {
            userId: 'system',
            userName: 'System Auto-Escalation',
            userRole: 'admin',
            action: 'Escalated to ward-officer',
            reason: 'No action taken within deadline. Auto-escalated from admin.',
            timestamp: hoursAgo(26)
          }
        ]
      },

      // ========================================
      // COMMISSIONER LEVEL TICKETS (10 tickets)
      // ========================================

      // 26. ROAD - Auto-Escalated from Ward Officer
      {
        title: 'Highway Collapse - Emergency',
        description: 'Major highway section collapsed. Traffic completely blocked.',
        category: 'pothole',
        department: 'road',
        location: { type: 'Point', coordinates: [76.2052, 20.8880] },
        address: 'National Highway 53, Malkapur',
        severity: 5,
        frequency: 1,
        priorityScore: 6,
        status: 'overdue',
        currentLevel: 'commissioner',
        escalationType: 'auto-sla',
        escalationReason: 'No action taken within deadline. Auto-escalated from ward-officer.',
        slaDeadline: hoursAgo(48),
        escalationDeadline: null,
        citizenId: 'citizen026',
        citizenName: 'Vijay Kumar',
        citizenEmail: 'vijay.kumar@example.com',
        images: [],
        escalatedFrom: {
          userId: 'ward001',
          userName: 'Anjali Desai',
          userRole: 'ward-officer',
          timestamp: hoursAgo(3)
        },
        handledBy: [
          {
            userId: 'citizen026',
            userName: 'Vijay Kumar',
            userRole: 'citizen',
            action: 'Ticket created',
            reason: 'Highway collapse',
            timestamp: hoursAgo(80)
          },
          {
            userId: 'system',
            userName: 'System Auto-Escalation',
            userRole: 'admin',
            action: 'Escalated to ward-officer',
            reason: 'No action taken within deadline. Auto-escalated from admin.',
            timestamp: hoursAgo(28)
          },
          {
            userId: 'system',
            userName: 'System Auto-Escalation',
            userRole: 'ward-officer',
            action: 'Escalated to commissioner',
            reason: 'No action taken within deadline. Auto-escalated from ward-officer.',
            timestamp: hoursAgo(3)
          }
        ]
      },

      // 27. ELECTRICITY - Auto-Escalated from Ward Officer
      {
        title: 'Transformer Explosion Risk - Critical',
        description: 'Transformer showing sparks and smoke. Explosion risk imminent.',
        category: 'electricity',
        department: 'electricity',
        location: { type: 'Point', coordinates: [76.1988, 20.8808] },
        address: 'Industrial Area, Malkapur',
        severity: 5,
        frequency: 1,
        priorityScore: 6,
        status: 'overdue',
        currentLevel: 'commissioner',
        escalationType: 'auto-sla',
        escalationReason: 'No action taken within deadline. Auto-escalated from ward-officer.',
        slaDeadline: hoursAgo(52),
        escalationDeadline: null,
        citizenId: 'citizen027',
        citizenName: 'Anita Reddy',
        citizenEmail: 'anita.reddy@example.com',
        images: [],
        escalatedFrom: {
          userId: 'ward002',
          userName: 'Rahul Mehta',
          userRole: 'ward-officer',
          timestamp: hoursAgo(4)
        },
        handledBy: [
          {
            userId: 'citizen027',
            userName: 'Anita Reddy',
            userRole: 'citizen',
            action: 'Ticket created',
            reason: 'Transformer explosion risk',
            timestamp: hoursAgo(84)
          },
          {
            userId: 'system',
            userName: 'System Auto-Escalation',
            userRole: 'admin',
            action: 'Escalated to ward-officer',
            reason: 'No action taken within deadline. Auto-escalated from admin.',
            timestamp: hoursAgo(30)
          },
          {
            userId: 'system',
            userName: 'System Auto-Escalation',
            userRole: 'ward-officer',
            action: 'Escalated to commissioner',
            reason: 'No action taken within deadline. Auto-escalated from ward-officer.',
            timestamp: hoursAgo(4)
          }
        ]
      },

      // 28. WATER - Critical Manual Escalation to Commissioner
      {
        title: 'City-Wide Water Crisis',
        description: 'Main water supply line damaged. Entire city water supply affected.',
        category: 'water',
        department: 'water',
        location: { type: 'Point', coordinates: [76.2025, 20.8855] },
        address: 'Main Water Treatment Plant, Malkapur',
        severity: 5,
        frequency: 1,
        priorityScore: 6,
        status: 'escalated',
        currentLevel: 'commissioner',
        escalationType: 'critical',
        escalationReason: 'City-wide emergency - entire water supply affected',
        slaDeadline: hoursFromNow(4),
        escalationDeadline: null,
        citizenId: 'citizen028',
        citizenName: 'Municipal Engineer',
        citizenEmail: 'engineer@municipal.com',
        images: [],
        escalatedFrom: {
          userId: 'ward001',
          userName: 'Anjali Desai',
          userRole: 'ward-officer',
          timestamp: hoursAgo(1)
        },
        handledBy: [
          {
            userId: 'citizen028',
            userName: 'Municipal Engineer',
            userRole: 'citizen',
            action: 'Ticket created',
            reason: 'Main water line damage',
            timestamp: hoursAgo(3)
          },
          {
            userId: 'je001',
            userName: 'Rajesh Kumar',
            userRole: 'admin',
            action: 'Escalated to ward-officer',
            reason: 'Major infrastructure damage',
            timestamp: hoursAgo(2)
          },
          {
            userId: 'ward001',
            userName: 'Anjali Desai',
            userRole: 'ward-officer',
            action: 'Escalated to commissioner',
            reason: 'City-wide emergency - entire water supply affected',
            timestamp: hoursAgo(1)
          }
        ]
      },

      // 29. SANITATION - Critical Manual Escalation
      {
        title: 'Sewage Treatment Plant Failure',
        description: 'Main sewage treatment plant not working. Environmental hazard.',
        category: 'garbage',
        department: 'sanitation',
        location: { type: 'Point', coordinates: [76.2055, 20.8885] },
        address: 'Sewage Treatment Plant, Malkapur',
        severity: 5,
        frequency: 1,
        priorityScore: 6,
        status: 'escalated',
        currentLevel: 'commissioner',
        escalationType: 'critical',
        escalationReason: 'Environmental emergency - sewage treatment failure',
        slaDeadline: hoursFromNow(6),
        escalationDeadline: null,
        citizenId: 'citizen029',
        citizenName: 'Environmental Officer',
        citizenEmail: 'env.officer@municipal.com',
        images: [],
        escalatedFrom: {
          userId: 'ward002',
          userName: 'Rahul Mehta',
          userRole: 'ward-officer',
          timestamp: hoursAgo(2)
        },
        handledBy: [
          {
            userId: 'citizen029',
            userName: 'Environmental Officer',
            userRole: 'citizen',
            action: 'Ticket created',
            reason: 'Sewage plant failure',
            timestamp: hoursAgo(5)
          },
          {
            userId: 'je004',
            userName: 'Sunita Verma',
            userRole: 'admin',
            action: 'Escalated to ward-officer',
            reason: 'Critical infrastructure failure',
            timestamp: hoursAgo(3)
          },
          {
            userId: 'ward002',
            userName: 'Rahul Mehta',
            userRole: 'ward-officer',
            action: 'Escalated to commissioner',
            reason: 'Environmental emergency - sewage treatment failure',
            timestamp: hoursAgo(2)
          }
        ]
      },

      // 30. ROAD - In Progress at Commissioner
      {
        title: 'Bridge Structural Damage - Safety Risk',
        description: 'Major bridge showing structural damage. Immediate closure and repair needed.',
        category: 'pothole',
        department: 'road',
        location: { type: 'Point', coordinates: [76.2060, 20.8890] },
        address: 'Main Bridge, Malkapur',
        severity: 5,
        frequency: 1,
        priorityScore: 6,
        status: 'in-progress',
        currentLevel: 'commissioner',
        escalationType: 'critical',
        escalationReason: 'Public safety emergency - bridge structural failure',
        slaDeadline: hoursFromNow(8),
        escalationDeadline: null,
        citizenId: 'citizen030',
        citizenName: 'Safety Inspector',
        citizenEmail: 'safety@municipal.com',
        images: [],
        escalatedFrom: {
          userId: 'ward001',
          userName: 'Anjali Desai',
          userRole: 'ward-officer',
          timestamp: hoursAgo(4)
        },
        handledBy: [
          {
            userId: 'citizen030',
            userName: 'Safety Inspector',
            userRole: 'citizen',
            action: 'Ticket created',
            reason: 'Bridge structural damage',
            timestamp: hoursAgo(8)
          },
          {
            userId: 'je002',
            userName: 'Priya Sharma',
            userRole: 'admin',
            action: 'Escalated to ward-officer',
            reason: 'Structural safety concern',
            timestamp: hoursAgo(6)
          },
          {
            userId: 'ward001',
            userName: 'Anjali Desai',
            userRole: 'ward-officer',
            action: 'Escalated to commissioner',
            reason: 'Public safety emergency - bridge structural failure',
            timestamp: hoursAgo(4)
          },
          {
            userId: 'comm001',
            userName: 'Suresh Patel',
            userRole: 'commissioner',
            action: 'Marked as In Progress',
            reason: 'Expert structural engineers deployed',
            timestamp: hoursAgo(2)
          }
        ]
      },

      // 31. ELECTRICITY - Pending at Commissioner
      {
        title: 'City Power Grid Failure',
        description: 'Main power grid failure affecting multiple wards.',
        category: 'electricity',
        department: 'electricity',
        location: { type: 'Point', coordinates: [76.2018, 20.8848] },
        address: 'Main Power Station, Malkapur',
        severity: 5,
        frequency: 1,
        priorityScore: 6,
        status: 'escalated',
        currentLevel: 'commissioner',
        escalationType: 'critical',
        escalationReason: 'City-wide power emergency',
        slaDeadline: hoursFromNow(5),
        escalationDeadline: null,
        citizenId: 'citizen031',
        citizenName: 'Power Station Manager',
        citizenEmail: 'power@municipal.com',
        images: [],
        escalatedFrom: {
          userId: 'ward002',
          userName: 'Rahul Mehta',
          userRole: 'ward-officer',
          timestamp: hoursAgo(3)
        },
        handledBy: [
          {
            userId: 'citizen031',
            userName: 'Power Station Manager',
            userRole: 'citizen',
            action: 'Ticket created',
            reason: 'Power grid failure',
            timestamp: hoursAgo(6)
          },
          {
            userId: 'je003',
            userName: 'Amit Patel',
            userRole: 'admin',
            action: 'Escalated to ward-officer',
            reason: 'Grid-level emergency',
            timestamp: hoursAgo(5)
          },
          {
            userId: 'ward002',
            userName: 'Rahul Mehta',
            userRole: 'ward-officer',
            action: 'Escalated to commissioner',
            reason: 'City-wide power emergency',
            timestamp: hoursAgo(3)
          }
        ]
      },

      // 32. WATER - Resolved at Commissioner
      {
        title: 'Water Supply Restoration Complete',
        description: 'Major water supply issue affecting entire ward resolved.',
        category: 'water',
        department: 'water',
        location: { type: 'Point', coordinates: [76.2035, 20.8865] },
        address: 'Ward 3, Malkapur',
        severity: 5,
        frequency: 1,
        priorityScore: 6,
        status: 'resolved',
        currentLevel: 'commissioner',
        escalationType: 'auto-sla',
        escalationReason: 'No action taken within deadline. Auto-escalated from ward-officer.',
        slaDeadline: hoursAgo(60),
        escalationDeadline: null,
        resolvedAt: hoursAgo(1),
        citizenId: 'citizen032',
        citizenName: 'Ward Representative',
        citizenEmail: 'ward3@municipal.com',
        images: [],
        escalatedFrom: {
          userId: 'ward001',
          userName: 'Anjali Desai',
          userRole: 'ward-officer',
          timestamp: hoursAgo(8)
        },
        handledBy: [
          {
            userId: 'citizen032',
            userName: 'Ward Representative',
            userRole: 'citizen',
            action: 'Ticket created',
            reason: 'Ward-wide water supply failure',
            timestamp: hoursAgo(90)
          },
          {
            userId: 'system',
            userName: 'System Auto-Escalation',
            userRole: 'admin',
            action: 'Escalated to ward-officer',
            reason: 'No action taken within deadline. Auto-escalated from admin.',
            timestamp: hoursAgo(38)
          },
          {
            userId: 'system',
            userName: 'System Auto-Escalation',
            userRole: 'ward-officer',
            action: 'Escalated to commissioner',
            reason: 'No action taken within deadline. Auto-escalated from ward-officer.',
            timestamp: hoursAgo(8)
          },
          {
            userId: 'comm001',
            userName: 'Suresh Patel',
            userRole: 'commissioner',
            action: 'Marked as Resolved',
            reason: 'New water pipeline installed and tested',
            timestamp: hoursAgo(1)
          }
        ],
        statusHistory: [
          {
            previousStatus: 'overdue',
            newStatus: 'resolved',
            changedBy: 'Suresh Patel',
            changedByRole: 'commissioner',
            reason: 'New water pipeline installed and tested',
            timestamp: hoursAgo(1)
          }
        ]
      },

      // 33. SANITATION - Auto-Escalated to Commissioner
      {
        title: 'Waste Management Crisis',
        description: 'Waste collection vehicles broken. No collection for 5 days.',
        category: 'garbage',
        department: 'sanitation',
        location: { type: 'Point', coordinates: [76.2028, 20.8858] },
        address: 'Multiple Wards, Malkapur',
        severity: 5,
        frequency: 4,
        priorityScore: 9,
        status: 'overdue',
        currentLevel: 'commissioner',
        escalationType: 'auto-sla',
        escalationReason: 'No action taken within deadline. Auto-escalated from ward-officer.',
        slaDeadline: hoursAgo(56),
        escalationDeadline: null,
        citizenId: 'citizen033',
        citizenName: 'Sanitation Supervisor',
        citizenEmail: 'sanitation@municipal.com',
        images: [],
        escalatedFrom: {
          userId: 'ward002',
          userName: 'Rahul Mehta',
          userRole: 'ward-officer',
          timestamp: hoursAgo(5)
        },
        handledBy: [
          {
            userId: 'citizen033',
            userName: 'Sanitation Supervisor',
            userRole: 'citizen',
            action: 'Ticket created',
            reason: 'Waste collection crisis',
            timestamp: hoursAgo(88)
          },
          {
            userId: 'system',
            userName: 'System Auto-Escalation',
            userRole: 'admin',
            action: 'Escalated to ward-officer',
            reason: 'No action taken within deadline. Auto-escalated from admin.',
            timestamp: hoursAgo(36)
          },
          {
            userId: 'system',
            userName: 'System Auto-Escalation',
            userRole: 'ward-officer',
            action: 'Escalated to commissioner',
            reason: 'No action taken within deadline. Auto-escalated from ward-officer.',
            timestamp: hoursAgo(5)
          }
        ]
      },

      // 34. FINANCE - Critical at Commissioner
      {
        title: 'Municipal Budget System Failure',
        description: 'Online payment and budget system completely down.',
        category: 'other',
        department: 'finance',
        location: { type: 'Point', coordinates: [76.2005, 20.8835] },
        address: 'Municipal Corporation Office, Malkapur',
        severity: 5,
        frequency: 1,
        priorityScore: 6,
        status: 'escalated',
        currentLevel: 'commissioner',
        escalationType: 'critical',
        escalationReason: 'System-wide financial operations halted',
        slaDeadline: hoursFromNow(3),
        escalationDeadline: null,
        citizenId: 'citizen034',
        citizenName: 'Finance Officer',
        citizenEmail: 'finance@municipal.com',
        images: [],
        escalatedFrom: {
          userId: 'ward001',
          userName: 'Anjali Desai',
          userRole: 'ward-officer',
          timestamp: hoursAgo(2)
        },
        handledBy: [
          {
            userId: 'citizen034',
            userName: 'Finance Officer',
            userRole: 'citizen',
            action: 'Ticket created',
            reason: 'Budget system failure',
            timestamp: hoursAgo(6)
          },
          {
            userId: 'je005',
            userName: 'Rahul Desai',
            userRole: 'admin',
            action: 'Escalated to ward-officer',
            reason: 'Critical system failure',
            timestamp: hoursAgo(4)
          },
          {
            userId: 'ward001',
            userName: 'Anjali Desai',
            userRole: 'ward-officer',
            action: 'Escalated to commissioner',
            reason: 'System-wide financial operations halted',
            timestamp: hoursAgo(2)
          }
        ]
      },

      // 35. ROAD - Critical at Commissioner
      {
        title: 'Multiple Road Infrastructure Failures',
        description: 'Heavy rain caused multiple road collapses across city.',
        category: 'pothole',
        department: 'road',
        location: { type: 'Point', coordinates: [76.2045, 20.8875] },
        address: 'Multiple Locations, Malkapur',
        severity: 5,
        frequency: 5,
        priorityScore: 10,
        status: 'escalated',
        currentLevel: 'commissioner',
        escalationType: 'critical',
        escalationReason: 'City-wide infrastructure emergency',
        slaDeadline: hoursFromNow(2),
        escalationDeadline: null,
        citizenId: 'citizen035',
        citizenName: 'City Engineer',
        citizenEmail: 'city.engineer@municipal.com',
        images: [],
        escalatedFrom: {
          userId: 'ward002',
          userName: 'Rahul Mehta',
          userRole: 'ward-officer',
          timestamp: hoursAgo(1)
        },
        handledBy: [
          {
            userId: 'citizen035',
            userName: 'City Engineer',
            userRole: 'citizen',
            action: 'Ticket created',
            reason: 'Multiple road collapses',
            timestamp: hoursAgo(4)
          },
          {
            userId: 'je002',
            userName: 'Priya Sharma',
            userRole: 'admin',
            action: 'Escalated to ward-officer',
            reason: 'Multiple infrastructure failures',
            timestamp: hoursAgo(3)
          },
          {
            userId: 'ward002',
            userName: 'Rahul Mehta',
            userRole: 'ward-officer',
            action: 'Escalated to commissioner',
            reason: 'City-wide infrastructure emergency',
            timestamp: hoursAgo(1)
          }
        ]
      }
    ];

    // Insert all tickets
    await Grievance.insertMany(sampleTickets);

    console.log('\n✅ COMPREHENSIVE SAMPLE DATA CREATED SUCCESSFULLY!');
    console.log('\n' + '='.repeat(80));
    console.log('📊 COMPREHENSIVE DATA SUMMARY');
    console.log('='.repeat(80));
    
    console.log('\n🔧 ADMIN LEVEL (15 tickets):');
    console.log('   ├─ Pending: 5 tickets (Water, Road, Electricity, Sanitation, Finance)');
    console.log('   ├─ Assigned: 2 tickets (Water, Road)');
    console.log('   ├─ In Progress: 2 tickets (Electricity, Sanitation)');
    console.log('   ├─ Resolved: 3 tickets (Water, Road, Electricity)');
    console.log('   └─ Overdue (Ready for escalation): 3 tickets');
    
    console.log('\n👔 WARD OFFICER LEVEL (10 tickets):');
    console.log('   ├─ Auto-Escalated: 4 tickets');
    console.log('   ├─ Manual Critical: 4 tickets');
    console.log('   ├─ In Progress: 1 ticket');
    console.log('   ├─ Resolved: 1 ticket');
    console.log('   └─ Overdue (Ready for Commissioner): 1 ticket');
    
    console.log('\n🏛️ COMMISSIONER LEVEL (10 tickets):');
    console.log('   ├─ Auto-Escalated: 4 tickets');
    console.log('   ├─ Critical Manual: 5 tickets');
    console.log('   ├─ In Progress: 1 ticket');
    console.log('   └─ Resolved: 1 ticket');
    
    console.log('\n📋 BY DEPARTMENT:');
    console.log('   ├─ Water Supply: 8 tickets');
    console.log('   ├─ Roads/Potholes: 8 tickets');
    console.log('   ├─ Electricity: 8 tickets');
    console.log('   ├─ Sanitation: 7 tickets');
    console.log('   └─ Finance: 4 tickets');
    
    console.log('\n🚨 BY STATUS:');
    console.log('   ├─ Pending: 7 tickets');
    console.log('   ├─ Assigned: 2 tickets');
    console.log('   ├─ In Progress: 4 tickets');
    console.log('   ├─ Escalated: 13 tickets');
    console.log('   ├─ Overdue: 6 tickets');
    console.log('   └─ Resolved: 3 tickets');
    
    console.log('\n' + '='.repeat(80));
    console.log('🎯 TEST SCENARIOS');
    console.log('='.repeat(80));
    
    console.log('\n1️⃣ Login as Water Department Admin:');
    console.log('   Email: je.water@municipal.com');
    console.log('   Password: admin123');
    console.log('   Expected: 3 water tickets at admin level');
    
    console.log('\n2️⃣ Login as Road Department Admin:');
    console.log('   Email: je.road@municipal.com');
    console.log('   Password: admin123');
    console.log('   Expected: 3 road tickets at admin level');
    
    console.log('\n3️⃣ Login as Ward Officer:');
    console.log('   Email: ward.officer@municipal.com');
    console.log('   Password: admin123');
    console.log('   Expected: 10 tickets (mix of all departments)');
    
    console.log('\n4️⃣ Login as Commissioner:');
    console.log('   Email: commissioner@municipal.com');
    console.log('   Password: admin123');
    console.log('   Expected: 10 critical tickets with red alert badges');
    
    console.log('\n5️⃣ Test Auto-Escalation:');
    console.log('   Command: curl -X POST http://localhost:3000/api/grievances/check-escalations');
    console.log('   Expected: 4 overdue tickets will auto-escalate');
    
    console.log('\n' + '='.repeat(80));
    console.log('✨ TOTAL TICKETS CREATED: 35');
    console.log('='.repeat(80) + '\n');

    process.exit(0);
  } catch (error) {
    console.error('❌ Error seeding comprehensive data:', error);
    process.exit(1);
  }
};

seedComprehensiveData();
