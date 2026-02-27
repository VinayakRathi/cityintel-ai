/**
 * Automated Validation Tests for CityIntel AI
 * Run with: npm test
 */

const request = require('supertest');
const mongoose = require('mongoose');
const app = require('../server'); // Assuming server exports app
const User = require('../models/User');
const Grievance = require('../models/Grievance');
const Technician = require('../models/Technician');

// Test data
let technicianToken, citizenToken, adminToken, commissionerToken;
let technicianUser, citizenUser, adminUser;
let testTicket1, testTicket2;

beforeAll(async () => {
  // Connect to test database
  await mongoose.connect(process.env.TEST_MONGODB_URI || 'mongodb://localhost:27017/cityintel_test');
  
  // Clear test data
  await User.deleteMany({});
  await Grievance.deleteMany({});
  await Technician.deleteMany({});
  
  // Create test users
  technicianUser = await User.create({
    name: 'Test Technician',
    email: 'tech@test.com',
    password: 'password123',
    role: 'technician',
    department: 'water',
    ward: '1'
  });
  
  citizenUser = await User.create({
    name: 'Test Citizen',
    email: 'citizen@test.com',
    password: 'password123',
    role: 'citizen'
  });
  
  adminUser = await User.create({
    name: 'Test Admin',
    email: 'admin@test.com',
    password: 'password123',
    role: 'admin'
  });
  
  // Login to get tokens
  const techRes = await request(app)
    .post('/api/auth/technician-login')
    .send({ email: 'tech@test.com', password: 'password123' });
  technicianToken = techRes.body.token;
  
  const citizenRes = await request(app)
    .post('/api/auth/login')
    .send({ email: 'citizen@test.com', password: 'password123' });
  citizenToken = citizenRes.body.token;
  
  const adminRes = await request(app)
    .post('/api/auth/admin-login')
    .send({ email: 'admin@test.com', password: 'password123' });
  adminToken = adminRes.body.token;
  
  // Create test tickets
  testTicket1 = await Grievance.create({
    title: 'Test Ticket 1',
    description: 'Test description',
    location: { type: 'Point', coordinates: [76.2, 20.88] },
    address: 'Test Address',
    department: 'water',
    wardNumber: '1',
    userId: citizenUser._id,
    assignmentDetails: {
      technicianId: technicianUser._id,
      assignedAt: new Date()
    }
  });
  
  testTicket2 = await Grievance.create({
    title: 'Test Ticket 2',
    description: 'Test description 2',
    location: { type: 'Point', coordinates: [76.3, 20.89] },
    address: 'Test Address 2',
    department: 'electricity',
    wardNumber: '2',
    userId: citizenUser._id
  });
});

afterAll(async () => {
  await mongoose.connection.close();
});

describe('PART 1: Authentication Tests', () => {
  
  describe('TC-AUTH-001: Valid technician login', () => {
    it('should login successfully with valid credentials', async () => {
      const res = await request(app)
        .post('/api/auth/technician-login')
        .send({
          email: 'tech@test.com',
          password: 'password123'
        });
      
      expect(res.status).toBe(200);
      expect(res.body).toHaveProperty('token');
      expect(res.body).toHaveProperty('user');
      expect(res.body.user.role).toBe('technician');
    });
  });
  
  describe('TC-AUTH-003: Wrong password', () => {
    it('should reject login with wrong password', async () => {
      const res = await request(app)
        .post('/api/auth/technician-login')
        .send({
          email: 'tech@test.com',
          password: 'wrongpassword'
        });
      
      expect(res.status).toBe(401);
      expect(res.body).toHaveProperty('error');
    });
  });
  
  describe('TC-AUTH-008: Token expiry', () => {
    it('should reject expired token', async () => {
      const expiredToken = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpZCI6IjEyMyIsInJvbGUiOiJ0ZWNobmljaWFuIiwiaWF0IjoxNjAwMDAwMDAwLCJleHAiOjE2MDAwMDAwMDB9.invalid';
      
      const res = await request(app)
        .get('/api/technician/tickets/assigned')
        .set('Authorization', `Bearer ${expiredToken}`);
      
      expect(res.status).toBe(401);
    });
  });
});

