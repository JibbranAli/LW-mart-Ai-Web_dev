import { daysAgoISO } from '../utils/format';

// NOTE: plain-text passwords exist only because this is a mock. Supabase Auth will hash and own them.
export const usersSeed = [
  { id: 'u-001', name: 'Demo Customer', email: 'demo@lwmart.in', phone: '9876543210', password: 'Demo@123', role: 'customer', status: 'Active', createdAt: daysAgoISO(300), lastActiveAt: daysAgoISO(0), prefs: { orderEmails: true, offers: false } },
  { id: 'admin-001', name: 'LW Mart Admin', email: 'admin@lwmart.in', phone: '9000000001', password: 'Admin@123', role: 'admin', status: 'Active', createdAt: daysAgoISO(500), lastActiveAt: daysAgoISO(0), prefs: {} },
  { id: 'u-002', name: 'Priya Sharma', email: 'priya.sharma@example.com', phone: '9811122233', password: 'Priya@123', role: 'customer', status: 'Active', createdAt: daysAgoISO(240), lastActiveAt: daysAgoISO(2), prefs: {} },
  { id: 'u-003', name: 'Rohan Mehta', email: 'rohan.mehta@example.com', phone: '9922334455', password: 'Rohan@123', role: 'customer', status: 'Active', createdAt: daysAgoISO(210), lastActiveAt: daysAgoISO(5), prefs: {} },
  { id: 'u-004', name: 'Sneha Iyer', email: 'sneha.iyer@example.com', phone: '9845012345', password: 'Sneha@123', role: 'customer', status: 'Active', createdAt: daysAgoISO(180), lastActiveAt: daysAgoISO(1), prefs: {} },
  { id: 'u-005', name: 'Vikram Singh', email: 'vikram.singh@example.com', phone: '9718899001', password: 'Vikram@123', role: 'customer', status: 'Active', createdAt: daysAgoISO(160), lastActiveAt: daysAgoISO(12), prefs: {} },
  { id: 'u-006', name: 'Ananya Das', email: 'ananya.das@example.com', phone: '9830011223', password: 'Ananya@123', role: 'customer', status: 'Active', createdAt: daysAgoISO(120), lastActiveAt: daysAgoISO(3), prefs: {} },
  { id: 'u-007', name: 'Mohit Gupta', email: 'mohit.gupta@example.com', phone: '9650123456', password: 'Mohit@123', role: 'customer', status: 'Suspended', createdAt: daysAgoISO(110), lastActiveAt: daysAgoISO(60), prefs: {} },
  { id: 'u-008', name: 'Kavya Nair', email: 'kavya.nair@example.com', phone: '9447001122', password: 'Kavya@123', role: 'customer', status: 'Active', createdAt: daysAgoISO(90), lastActiveAt: daysAgoISO(4), prefs: {} },
  { id: 'u-009', name: 'Arjun Reddy', email: 'arjun.reddy@example.com', phone: '9704455667', password: 'Arjun@123', role: 'customer', status: 'Active', createdAt: daysAgoISO(70), lastActiveAt: daysAgoISO(25), prefs: {} },
  { id: 'u-010', name: 'Neha Bansal', email: 'neha.bansal@example.com', phone: '9876001234', password: 'Neha@1234', role: 'customer', status: 'Active', createdAt: daysAgoISO(40), lastActiveAt: daysAgoISO(0), prefs: {} },
  { id: 'u-011', name: 'Rahul Verma', email: 'rahul.verma@example.com', phone: '9919876543', password: 'Rahul@123', role: 'customer', status: 'Inactive', createdAt: daysAgoISO(30), lastActiveAt: daysAgoISO(29), prefs: {} },
  { id: 'u-012', name: 'Isha Chopra', email: 'isha.chopra@example.com', phone: '9988776655', password: 'Isha@1234', role: 'customer', status: 'Active', createdAt: daysAgoISO(14), lastActiveAt: daysAgoISO(1), prefs: {} },
];

const CITIES = [
  ['Mumbai', 'Maharashtra', '400053'], ['New Delhi', 'Delhi', '110001'], ['Bengaluru', 'Karnataka', '560034'],
  ['Hyderabad', 'Telangana', '500081'], ['Chennai', 'Tamil Nadu', '600028'], ['Kolkata', 'West Bengal', '700019'],
  ['Pune', 'Maharashtra', '411045'], ['Ahmedabad', 'Gujarat', '380015'], ['Jaipur', 'Rajasthan', '302017'],
  ['Kochi', 'Kerala', '682016'], ['Lucknow', 'Uttar Pradesh', '226010'], ['Chandigarh', 'Chandigarh', '160022'],
];

export const addressesSeed = [
  { id: 'a-001', userId: 'u-001', label: 'Home', name: 'Demo Customer', phone: '9876543210', line1: '402, Sea Breeze Apartments', line2: 'Linking Road, Bandra West', city: 'Mumbai', state: 'Maharashtra', pincode: '400050', isDefault: true },
  { id: 'a-002', userId: 'u-001', label: 'Office', name: 'Demo Customer', phone: '9876543210', line1: 'WeWork, Galaxy Business Park', line2: 'BKC, Bandra East', city: 'Mumbai', state: 'Maharashtra', pincode: '400051', isDefault: false },
  ...usersSeed
    .filter((u) => u.role === 'customer' && u.id !== 'u-001')
    .map((u, i) => {
      const [city, state, pincode] = CITIES[i % CITIES.length];
      return { id: `a-1${String(i).padStart(2, '0')}`, userId: u.id, label: 'Home', name: u.name, phone: u.phone, line1: `${12 + i * 7}, Green Park Residency`, line2: 'Main Road', city, state, pincode, isDefault: true };
    }),
];
