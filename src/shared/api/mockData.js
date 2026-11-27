// Sample data only. Replace with API calls once the backend is ready.

export const branches = [
  { id: 'b1', name: 'Mahalaxmi Centre', city: 'Mumbai', head: 'Rahul Mehta', phone: '022-2345 6789', capacity: 120 },
  { id: 'b2', name: 'Kothrud Centre', city: 'Pune', head: 'Vikram Patil', phone: '020-2543 1122', capacity: 80 },
  { id: 'b3', name: 'Dharampeth Centre', city: 'Nagpur', head: 'Sunita Rane', phone: '0712-254 7788', capacity: 60 },
];

// Staff members (names and roles shown on posts, sessions and reports).
export const users = [
  { id: 'u1', name: 'Anita Desai', role: 'super_admin', branchId: null, phone: '98200 11111', joinedOn: '2015-06-01' },
  { id: 'u2', name: 'Rahul Mehta', role: 'branch_admin', branchId: 'b1', phone: '98200 22222', joinedOn: '2018-04-02' },
  { id: 'u3', name: 'Dr. Priya Nair', role: 'psychologist', branchId: 'b1', phone: '98200 33333', joinedOn: '2019-07-15' },
  { id: 'u4', name: 'Sameer Joshi', role: 'pt', branchId: 'b1', phone: '98200 44444', joinedOn: '2020-01-06' },
  { id: 'u5', name: 'Kavya Rao', role: 'ot', branchId: 'b1', phone: '98200 55555', joinedOn: '2021-03-01' },
  { id: 'u6', name: 'Farah Khan', role: 'speech', branchId: 'b1', phone: '98200 66666', joinedOn: '2021-08-16' },
  { id: 'u7', name: 'Meera Iyer', role: 'special_educator', branchId: 'b1', phone: '98200 77777', joinedOn: '2022-06-01' },
  { id: 'u8', name: 'Vikram Patil', role: 'branch_admin', branchId: 'b2', phone: '98220 88888', joinedOn: '2022-11-01' },
  { id: 'u9', name: 'Dr. Arjun Bhatt', role: 'psychologist', branchId: 'b2', phone: '98220 99999', joinedOn: '2023-02-13' },
  { id: 'u10', name: 'Sneha Pawar', role: 'ot', branchId: 'b2', phone: '98220 10101', joinedOn: '2024-07-01' },
  { id: 'u11', name: 'Sunita Rane', role: 'branch_admin', branchId: 'b3', phone: '98230 12121', joinedOn: '2023-09-04' },
  { id: 'u12', name: 'Nikhil Wagh', role: 'special_educator', branchId: 'b3', phone: '98230 13131', joinedOn: '2025-06-02' },
];

export const children = [
  { id: 'c1', name: 'Aarav Sharma', age: 6, gender: 'Male', concern: 'Autism Spectrum Disorder', branchId: 'b1', status: 'In Therapy', therapies: ['speech', 'ot'], parentName: 'Rohit Sharma', phone: '98190 10001', registeredOn: '2026-07-21' },
  { id: 'c2', name: 'Diya Patel', age: 4, gender: 'Female', concern: 'Speech Delay', branchId: 'b1', status: 'In Therapy', therapies: ['speech'], parentName: 'Kiran Patel', phone: '98190 10002', registeredOn: '2026-07-29' },
  { id: 'c3', name: 'Kabir Singh', age: 8, gender: 'Male', concern: 'Cerebral Palsy', branchId: 'b1', status: 'In Therapy', therapies: ['pt', 'ot'], parentName: 'Harpreet Singh', phone: '98190 10003', registeredOn: '2026-08-02' },
  { id: 'c4', name: 'Ananya Gupta', age: 7, gender: 'Female', concern: 'Learning Disability', branchId: 'b1', status: 'In Therapy', therapies: ['special_educator'], parentName: 'Pooja Gupta', phone: '98190 10004', registeredOn: '2026-08-10' },
  { id: 'c5', name: 'Vihaan Reddy', age: 5, gender: 'Male', concern: 'ADHD', branchId: 'b1', status: 'Assessment Pending', therapies: [], parentName: 'Srinivas Reddy', phone: '98190 10005', registeredOn: '2026-10-14' },
  { id: 'c6', name: 'Ishita Verma', age: 9, gender: 'Female', concern: 'Down Syndrome', branchId: 'b1', status: 'In Therapy', therapies: ['pt', 'speech', 'special_educator'], parentName: 'Alok Verma', phone: '98190 10006', registeredOn: '2026-06-18' },
  { id: 'c7', name: 'Arjun Kulkarni', age: 6, gender: 'Male', concern: 'Global Developmental Delay', branchId: 'b2', status: 'In Therapy', therapies: ['ot'], parentName: 'Manasi Kulkarni', phone: '98220 20001', registeredOn: '2026-08-05' },
  { id: 'c8', name: 'Saanvi Deshmukh', age: 3, gender: 'Female', concern: 'Speech Delay', branchId: 'b2', status: 'Assessment Pending', therapies: [], parentName: 'Amit Deshmukh', phone: '98220 20002', registeredOn: '2026-10-16' },
  { id: 'c9', name: 'Reyansh More', age: 10, gender: 'Male', concern: 'Dyslexia', branchId: 'b3', status: 'In Therapy', therapies: ['special_educator'], parentName: 'Sachin More', phone: '98230 30001', registeredOn: '2026-07-01' },
];