describe('PART 2: Role-Based Access Control Tests', () => {
  
  describe('TC-RBAC-001: Technician accessing technician dashboard', () => {
    it('should allow technician to access their tickets', async () => {
      const res = await request(app)
        .get('/api/technician/tickets/assigned')
        .set('Authorization', `Bearer ${technicianToken}`);
      
      expect(res.status).toBe(200);
      expect(Array.isArray(res.body)).toBe(true);
    });
  });
  
  describe('TC-RBAC-002: Citizen accessing technician dashboard', () => {
    it('should deny citizen access to technician routes', async () => {
      const res = await request(app)
        .get('/api/technician/tickets/assigned')
        .set('Authorization', `Bearer ${citizenToken}`);
      
      expect(res.status).toBe(403);
      expect(res.body).toHaveProperty('error');
    });
  });
  
  describe('TC-RBAC-004: Unauthenticated user accessing dashboard', () => {
    it('should deny access without token', async () => {
      const res = await request(app)
        .get('/api/technician/tickets/assigned');
      
      expect(res.status).toBe(401);
    });
  });
});

describe('PART 3: Ticket Visibility Tests', () => {
  
  describe('TC-VIS-001: Technician sees only assigned tickets', () => {
    it('should return only tickets assigned to technician', async () => {
      const res = await request(app)
        .get('/api/technician/tickets/assigned')
        .set('Authorization', `Bearer ${technicianToken}`);
      
      expect(res.status).toBe(200);
      expect(res.body.length).toBeGreaterThanOrEqual(1);
      
      // Verify all tickets are assigned to this technician
      res.body.forEach(ticket => {
        expect(ticket.assignmentDetails.technicianId).toBe(technicianUser._id.toString());
      });
    });
  });
  
  describe('TC-VIS-003: Technician cannot access other\'s ticket', () => {
    it('should deny access to unassigned ticket', async () => {
      const res = await request(app)
        .get(`/api/technician/tickets/${testTicket2._id}`)
        .set('Authorization', `Bearer ${technicianToken}`);
      
      expect(res.status).toBe(404);
      expect(res.body.error).toContain('not assigned to you');
    });
  });
  
  describe('TC-VIS-006: Citizen sees only own tickets', () => {
    it('should return only tickets created by citizen', async () => {
      const res = await request(app)
        .get('/api/grievances')
        .set('Authorization', `Bearer ${citizenToken}`);
      
      expect(res.status).toBe(200);
      
      // Verify all tickets belong to this citizen
      res.body.forEach(ticket => {
        expect(ticket.userId).toBe(citizenUser._id.toString());
      });
    });
  });
});

describe('PART 4: Ward Detection Tests', () => {
  
  describe('TC-WARD-001: Valid coordinates within ward', () => {
    it('should detect ward from valid coordinates', async () => {
      const res = await request(app)
        .post('/api/wards/detect')
        .set('Authorization', `Bearer ${citizenToken}`)
        .send({
          latitude: 20.88,
          longitude: 76.2
        });
      
      expect(res.status).toBe(200);
      expect(res.body).toHaveProperty('wardNumber');
      expect(res.body.wardNumber).not.toBe('Ward Not Found');
    });
  });
  
  describe('TC-WARD-002: Coordinates outside all wards', () => {
    it('should return Ward Not Found for invalid coordinates', async () => {
      const res = await request(app)
        .post('/api/wards/detect')
        .set('Authorization', `Bearer ${citizenToken}`)
        .send({
          latitude: 0,
          longitude: 0
        });
      
      expect(res.status).toBe(200);
      expect(res.body.wardNumber).toBe('Ward Not Found');
    });
  });
});

