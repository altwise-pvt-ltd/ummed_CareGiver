// Dev demo data only, read by demoApi.js for the demo sign-in. Production builds leave it out;
// real parents get their data from the API (caregiverApi.js).

// Centres. b2 and b3 give staff authors from other centres a city on their byline.
export const branches = [
  { id: 'b1', name: 'Mahalaxmi Centre', city: 'Mumbai', phone: '022-2345 6789' },
  { id: 'b2', name: 'Kothrud Centre', city: 'Pune', phone: '020-2543 1122' },
  { id: 'b3', name: 'Dharampeth Centre', city: 'Nagpur', phone: '0712-254 7788' },
];

// Staff members (names and roles shown on posts, sessions and reports).
export const users = [
  { id: 'u1', name: 'Anita Desai', role: 'super_admin', branchId: null },
  { id: 'u2', name: 'Rahul Mehta', role: 'branch_admin', branchId: 'b1' },
  { id: 'u9', name: 'Dr. Arjun Bhatt', role: 'psychologist', branchId: 'b2' },
  { id: 'u11', name: 'Sunita Rane', role: 'branch_admin', branchId: 'b3' },
];

// Filled by caregiverMockData.js with the demo family's records.
export const children = [];
export const assessments = [];
export const sessions = [];
export const goals = [];
export const fees = [];
export const reports = [];