export const assessments = [
  { id: 'a1', childId: 'c1', type: 'Initial Assessment', psychologistId: 'u3', date: '2026-07-25', status: 'Completed', recommendations: ['speech', 'ot'], notes: 'Social communication difficulties; sensory sensitivities.' },
  { id: 'a2', childId: 'c2', type: 'Initial Assessment', psychologistId: 'u3', date: '2026-08-01', status: 'Completed', recommendations: ['speech'], notes: 'Expressive language delay.' },
  { id: 'a3', childId: 'c3', type: 'Initial Assessment', psychologistId: 'u3', date: '2026-08-06', status: 'Completed', recommendations: ['pt', 'ot'], notes: 'Spastic diplegia; needs gross and fine motor support.' },
  { id: 'a4', childId: 'c4', type: 'Initial Assessment', psychologistId: 'u3', date: '2026-08-14', status: 'Completed', recommendations: ['special_educator'], notes: 'Reading and math difficulties.' },
  { id: 'a5', childId: 'c5', type: 'Initial Assessment', psychologistId: 'u3', date: '2026-10-28', status: 'Scheduled', recommendations: [], notes: '' },
  { id: 'a6', childId: 'c6', type: 'Re-assessment', psychologistId: 'u3', date: '2026-11-02', status: 'Scheduled', recommendations: [], notes: 'Six-month review.' },
  { id: 'a7', childId: 'c7', type: 'Initial Assessment', psychologistId: 'u9', date: '2026-08-08', status: 'Completed', recommendations: ['ot'], notes: 'Fine motor and self-care delays.' },
  { id: 'a8', childId: 'c8', type: 'Initial Assessment', psychologistId: 'u9', date: '2026-10-30', status: 'Scheduled', recommendations: [], notes: '' },
];

export const sessions = [
  { id: 's1', childId: 'c1', therapy: 'speech', therapistId: 'u6', date: '2026-10-20', time: '10:00', status: 'Completed', notes: 'Worked on two-word requests.' },
  { id: 's2', childId: 'c1', therapy: 'ot', therapistId: 'u5', date: '2026-10-21', time: '11:00', status: 'Completed', notes: 'Sensory diet activities.' },
  { id: 's3', childId: 'c2', therapy: 'speech', therapistId: 'u6', date: '2026-10-22', time: '09:30', status: 'Scheduled', notes: '' },
  { id: 's4', childId: 'c3', therapy: 'pt', therapistId: 'u4', date: '2026-10-22', time: '12:00', status: 'Scheduled', notes: '' },
  { id: 's5', childId: 'c3', therapy: 'ot', therapistId: 'u5', date: '2026-10-23', time: '10:30', status: 'Scheduled', notes: '' },
  { id: 's6', childId: 'c4', therapy: 'special_educator', therapistId: 'u7', date: '2026-10-21', time: '14:00', status: 'Completed', notes: 'Phonics practice.' },
  { id: 's7', childId: 'c6', therapy: 'pt', therapistId: 'u4', date: '2026-10-19', time: '15:00', status: 'Cancelled', notes: 'Child unwell.' },
  { id: 's8', childId: 'c6', therapy: 'speech', therapistId: 'u6', date: '2026-10-24', time: '11:30', status: 'Scheduled', notes: '' },
  { id: 's9', childId: 'c6', therapy: 'special_educator', therapistId: 'u7', date: '2026-10-24', time: '15:30', status: 'Scheduled', notes: '' },
  { id: 's10', childId: 'c1', therapy: 'speech', therapistId: 'u6', date: '2026-10-27', time: '10:00', status: 'Scheduled', notes: '' },
  { id: 's11', childId: 'c7', therapy: 'ot', therapistId: 'u10', date: '2026-10-22', time: '10:00', status: 'Scheduled', notes: '' },
  { id: 's12', childId: 'c9', therapy: 'special_educator', therapistId: 'u12', date: '2026-10-21', time: '16:00', status: 'Completed', notes: 'Reading fluency drills.' },
];