describe('PART 5: Form Validation Tests', () => {
  
  describe('TC-FORM-002: Submit without description', () => {
    it('should reject ticket without description', async () => {
      const res = await request(app)
        .post('/api/city-issues')
        .set('Authorization', `Bearer ${citizenToken}`)
        .send({
          location: { latitude: 20.88, longitude: 76.2 },
          address: 'Test Address',
          wardNumber: '1'
        });
      
      expect(res.status).toBe(400);
      expect(res.body.error).toContain('description');
    });
  });
  
  describe('TC-FORM-003: Submit without location', () => {
    it('should reject ticket without location', async () => {
      const res = await request(app)
        .post('/api/city-issues')
        .set('Authorization', `Bearer ${citizenToken}`)
        .send({
          description: 'Test description',
          address: 'Test Address',
          wardNumber: '1'
        });
      
      expect(res.status).toBe(400);
      expect(res.body.error).toContain('location');
    });
  });
  
  describe('TC-FORM-004: Submit without address', () => {
    it('should reject ticket without address', async () => {
      const res = await request(app)
        .post('/api/city-issues')
        .set('Authorization', `Bearer ${citizenToken}`)
        .send({
          description: 'Test description',
          location: { latitude: 20.88, longitude: 76.2 },
          wardNumber: '1'
        });
      
      expect(res.status).toBe(400);
      expect(res.body.error).toContain('address');
    });
  });
  
  describe('TC-FORM-005: Submit without ward', () => {
    it('should reject ticket without ward', async () => {
      const res = await request(app)
        .post('/api/city-issues')
        .set('Authorization', `Bearer ${citizenToken}`)
        .send({
          description: 'Test description',
          location: { latitude: 20.88, longitude: 76.2 },
          address: 'Test Address'
        });
      
      expect(res.status).toBe(400);
      expect(res.body.error).toContain('ward');
    });
  });
});

describe('PART 6: Security Tests', () => {
  
  describe('TC-SEC-001: XSS in description', () => {
    it('should sanitize XSS attempts', async () => {
      const res = await request(app)
        .post('/api/city-issues')
        .set('Authorization', `Bearer ${citizenToken}`)
        .send({
          description: '<script>alert("xss")</script>',
          location: { latitude: 20.88, longitude: 76.2 },
          address: 'Test Address',
          wardNumber: '1'
        });
      
      // Should either reject or sanitize
      if (res.status === 201) {
        expect(res.body.description).not.toContain('<script>');
      }
    });
  });
  
  describe('TC-SEC-006: Token in URL', () => {
    it('should not accept token from query params', async () => {
      const res = await request(app)
        .get(`/api/technician/tickets/assigned?token=${technicianToken}`);
      
      expect(res.status).toBe(401);
    });
  });
});

// Performance Tests
describe('Performance Tests', () => {
  
  it('should respond to ticket list within 1 second', async () => {
    const start = Date.now();
    
    await request(app)
      .get('/api/technician/tickets/assigned')
      .set('Authorization', `Bearer ${technicianToken}`);
    
    const duration = Date.now() - start;
    expect(duration).toBeLessThan(1000);
  });
  
  it('should handle concurrent requests', async () => {
    const requests = Array(10).fill().map(() =>
      request(app)
        .get('/api/technician/tickets/assigned')
        .set('Authorization', `Bearer ${technicianToken}`)
    );
    
    const responses = await Promise.all(requests);
    
    responses.forEach(res => {
      expect(res.status).toBe(200);
    });
  });
});

console.log(`
╔════════════════════════════════════════════════════════════╗
║         CityIntel AI - Automated Test Suite               ║
║                                                            ║
║  Run with: npm test                                        ║
║  Coverage: npm run test:coverage                           ║
║                                                            ║
║  Test Categories:                                          ║
║  - Authentication & Authorization                          ║
║  - Role-Based Access Control                               ║
║  - Ticket Visibility                                       ║
║  - Ward Detection                                          ║
║  - Form Validation                                         ║
║  - Security                                                ║
║  - Performance                                             ║
╚════════════════════════════════════════════════════════════╝
`);
