require('dotenv').config();
const mongoose = require('mongoose');
const Grievance = require('./models/Grievance');

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/cityintel';

// Sample grievances for each department
const sampleGrievances = [
  // ROAD DEPARTMENT (10 tickets)
  {
    title: 'Large Pothole on Main Street',
    description: 'Deep pothole causing vehicle damage near the intersection of Main St and 5th Ave. Multiple vehicles have been affected.',
    department: 'road',
    category: 'pothole',
    address: '123 Main Street, Delhi',
    location: { type: 'Point', coordinates: [77.2090, 28.6139] },
    severity: 5,
    status: 'pending',
    citizenId: 'citizen_001',
    frequency: 3,
    priorityScore: 8,
    images: [{
      url: 'https://images.unsplash.com/photo-1625246333195-78d9c38ad449?w=800',
      publicId: 'pothole_main_street'
    }]
  },
  {
    title: 'Broken Streetlight on Park Avenue',
    description: 'Streetlight has been non-functional for 2 weeks, creating safety concerns for pedestrians at night.',
    department: 'road',
    category: 'streetlight',
    address: '456 Park Avenue, Delhi',
    location: { type: 'Point', coordinates: [77.2100, 28.6145] },
    severity: 4,
    status: 'in-progress',
    citizenId: 'citizen_002',
    frequency: 2,
    priorityScore: 6,
    images: [{
      url: 'https://images.unsplash.com/photo-1513828583688-c52646db42da?w=800',
      publicId: 'streetlight_park_ave'
    }]
  },
  {
    title: 'Road Crack Near School Zone',
    description: 'Significant crack developing on road surface near elementary school. Needs immediate attention.',
    department: 'road',
    category: 'pothole',
    address: '789 School Road, Delhi',
    location: { type: 'Point', coordinates: [77.2110, 28.6150] },
    severity: 4,
    status: 'pending',
    citizenId: 'citizen_003',
    frequency: 1,
    priorityScore: 5
  },
  {
    title: 'Traffic Signal Malfunction',
    description: 'Traffic light stuck on red at busy intersection causing major traffic congestion.',
    department: 'road',
    category: 'other',
    address: '321 Highway Road, Delhi',
    location: { type: 'Point', coordinates: [77.2120, 28.6155] },
    severity: 5,
    status: 'escalated',
    citizenId: 'citizen_004',
    frequency: 4,
    priorityScore: 9
  },
  {
    title: 'Damaged Road Divider',
    description: 'Road divider damaged by accident, creating hazard for vehicles.',
    department: 'road',
    category: 'other',
    address: '654 Ring Road, Delhi',
    location: { type: 'Point', coordinates: [77.2130, 28.6160] },
    severity: 3,
    status: 'assigned',
    citizenId: 'citizen_005',
    frequency: 1,
    priorityScore: 4
  },
  {
    title: 'Faded Road Markings',
    description: 'Lane markings completely faded on highway section, causing confusion for drivers.',
    department: 'road',
    category: 'other',
    address: '987 Express Highway, Delhi',
    location: { type: 'Point', coordinates: [77.2140, 28.6165] },
    severity: 3,
    status: 'pending',
    citizenId: 'citizen_006',
    frequency: 2,
    priorityScore: 5
  },
  {
    title: 'Broken Speed Breaker',
    description: 'Speed breaker damaged and creating sharp edge that damages vehicle undercarriage.',
    department: 'road',
    category: 'other',
    address: '147 Residential Area, Delhi',
    location: { type: 'Point', coordinates: [77.2150, 28.6170] },
    severity: 4,
    status: 'resolved',
    citizenId: 'citizen_007',
    frequency: 1,
    priorityScore: 5
  },
  {
    title: 'Multiple Potholes on Bridge',
    description: 'Several potholes developed on bridge surface after recent rains. Urgent repair needed.',
    department: 'road',
    category: 'pothole',
    address: '258 River Bridge, Delhi',
    location: { type: 'Point', coordinates: [77.2160, 28.6175] },
    severity: 5,
    status: 'pending',
    citizenId: 'citizen_008',
    frequency: 5,
    priorityScore: 10
  },
  {
    title: 'Streetlight Flickering',
    description: 'Multiple streetlights flickering on entire street, possible electrical issue.',
    department: 'road',
    category: 'streetlight',
    address: '369 Market Street, Delhi',
    location: { type: 'Point', coordinates: [77.2170, 28.6180] },
    severity: 2,
    status: 'in-progress',
    citizenId: 'citizen_009',
    frequency: 1,
    priorityScore: 3
  },
  {
    title: 'Road Subsidence Issue',
    description: 'Road surface sinking near drainage area, creating depression that collects water.',
    department: 'road',
    category: 'other',
    address: '741 Colony Road, Delhi',
    location: { type: 'Point', coordinates: [77.2180, 28.6185] },
    severity: 4,
    status: 'pending',
    citizenId: 'citizen_010',
    frequency: 2,
    priorityScore: 6
  },

  // WATER DEPARTMENT (10 tickets)
  {
    title: 'Major Water Pipe Burst',
    description: 'Large water main burst flooding the street. Immediate attention required.',
    department: 'water',
    category: 'water',
    address: '100 Water Street, Delhi',
    location: { type: 'Point', coordinates: [77.2200, 28.6200] },
    severity: 5,
    status: 'escalated',
    citizenId: 'citizen_011',
    frequency: 1,
    priorityScore: 6
  },
  {
    title: 'No Water Supply for 3 Days',
    description: 'Entire neighborhood without water supply. Residents facing severe hardship.',
    department: 'water',
    category: 'water',
    address: '200 Dry Lane, Delhi',
    location: { type: 'Point', coordinates: [77.2210, 28.6205] },
    severity: 5,
    status: 'in-progress',
    citizenId: 'citizen_012',
    frequency: 8,
    priorityScore: 13
  },
  {
    title: 'Leaking Water Meter',
    description: 'Water meter connection leaking continuously, wasting water and increasing bill.',
    department: 'water',
    category: 'water',
    address: '300 Apartment Complex, Delhi',
    location: { type: 'Point', coordinates: [77.2220, 28.6210] },
    severity: 3,
    status: 'pending',
    citizenId: 'citizen_013',
    frequency: 1,
    priorityScore: 4
  },
  {
    title: 'Low Water Pressure',
    description: 'Extremely low water pressure in upper floors of building. Unusable for daily needs.',
    department: 'water',
    category: 'water',
    address: '400 Tower Heights, Delhi',
    location: { type: 'Point', coordinates: [77.2230, 28.6215] },
    severity: 4,
    status: 'assigned',
    citizenId: 'citizen_014',
    frequency: 3,
    priorityScore: 7
  },
  {
    title: 'Contaminated Water Supply',
    description: 'Water coming out dirty and smelly. Health hazard for residents.',
    department: 'water',
    category: 'water',
    address: '500 Health Colony, Delhi',
    location: { type: 'Point', coordinates: [77.2240, 28.6220] },
    severity: 5,
    status: 'escalated',
    citizenId: 'citizen_015',
    frequency: 6,
    priorityScore: 11
  },
  {
    title: 'Underground Pipe Leak',
    description: 'Water seeping from underground pipe, creating wet patch on road.',
    department: 'water',
    category: 'water',
    address: '600 Garden Street, Delhi',
    location: { type: 'Point', coordinates: [77.2250, 28.6225] },
    severity: 3,
    status: 'pending',
    citizenId: 'citizen_016',
    frequency: 2,
    priorityScore: 5
  },
  {
    title: 'Broken Fire Hydrant',
    description: 'Fire hydrant damaged and leaking water continuously on sidewalk.',
    department: 'water',
    category: 'water',
    address: '700 Fire Station Road, Delhi',
    location: { type: 'Point', coordinates: [77.2260, 28.6230] },
    severity: 4,
    status: 'in-progress',
    citizenId: 'citizen_017',
    frequency: 1,
    priorityScore: 5
  },
  {
    title: 'Water Tank Overflow',
    description: 'Community water tank overflowing, wasting water and creating mess.',
    department: 'water',
    category: 'water',
    address: '800 Community Center, Delhi',
    location: { type: 'Point', coordinates: [77.2270, 28.6235] },
    severity: 2,
    status: 'resolved',
    citizenId: 'citizen_018',
    frequency: 1,
    priorityScore: 3
  },
  {
    title: 'Irregular Water Timing',
    description: 'Water supply timing changed without notice, causing inconvenience.',
    department: 'water',
    category: 'water',
    address: '900 Residential Block, Delhi',
    location: { type: 'Point', coordinates: [77.2280, 28.6240] },
    severity: 2,
    status: 'pending',
    citizenId: 'citizen_019',
    frequency: 4,
    priorityScore: 6
  },
  {
    title: 'Sewage Mixed with Water',
    description: 'Sewage contamination in water supply line. Critical health emergency.',
    department: 'water',
    category: 'water',
    address: '1000 Old City Area, Delhi',
    location: { type: 'Point', coordinates: [77.2290, 28.6245] },
    severity: 5,
    status: 'escalated',
    citizenId: 'citizen_020',
    frequency: 7,
    priorityScore: 12
  },

  // ELECTRICITY DEPARTMENT (10 tickets)
  {
    title: 'Power Outage for 12 Hours',
    description: 'Complete power failure in area for half day. No response from department.',
    department: 'electricity',
    category: 'electricity',
    address: '1100 Dark Street, Delhi',
    location: { type: 'Point', coordinates: [77.2300, 28.6250] },
    severity: 5,
    status: 'escalated',
    citizenId: 'citizen_021',
    frequency: 2,
    priorityScore: 7
  },
  {
    title: 'Exposed Live Wire',
    description: 'Dangerous exposed electrical wire hanging low near children play area.',
    department: 'electricity',
    category: 'electricity',
    address: '1200 Park View, Delhi',
    location: { type: 'Point', coordinates: [77.2310, 28.6255] },
    severity: 5,
    status: 'pending',
    citizenId: 'citizen_022',
    frequency: 1,
    priorityScore: 6
  },
  {
    title: 'Frequent Voltage Fluctuations',
    description: 'Constant voltage fluctuations damaging electrical appliances.',
    department: 'electricity',
    category: 'electricity',
    address: '1300 Electronics Market, Delhi',
    location: { type: 'Point', coordinates: [77.2320, 28.6260] },
    severity: 4,
    status: 'in-progress',
    citizenId: 'citizen_023',
    frequency: 5,
    priorityScore: 9
  },
  {
    title: 'Transformer Sparking',
    description: 'Electrical transformer making sparking sounds and smoke. Fire hazard.',
    department: 'electricity',
    category: 'electricity',
    address: '1400 Industrial Area, Delhi',
    location: { type: 'Point', coordinates: [77.2330, 28.6265] },
    severity: 5,
    status: 'escalated',
    citizenId: 'citizen_024',
    frequency: 1,
    priorityScore: 6
  },
  {
    title: 'Street Light Not Working',
    description: 'All street lights on road non-functional, creating safety issue at night.',
    department: 'electricity',
    category: 'streetlight',
    address: '1500 Highway Extension, Delhi',
    location: { type: 'Point', coordinates: [77.2340, 28.6270] },
    severity: 4,
    status: 'assigned',
    citizenId: 'citizen_025',
    frequency: 3,
    priorityScore: 7
  },
  {
    title: 'Meter Reading Error',
    description: 'Electricity meter showing abnormally high consumption. Possible malfunction.',
    department: 'electricity',
    category: 'electricity',
    address: '1600 Apartment Tower, Delhi',
    location: { type: 'Point', coordinates: [77.2350, 28.6275] },
    severity: 3,
    status: 'pending',
    citizenId: 'citizen_026',
    frequency: 1,
    priorityScore: 4
  },
  {
    title: 'Illegal Power Connection',
    description: 'Unauthorized electrical connection from main line creating safety hazard.',
    department: 'electricity',
    category: 'electricity',
    address: '1700 Slum Area, Delhi',
    location: { type: 'Point', coordinates: [77.2360, 28.6280] },
    severity: 4,
    status: 'in-progress',
    citizenId: 'citizen_027',
    frequency: 2,
    priorityScore: 6
  },
  {
    title: 'Power Pole Tilting',
    description: 'Electrical pole leaning dangerously after storm. Risk of falling.',
    department: 'electricity',
    category: 'electricity',
    address: '1800 Storm Affected Road, Delhi',
    location: { type: 'Point', coordinates: [77.2370, 28.6285] },
    severity: 5,
    status: 'pending',
    citizenId: 'citizen_028',
    frequency: 1,
    priorityScore: 6
  },
  {
    title: 'Billing Discrepancy',
    description: 'Received incorrect electricity bill with charges for wrong address.',
    department: 'electricity',
    category: 'electricity',
    address: '1900 Billing Office, Delhi',
    location: { type: 'Point', coordinates: [77.2380, 28.6290] },
    severity: 2,
    status: 'resolved',
    citizenId: 'citizen_029',
    frequency: 1,
    priorityScore: 3
  },
  {
    title: 'Underground Cable Damage',
    description: 'Construction work damaged underground cable, affecting power supply.',
    department: 'electricity',
    category: 'electricity',
    address: '2000 Construction Site, Delhi',
    location: { type: 'Point', coordinates: [77.2390, 28.6295] },
    severity: 4,
    status: 'in-progress',
    citizenId: 'citizen_030',
    frequency: 4,
    priorityScore: 8
  },

  // SANITATION DEPARTMENT (10 tickets)
  {
    title: 'Overflowing Garbage Bins',
    description: 'Multiple garbage bins overflowing for days. Foul smell and health hazard.',
    department: 'sanitation',
    category: 'garbage',
    address: '2100 Market Area, Delhi',
    location: { type: 'Point', coordinates: [77.2400, 28.6300] },
    severity: 4,
    status: 'pending',
    citizenId: 'citizen_031',
    frequency: 6,
    priorityScore: 10
  },
  {
    title: 'Garbage Not Collected for Week',
    description: 'Garbage collection stopped for entire week. Waste piling up on streets.',
    department: 'sanitation',
    category: 'garbage',
    address: '2200 Residential Colony, Delhi',
    location: { type: 'Point', coordinates: [77.2410, 28.6305] },
    severity: 5,
    status: 'escalated',
    citizenId: 'citizen_032',
    frequency: 8,
    priorityScore: 13
  },
  {
    title: 'Blocked Drainage System',
    description: 'Drainage completely blocked causing water logging during rain.',
    department: 'sanitation',
    category: 'other',
    address: '2300 Low Lying Area, Delhi',
    location: { type: 'Point', coordinates: [77.2420, 28.6310] },
    severity: 4,
    status: 'in-progress',
    citizenId: 'citizen_033',
    frequency: 3,
    priorityScore: 7
  },
  {
    title: 'Open Manhole Cover',
    description: 'Manhole cover missing creating dangerous situation for pedestrians and vehicles.',
    department: 'sanitation',
    category: 'other',
    address: '2400 Busy Road, Delhi',
    location: { type: 'Point', coordinates: [77.2430, 28.6315] },
    severity: 5,
    status: 'pending',
    citizenId: 'citizen_034',
    frequency: 1,
    priorityScore: 6
  },
  {
    title: 'Sewage Overflow on Street',
    description: 'Sewage overflowing from manhole onto street. Unbearable smell and health risk.',
    department: 'sanitation',
    category: 'other',
    address: '2500 Old Pipeline Area, Delhi',
    location: { type: 'Point', coordinates: [77.2440, 28.6320] },
    severity: 5,
    status: 'escalated',
    citizenId: 'citizen_035',
    frequency: 4,
    priorityScore: 9
  },
  {
    title: 'Illegal Dumping Site',
    description: 'People dumping construction waste illegally creating environmental hazard.',
    department: 'sanitation',
    category: 'garbage',
    address: '2600 Empty Plot, Delhi',
    location: { type: 'Point', coordinates: [77.2450, 28.6325] },
    severity: 3,
    status: 'assigned',
    citizenId: 'citizen_036',
    frequency: 5,
    priorityScore: 8
  },
  {
    title: 'Stray Animals in Garbage',
    description: 'Stray dogs and cattle scattering garbage from bins across street.',
    department: 'sanitation',
    category: 'garbage',
    address: '2700 Temple Road, Delhi',
    location: { type: 'Point', coordinates: [77.2460, 28.6330] },
    severity: 2,
    status: 'pending',
    citizenId: 'citizen_037',
    frequency: 2,
    priorityScore: 4
  },
  {
    title: 'Public Toilet Not Maintained',
    description: 'Public toilet in filthy condition, unusable. Needs immediate cleaning.',
    department: 'sanitation',
    category: 'other',
    address: '2800 Bus Stand, Delhi',
    location: { type: 'Point', coordinates: [77.2470, 28.6335] },
    severity: 3,
    status: 'in-progress',
    citizenId: 'citizen_038',
    frequency: 1,
    priorityScore: 4
  },
  {
    title: 'Mosquito Breeding in Drain',
    description: 'Stagnant water in drain causing mosquito breeding. Dengue risk.',
    department: 'sanitation',
    category: 'other',
    address: '2900 Health Center Area, Delhi',
    location: { type: 'Point', coordinates: [77.2480, 28.6340] },
    severity: 4,
    status: 'pending',
    citizenId: 'citizen_039',
    frequency: 3,
    priorityScore: 7
  },
  {
    title: 'Broken Garbage Collection Vehicle',
    description: 'Garbage truck abandoned on street for days, blocking traffic.',
    department: 'sanitation',
    category: 'other',
    address: '3000 Service Lane, Delhi',
    location: { type: 'Point', coordinates: [77.2490, 28.6345] },
    severity: 3,
    status: 'resolved',
    citizenId: 'citizen_040',
    frequency: 1,
    priorityScore: 4
  },

  // FINANCE DEPARTMENT (10 tickets)
  {
    title: 'Property Tax Calculation Error',
    description: 'Received incorrect property tax bill with wrong area calculation.',
    department: 'finance',
    category: 'other',
    address: '3100 Tax Office, Delhi',
    location: { type: 'Point', coordinates: [77.2500, 28.6350] },
    severity: 3,
    status: 'pending',
    citizenId: 'citizen_041',
    frequency: 1,
    priorityScore: 4
  },
  {
    title: 'Delayed Refund Processing',
    description: 'Tax refund pending for 6 months despite multiple follow-ups.',
    department: 'finance',
    category: 'other',
    address: '3200 Municipal Office, Delhi',
    location: { type: 'Point', coordinates: [77.2510, 28.6355] },
    severity: 4,
    status: 'in-progress',
    citizenId: 'citizen_042',
    frequency: 2,
    priorityScore: 6
  },
  {
    title: 'Online Payment Gateway Down',
    description: 'Unable to pay bills online. Payment portal not working for days.',
    department: 'finance',
    category: 'other',
    address: '3300 IT Department, Delhi',
    location: { type: 'Point', coordinates: [77.2520, 28.6360] },
    severity: 4,
    status: 'escalated',
    citizenId: 'citizen_043',
    frequency: 7,
    priorityScore: 11
  },
  {
    title: 'Duplicate Bill Received',
    description: 'Received two bills for same property with different amounts.',
    department: 'finance',
    category: 'other',
    address: '3400 Billing Section, Delhi',
    location: { type: 'Point', coordinates: [77.2530, 28.6365] },
    severity: 2,
    status: 'assigned',
    citizenId: 'citizen_044',
    frequency: 1,
    priorityScore: 3
  },
  {
    title: 'Late Fee Charged Incorrectly',
    description: 'Late fee added despite payment made before due date.',
    department: 'finance',
    category: 'other',
    address: '3500 Payment Counter, Delhi',
    location: { type: 'Point', coordinates: [77.2540, 28.6370] },
    severity: 3,
    status: 'pending',
    citizenId: 'citizen_045',
    frequency: 3,
    priorityScore: 6
  },
  {
    title: 'Birth Certificate Fee Dispute',
    description: 'Charged extra fee for birth certificate without explanation.',
    department: 'finance',
    category: 'other',
    address: '3600 Civil Registration, Delhi',
    location: { type: 'Point', coordinates: [77.2550, 28.6375] },
    severity: 2,
    status: 'resolved',
    citizenId: 'citizen_046',
    frequency: 1,
    priorityScore: 3
  },
  {
    title: 'Trade License Fee Overcharged',
    description: 'Business license renewal fee higher than published rates.',
    department: 'finance',
    category: 'other',
    address: '3700 License Office, Delhi',
    location: { type: 'Point', coordinates: [77.2560, 28.6380] },
    severity: 3,
    status: 'in-progress',
    citizenId: 'citizen_047',
    frequency: 2,
    priorityScore: 5
  },
  {
    title: 'Pension Payment Delayed',
    description: 'Senior citizen pension not credited for 2 months.',
    department: 'finance',
    category: 'other',
    address: '3800 Pension Office, Delhi',
    location: { type: 'Point', coordinates: [77.2570, 28.6385] },
    severity: 5,
    status: 'escalated',
    citizenId: 'citizen_048',
    frequency: 4,
    priorityScore: 9
  },
  {
    title: 'Building Plan Approval Fee Issue',
    description: 'Fee paid but approval not processed. No response from department.',
    department: 'finance',
    category: 'other',
    address: '3900 Building Department, Delhi',
    location: { type: 'Point', coordinates: [77.2580, 28.6390] },
    severity: 4,
    status: 'pending',
    citizenId: 'citizen_049',
    frequency: 1,
    priorityScore: 5
  },
  {
    title: 'Water Bill Penalty Incorrect',
    description: 'Penalty added to water bill despite no delay in payment.',
    department: 'finance',
    category: 'other',
    address: '4000 Revenue Office, Delhi',
    location: { type: 'Point', coordinates: [77.2590, 28.6395] },
    severity: 2,
    status: 'assigned',
    citizenId: 'citizen_050',
    frequency: 2,
    priorityScore: 4
  }
];

async function seedGrievances() {
  try {
    await mongoose.connect(MONGODB_URI);
    console.log('Connected to MongoDB');

    // Clear existing grievances
    await Grievance.deleteMany({});
    console.log('Cleared existing grievances');

    // Calculate SLA deadlines for each grievance
    const grievancesWithSLA = sampleGrievances.map(g => {
      const slaHours = g.severity >= 4 ? 24 : 72;
      const slaDeadline = new Date(Date.now() + slaHours * 60 * 60 * 1000);
      return { ...g, slaDeadline };
    });

    // Insert sample grievances
    const result = await Grievance.insertMany(grievancesWithSLA);
    console.log(`✅ Successfully seeded ${result.length} grievances`);
    
    // Show count by department
    const departments = ['road', 'water', 'electricity', 'sanitation', 'finance'];
    console.log('\n📊 Grievances by Department:');
    for (const dept of departments) {
      const count = result.filter(g => g.department === dept).length;
      console.log(`   ${dept.toUpperCase()}: ${count} tickets`);
    }

    console.log('\n✅ Database seeding completed successfully!');
    process.exit(0);
  } catch (error) {
    console.error('❌ Error seeding database:', error);
    process.exit(1);
  }
}

seedGrievances();