export const goals = [
  { id: 'g1', childId: 'c1', therapy: 'speech', description: 'Use 2-word phrases to request items', targetDate: '2026-12-31', progress: 55, status: 'Active' },
  { id: 'g2', childId: 'c1', therapy: 'ot', description: 'Tolerate messy play for 5 minutes', targetDate: '2026-11-30', progress: 70, status: 'Active' },
  { id: 'g3', childId: 'c2', therapy: 'speech', description: 'Name 20 common objects', targetDate: '2026-12-15', progress: 40, status: 'Active' },
  { id: 'g4', childId: 'c3', therapy: 'pt', description: 'Walk 10 steps with walker independently', targetDate: '2027-01-31', progress: 30, status: 'Active' },
  { id: 'g5', childId: 'c3', therapy: 'ot', description: 'Hold crayon with tripod grasp', targetDate: '2026-12-31', progress: 100, status: 'Achieved' },
  { id: 'g6', childId: 'c4', therapy: 'special_educator', description: 'Read CVC words fluently', targetDate: '2026-12-20', progress: 65, status: 'Active' },
  { id: 'g7', childId: 'c6', therapy: 'speech', description: 'Answer simple "what" questions', targetDate: '2027-01-15', progress: 20, status: 'Active' },
  { id: 'g8', childId: 'c7', therapy: 'ot', description: 'Button a shirt independently', targetDate: '2026-12-31', progress: 45, status: 'Active' },
];

export const fees = [
  { id: 'f1', childId: 'c1', description: 'October therapy package', amount: 12000, dueDate: '2026-10-05', status: 'Paid', paidOn: '2026-10-03' },
  { id: 'f2', childId: 'c2', description: 'October therapy package', amount: 6000, dueDate: '2026-10-05', status: 'Paid', paidOn: '2026-10-05' },
  { id: 'f3', childId: 'c3', description: 'October therapy package', amount: 12000, dueDate: '2026-10-05', status: 'Overdue', paidOn: null },
  { id: 'f4', childId: 'c4', description: 'October therapy package', amount: 6000, dueDate: '2026-10-05', status: 'Paid', paidOn: '2026-10-01' },
  { id: 'f5', childId: 'c5', description: 'Initial assessment fee', amount: 3500, dueDate: '2026-10-28', status: 'Pending', paidOn: null },
  { id: 'f6', childId: 'c6', description: 'October therapy package', amount: 18000, dueDate: '2026-10-05', status: 'Pending', paidOn: null },
  { id: 'f7', childId: 'c7', description: 'October therapy package', amount: 6000, dueDate: '2026-10-05', status: 'Paid', paidOn: '2026-10-04' },
  { id: 'f8', childId: 'c8', description: 'Initial assessment fee', amount: 3500, dueDate: '2026-10-30', status: 'Pending', paidOn: null },
  { id: 'f9', childId: 'c9', description: 'October therapy package', amount: 6000, dueDate: '2026-10-05', status: 'Paid', paidOn: '2026-10-02' },
];

export const reports = [
  { id: 'r1', title: 'Quarterly Progress – Aarav Sharma', type: 'Progress Report', childId: 'c1', branchId: 'b1', generatedOn: '2026-10-01', generatedBy: 'u6' },
  { id: 'r2', title: 'Assessment Report – Kabir Singh', type: 'Assessment Report', childId: 'c3', branchId: 'b1', generatedOn: '2026-08-07', generatedBy: 'u3' },
  { id: 'r3', title: 'September Branch Summary', type: 'Branch Summary', childId: null, branchId: 'b1', generatedOn: '2026-10-01', generatedBy: 'u2' },
  { id: 'r4', title: 'September Fee Collection', type: 'Fee Report', childId: null, branchId: 'b1', generatedOn: '2026-10-02', generatedBy: 'u2' },
  { id: 'r5', title: 'Quarterly Progress – Arjun Kulkarni', type: 'Progress Report', childId: 'c7', branchId: 'b2', generatedOn: '2026-10-03', generatedBy: 'u10' },
];

