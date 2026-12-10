const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '..', '.env') });
const fs = require('fs');
const PDFDocument = require('pdfkit');
const connectDB = require('../config/db');
const User = require('../models/User');
const Temple = require('../models/Temple');
const Festival = require('../models/Festival');
const Donation = require('../models/Donation');
const FestivalContribution = require('../models/FestivalContribution');
const Expense = require('../models/Expense');
const FinancialReport = require('../models/FinancialReport');
const AuditLog = require('../models/AuditLog');
const { computeMonthlyReportData } = require('../services/financialService');
const { signTestPayload } = require('../services/paymentService');

const uploadDir = path.join(__dirname, '..', 'uploads');

const createSampleBillPdf = (filename, title, vendor, amount, dateStr) => {
  return new Promise((resolve) => {
    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir, { recursive: true });
    }
    const filePath = path.join(uploadDir, filename);
    const doc = new PDFDocument({ margin: 45, size: 'A5' });
    const stream = fs.createWriteStream(filePath);
    doc.pipe(stream);

    doc.rect(0, 0, doc.page.width, 60).fill('#0F3D2E');
    doc.fillColor('#FFFFFF').font('Helvetica-Bold').fontSize(15).text('TAX INVOICE / SUPPORTING BILL', 40, 22);
    doc.y = 80;
    doc.fillColor('#1F2421').font('Helvetica-Bold').fontSize(12).text(vendor, 40);
    doc.moveDown(0.5);
    doc.font('Helvetica').fontSize(10).text(`Description: ${title}`);
    doc.text(`Invoice Date: ${dateStr}`);
    doc.text(`Reference File: ${filename}`);
    doc.moveDown(0.8);
    doc.font('Helvetica-Bold').fontSize(13).fillColor('#0F3D2E').text(`Total Billed Amount: INR ${amount.toLocaleString('en-IN')}.00`);
    doc.moveDown(1);
    doc.font('Helvetica').fontSize(8.5).fillColor('#5A6560').text('Uploaded to TempleTrust Financial Transparency Ledger for verification.');
    doc.end();

    stream.on('finish', () => resolve(filename));
  });
};

const daysAgo = (days) => {
  const d = new Date();
  d.setDate(d.getDate() - days);
  return d;
};

const seedDatabase = async () => {
  await connectDB();

  const shouldReset = process.argv.includes('--reset');
  const existingUsers = await User.countDocuments();

  if (existingUsers > 0 && !shouldReset) {
    console.log('Database already contains seeded records. Run with --reset to re-seed.');
    process.exit(0);
  }

  console.log('Clearing existing collections...');
  await Promise.all([
    User.deleteMany({}),
    Temple.deleteMany({}),
    Festival.deleteMany({}),
    Donation.deleteMany({}),
    FestivalContribution.deleteMany({}),
    Expense.deleteMany({}),
    FinancialReport.deleteMany({}),
    AuditLog.deleteMany({}),
  ]);

  console.log('Seeding users...');
  const passwordHash = await User.hashPassword('Password@123');

  const [primaryAdmin, trusteeAdmin, auditor, devotee1, devotee2] = await User.create([
    {
      name: 'Raghavan Sundaram',
      email: 'admin@templetrust.org',
      passwordHash,
      role: 'admin',
      phone: '+91 98400 11223',
    },
    {
      name: 'Meenakshi Venkataraman',
      email: 'trustee@templetrust.org',
      passwordHash,
      role: 'admin',
      phone: '+91 98400 22334',
    },
    {
      name: 'CA Narayanan Krishnan',
      email: 'auditor@templetrust.org',
      passwordHash,
      role: 'auditor',
      phone: '+91 98400 33445',
    },
    {
      name: 'Arjun Iyer',
      email: 'devotee@templetrust.org',
      passwordHash,
      role: 'devotee',
      phone: '+91 98400 44556',
    },
    {
      name: 'Priya Subramanian',
      email: 'priya@templetrust.org',
      passwordHash,
      role: 'devotee',
      phone: '+91 98400 55667',
    },
  ]);

  console.log('Seeding temples...');
  const [kapaleeshwarar, meenakshi, brihadeeswarar, murugan] = await Temple.create([
    {
      name: 'Sri Kapaleeshwarar Temple Trust',
      location: 'Chennai, Tamil Nadu',
      address: '234, Ramakrishna Mutt Road, Mylapore, Chennai, Tamil Nadu 600004',
      deity: 'Lord Shiva & Goddess Karpagambal',
      establishedYear: '7th Century CE',
      description:
        'Historic Dravidian temple in Mylapore committed to full financial transparency for daily annadhanam, gopuram conservation, and community veda patasala programs.',
      image: '/temple-kapaleeshwarar',
      contactDetails: {
        phone: '+91 44 2464 1670',
        email: 'trust@kapaleeshwarar.org',
        website: 'https://templetrust.org/kapaleeshwarar',
        trusteeName: 'Raghavan Sundaram',
      },
      status: 'active',
      createdBy: primaryAdmin._id,
    },
    {
      name: 'Madurai Meenakshi Amman Annadhanam Trust',
      location: 'Madurai, Tamil Nadu',
      address: 'Madurai Main, Madurai, Tamil Nadu 625001',
      deity: 'Goddess Meenakshi & Lord Sundareswarar',
      establishedYear: '12th Century CE',
      description:
        'Dedicated endowment supporting daily free meals (Annadhanam) for thousands of pilgrims, heritage stone preservation, and traditional music & cultural education.',
      image: '/temple-meenakshi',
      contactDetails: {
        phone: '+91 452 234 4360',
        email: 'office@meenakshitrust.org',
        website: 'https://templetrust.org/meenakshi',
        trusteeName: 'Meenakshi Venkataraman',
      },
      status: 'active',
      createdBy: primaryAdmin._id,
    },
    {
      name: 'Thanjavur Brihadeeswarar Heritage Foundation',
      location: 'Thanjavur, Tamil Nadu',
      address: 'Membalam Road, Balaganapathy Nagar, Thanjavur, Tamil Nadu 613007',
      deity: 'Lord Brihadeeswarar (Peruvudaiyar)',
      establishedYear: '1010 CE',
      description:
        'Preserving Chola-era temple traditions, daily pooja sponsorships, eco-friendly illumination, and rural student scholarships with verifiable receipts.',
      image: '/temple-brihadeeswarar',
      contactDetails: {
        phone: '+91 4362 274 677',
        email: 'heritage@thanjavurtrust.org',
        website: 'https://templetrust.org/brihadeeswarar',
        trusteeName: 'Raghavan Sundaram',
      },
      status: 'active',
      createdBy: trusteeAdmin._id,
    },
    {
      name: 'Palani Dhandayuthapani Seva Kendra',
      location: 'Palani, Tamil Nadu',
      address: 'Adivaram, Palani Hill Foot, Dindigul District, Tamil Nadu 624601',
      deity: 'Lord Murugan (Dhandayuthapani)',
      establishedYear: '9th Century CE',
      description:
        'Facilitating transparent pilgrim welfare facilities, hill-path drinking water stations, medical aid camps, and festival arrangements.',
      image: '/temple-palani',
      contactDetails: {
        phone: '+91 4545 242 236',
        email: 'seva@palanitrust.org',
        website: 'https://templetrust.org/palani',
        trusteeName: 'Meenakshi Venkataraman',
      },
      status: 'active',
      createdBy: trusteeAdmin._id,
    },
  ]);

  console.log('Seeding festivals...');
  const [pongal, tamilNewYear, diwali, navaratri, annualBrahmotsavam] = await Festival.create([
    {
      name: 'Pongal Festival & Harvest Annadhanam',
      templeId: kapaleeshwarar._id,
      description:
        'Four-day harvest celebration featuring sacred Pongal offerings, traditional folk music, and community Annadhanam for 8,000+ devotees.',
      targetAmount: 250000,
      startDate: daysAgo(5),
      endDate: daysAgo(-25),
      banner: 'pongal',
      status: 'active',
      createdBy: primaryAdmin._id,
    },
    {
      name: 'Tamil New Year (Puthandu) Special Pooja',
      templeId: meenakshi._id,
      description:
        'Panchangam reading, floral alankaram, and charity distribution of educational kits to local school students.',
      targetAmount: 180000,
      startDate: daysAgo(-15),
      endDate: daysAgo(-45),
      banner: 'puthandu',
      status: 'upcoming',
      createdBy: trusteeAdmin._id,
    },
    {
      name: 'Diwali Deepam & Oil Lamp Seva',
      templeId: brihadeeswarar._id,
      description:
        'Lighting 10,008 clay lamps across the temple prakaram along with evening cultural recitals and sweet prasadam distribution.',
      targetAmount: 150000,
      startDate: daysAgo(45),
      endDate: daysAgo(35),
      banner: 'diwali',
      status: 'completed',
      createdBy: primaryAdmin._id,
    },
    {
      name: 'Navaratri Kolu & Vidya Charity',
      templeId: kapaleeshwarar._id,
      description:
        'Nine nights of Devi worship, traditional Kolu display, classical concerts, and Saraswati Puja student scholarships.',
      targetAmount: 300000,
      startDate: daysAgo(12),
      endDate: daysAgo(-18),
      banner: 'navaratri',
      status: 'active',
      createdBy: primaryAdmin._id,
    },
    {
      name: 'Annual Temple Brahmotsavam',
      templeId: murugan._id,
      description:
        'Grand ten-day chariot procession, pilgrim drinking water booths, medical camp, and temple illumination.',
      targetAmount: 400000,
      startDate: daysAgo(2),
      endDate: daysAgo(-20),
      banner: 'brahmotsavam',
      status: 'active',
      createdBy: trusteeAdmin._id,
    },
  ]);

  console.log('Seeding donations...');
  const donationSamples = [
    {
      donationId: 'TT-DON-2026-100101',
      userId: devotee1._id,
      templeId: kapaleeshwarar._id,
      festivalId: pongal._id,
      amount: 25000,
      purpose: 'Festival Contributions',
      paymentDate: daysAgo(3),
      anonymous: false,
      donorNameSnapshot: devotee1.name,
      paymentStatus: 'verified',
      notes: 'For Pongal Annadhanam meals',
    },
    {
      donationId: 'TT-DON-2026-100102',
      userId: devotee2._id,
      templeId: kapaleeshwarar._id,
      festivalId: null,
      amount: 51000,
      purpose: 'Annadhanam',
      paymentDate: daysAgo(8),
      anonymous: false,
      donorNameSnapshot: devotee2.name,
      paymentStatus: 'verified',
      notes: 'Monthly Annadhanam sponsorship',
    },
    {
      donationId: 'TT-DON-2026-100103',
      userId: devotee1._id,
      templeId: meenakshi._id,
      festivalId: null,
      amount: 75000,
      purpose: 'Temple Renovation',
      paymentDate: daysAgo(14),
      anonymous: true,
      donorNameSnapshot: devotee1.name,
      paymentStatus: 'verified',
      notes: 'Mandapam restoration support',
    },
    {
      donationId: 'TT-DON-2026-100104',
      userId: devotee2._id,
      templeId: kapaleeshwarar._id,
      festivalId: navaratri._id,
      amount: 45000,
      purpose: 'Festival Contributions',
      paymentDate: daysAgo(10),
      anonymous: false,
      donorNameSnapshot: devotee2.name,
      paymentStatus: 'verified',
      notes: 'Navaratri Kolu & Music',
    },
    {
      donationId: 'TT-DON-2026-100105',
      userId: devotee1._id,
      templeId: brihadeeswarar._id,
      festivalId: diwali._id,
      amount: 60000,
      purpose: 'Festival Contributions',
      paymentDate: daysAgo(40),
      anonymous: false,
      donorNameSnapshot: devotee1.name,
      paymentStatus: 'verified',
      notes: 'Deepam Oil Lamps',
    },
    {
      donationId: 'TT-DON-2026-100106',
      userId: devotee2._id,
      templeId: brihadeeswarar._id,
      festivalId: null,
      amount: 35000,
      purpose: 'Education and Charity',
      paymentDate: daysAgo(35),
      anonymous: false,
      donorNameSnapshot: devotee2.name,
      paymentStatus: 'verified',
      notes: 'Rural school library fund',
    },
    {
      donationId: 'TT-DON-2026-100107',
      userId: devotee1._id,
      templeId: murugan._id,
      festivalId: annualBrahmotsavam._id,
      amount: 85000,
      purpose: 'Festival Contributions',
      paymentDate: daysAgo(2),
      anonymous: false,
      donorNameSnapshot: devotee1.name,
      paymentStatus: 'verified',
      notes: 'Pilgrim water & medical aid during Brahmotsavam',
    },
    {
      donationId: 'TT-DON-2026-100108',
      userId: devotee2._id,
      templeId: meenakshi._id,
      festivalId: null,
      amount: 21000,
      purpose: 'Daily Pooja',
      paymentDate: daysAgo(62),
      anonymous: true,
      donorNameSnapshot: devotee2.name,
      paymentStatus: 'verified',
      notes: 'Daily Abhishekam materials',
    },
    {
      donationId: 'TT-DON-2026-100109',
      userId: devotee1._id,
      templeId: kapaleeshwarar._id,
      festivalId: null,
      amount: 40000,
      purpose: 'General Temple Maintenance',
      paymentDate: daysAgo(68),
      anonymous: false,
      donorNameSnapshot: devotee1.name,
      paymentStatus: 'verified',
      notes: 'Solar lighting maintenance',
    },
    {
      donationId: 'TT-DON-2026-100110',
      userId: devotee2._id,
      templeId: murugan._id,
      festivalId: null,
      amount: 15000,
      purpose: 'Daily Pooja',
      paymentDate: daysAgo(95),
      anonymous: false,
      donorNameSnapshot: devotee2.name,
      paymentStatus: 'verified',
      notes: 'Flower garland seva',
    },
    {
      donationId: 'TT-DON-2026-100111',
      userId: devotee1._id,
      templeId: kapaleeshwarar._id,
      festivalId: pongal._id,
      amount: 5000,
      purpose: 'Festival Contributions',
      paymentDate: daysAgo(1),
      anonymous: false,
      donorNameSnapshot: devotee1.name,
      paymentStatus: 'pending',
      notes: 'Incomplete checkout test record',
    },
    {
      donationId: 'TT-DON-2026-100112',
      userId: devotee2._id,
      templeId: meenakshi._id,
      festivalId: null,
      amount: 2500,
      purpose: 'Annadhanam',
      paymentDate: daysAgo(4),
      anonymous: false,
      donorNameSnapshot: devotee2.name,
      paymentStatus: 'failed',
      notes: 'Gateway timeout test record',
    },
  ];

  const createdDonations = [];
  for (let i = 0; i < donationSamples.length; i += 1) {
    const sample = donationSamples[i];
    const orderId = `order_seed_${1000 + i}`;
    const paymentId = sample.paymentStatus === 'verified' ? `pay_seed_${2000 + i}` : undefined;
    const paymentSignature = paymentId ? signTestPayload(orderId, paymentId) : undefined;

    const doc = await Donation.create({
      ...sample,
      orderId,
      ...(paymentId ? { paymentId, paymentSignature } : {}),
    });
    createdDonations.push(doc);

    if (doc.paymentStatus === 'verified' && doc.festivalId) {
      await FestivalContribution.create({
        festivalId: doc.festivalId,
        donationId: doc._id,
        donorId: doc.userId,
        templeId: doc.templeId,
        amount: doc.amount,
        anonymous: doc.anonymous,
      });
    }
  }

  console.log('Generating sample expense bill PDFs & seeding expenses...');
  const billFiles = [
    {
      file: 'seed-bill-annadhanam-rice.pdf',
      title: 'Organic Rice, Pulses & Ghee for Daily Annadhanam',
      vendor: 'Cauvery Agro Traders, Chennai',
      amount: 32000,
      date: daysAgo(6).toDateString(),
    },
    {
      file: 'seed-bill-electricity.pdf',
      title: 'Temple Complex & Prakaram Electricity Utility Bill',
      vendor: 'TANGEDCO Mylapore Division',
      amount: 18500,
      date: daysAgo(11).toDateString(),
    },
    {
      file: 'seed-bill-diwali-lamps.pdf',
      title: '10,008 Earthen Clay Lamps & Sesame Oil',
      vendor: 'Thanjavur Artisan Cooperative',
      amount: 28000,
      date: daysAgo(38).toDateString(),
    },
    {
      file: 'seed-bill-renovation.pdf',
      title: 'Mandapam Stone Cleaning & Lime Plastering',
      vendor: 'Sthapati Heritage Conservation Works',
      amount: 42000,
      date: daysAgo(12).toDateString(),
    },
    {
      file: 'seed-bill-salaries.pdf',
      title: 'Temple Archakas & Maintenance Staff Monthly Honorarium',
      vendor: 'Temple Payroll Disbursement Register',
      amount: 38000,
      date: daysAgo(32).toDateString(),
    },
    {
      file: 'seed-bill-pending-pongal.pdf',
      title: 'Pongal Pandal & Pilgrim Shade Arrangements',
      vendor: 'Sri Murugan Tent & Sound Services',
      amount: 26500,
      date: daysAgo(1).toDateString(),
    },
    {
      file: 'seed-bill-pooja-flowers.pdf',
      title: 'Daily Pooja Flowers, Camphor & Sandalwood Paste',
      vendor: 'Mylapore Pushpa Angadi',
      amount: 12400,
      date: daysAgo(2).toDateString(),
    },
  ];

  for (const b of billFiles) {
    await createSampleBillPdf(b.file, b.title, b.vendor, b.amount, b.date);
  }

  await Expense.create([
    {
      expenseId: 'TT-EXP-2026-500101',
      templeId: kapaleeshwarar._id,
      category: 'Annadhanam',
      title: 'Organic Rice, Pulses & Ghee for Daily Annadhanam',
      amount: 32000,
      expenseDate: daysAgo(6),
      description: 'Monthly procurement of raw food grains and cooking oil for serving 400 free meals daily.',
      billDocument: {
        filename: 'seed-bill-annadhanam-rice.pdf',
        originalName: 'cauvery-agro-invoice-101.pdf',
        mimeType: 'application/pdf',
        url: '/api/expenses/bill/seed-bill-annadhanam-rice.pdf',
      },
      status: 'Approved',
      submittedBy: primaryAdmin._id,
      verifiedBy: trusteeAdmin._id,
      verificationDate: daysAgo(5),
      verificationRemarks: 'Invoice verified against stock register.',
    },
    {
      expenseId: 'TT-EXP-2026-500102',
      templeId: kapaleeshwarar._id,
      category: 'Electricity and Water',
      title: 'Temple Complex & Prakaram Electricity Utility Bill',
      amount: 18500,
      expenseDate: daysAgo(11),
      description: 'Bi-monthly TANGEDCO electricity bill for sanctum lighting, water pumps, and annadhanam hall.',
      billDocument: {
        filename: 'seed-bill-electricity.pdf',
        originalName: 'tangedco-utility-bill.pdf',
        mimeType: 'application/pdf',
        url: '/api/expenses/bill/seed-bill-electricity.pdf',
      },
      status: 'Approved',
      submittedBy: primaryAdmin._id,
      verifiedBy: trusteeAdmin._id,
      verificationDate: daysAgo(10),
      verificationRemarks: 'Utility meter reading matched.',
    },
    {
      expenseId: 'TT-EXP-2026-500103',
      templeId: brihadeeswarar._id,
      festivalId: diwali._id,
      category: 'Festival Arrangements',
      title: '10,008 Earthen Clay Lamps & Sesame Oil',
      amount: 28000,
      expenseDate: daysAgo(38),
      description: 'Procured handmade earthen lamps from local potters and cold-pressed sesame oil for Diwali Deepam.',
      billDocument: {
        filename: 'seed-bill-diwali-lamps.pdf',
        originalName: 'thanjavur-artisan-bill.pdf',
        mimeType: 'application/pdf',
        url: '/api/expenses/bill/seed-bill-diwali-lamps.pdf',
      },
      status: 'Approved',
      submittedBy: trusteeAdmin._id,
      verifiedBy: primaryAdmin._id,
      verificationDate: daysAgo(37),
      verificationRemarks: 'Delivered and verified during festival.',
    },
    {
      expenseId: 'TT-EXP-2026-500104',
      templeId: meenakshi._id,
      category: 'Renovation',
      title: 'Mandapam Stone Cleaning & Lime Plastering',
      amount: 42000,
      expenseDate: daysAgo(12),
      description: 'Traditional lime mortar conservation and non-abrasive cleaning of outer mandapam pillars.',
      billDocument: {
        filename: 'seed-bill-renovation.pdf',
        originalName: 'sthapati-heritage-bill.pdf',
        mimeType: 'application/pdf',
        url: '/api/expenses/bill/seed-bill-renovation.pdf',
      },
      status: 'Approved',
      submittedBy: primaryAdmin._id,
      verifiedBy: trusteeAdmin._id,
      verificationDate: daysAgo(11),
      verificationRemarks: 'Conservation engineer sign-off attached.',
    },
    {
      expenseId: 'TT-EXP-2026-500105',
      templeId: brihadeeswarar._id,
      category: 'Employee Salaries',
      title: 'Temple Archakas & Maintenance Staff Monthly Honorarium',
      amount: 38000,
      expenseDate: daysAgo(32),
      description: 'Monthly salaries disbursed via bank transfer to priests, security, and sanitation staff.',
      billDocument: {
        filename: 'seed-bill-salaries.pdf',
        originalName: 'payroll-register-nov.pdf',
        mimeType: 'application/pdf',
        url: '/api/expenses/bill/seed-bill-salaries.pdf',
      },
      status: 'Approved',
      submittedBy: primaryAdmin._id,
      verifiedBy: trusteeAdmin._id,
      verificationDate: daysAgo(31),
      verificationRemarks: 'Bank disbursement sheet verified.',
    },
    {
      expenseId: 'TT-EXP-2026-500106',
      templeId: kapaleeshwarar._id,
      festivalId: pongal._id,
      category: 'Festival Arrangements',
      title: 'Pongal Pandal & Pilgrim Shade Arrangements',
      amount: 26500,
      expenseDate: daysAgo(1),
      description: 'Temporary shade canopy, queue barricades, and drinking water dispensers for Pongal devotees.',
      billDocument: {
        filename: 'seed-bill-pending-pongal.pdf',
        originalName: 'pandal-quote-invoice.pdf',
        mimeType: 'application/pdf',
        url: '/api/expenses/bill/seed-bill-pending-pongal.pdf',
      },
      status: 'Pending Verification',
      submittedBy: primaryAdmin._id,
    },
    {
      expenseId: 'TT-EXP-2026-500107',
      templeId: murugan._id,
      category: 'Pooja Materials',
      title: 'Daily Pooja Flowers, Camphor & Sandalwood Paste',
      amount: 12400,
      expenseDate: daysAgo(2),
      description: 'Weekly procurement of fresh jasmine garlands, pure camphor, and vibhuti.',
      billDocument: {
        filename: 'seed-bill-pooja-flowers.pdf',
        originalName: 'pushpa-angadi-receipt.pdf',
        mimeType: 'application/pdf',
        url: '/api/expenses/bill/seed-bill-pooja-flowers.pdf',
      },
      status: 'Pending Verification',
      submittedBy: primaryAdmin._id,
    },
    {
      expenseId: 'TT-EXP-2026-500108',
      templeId: meenakshi._id,
      category: 'Temple Maintenance',
      title: 'Duplicate Audio Speaker Rental Claim',
      amount: 9500,
      expenseDate: daysAgo(15),
      description: 'Submitted duplicate vendor quote without GST invoice.',
      billDocument: { filename: '', originalName: '', mimeType: '', url: '' },
      status: 'Rejected',
      submittedBy: primaryAdmin._id,
      verifiedBy: trusteeAdmin._id,
      verificationDate: daysAgo(14),
      verificationRemarks: 'Rejected: Missing itemized tax invoice and overlaps with annual AV contract.',
    },
  ]);

  console.log('Generating initial Monthly Financial Report...');
  const now = new Date();
  const reportData = await computeMonthlyReportData({
    templeId: 'all',
    month: now.getMonth() + 1,
    year: now.getFullYear(),
  });

  await FinancialReport.create({
    ...reportData,
    verificationInfo: {
      verifiedTransactionsOnly: true,
      generatedBy: primaryAdmin._id,
      generatedByName: primaryAdmin.name,
      disclaimer:
        'Published figures reflect recorded and verified platform transactions and are not automatically an independently certified audit.',
    },
    status: 'published',
  });

  await AuditLog.create([
    {
      action: 'SYSTEM_SEEDED',
      entityType: 'Audit',
      entityId: 'INITIAL_LEDGER',
      performedBy: primaryAdmin._id,
      actorRole: 'admin',
      actorName: primaryAdmin.name,
      details: { message: 'Initial TempleTrust transparent ledger seeded.' },
    },
  ]);

  console.log('Seed complete! Demo accounts (Password: Password@123):');
  console.log('  Admin 1: admin@templetrust.org');
  console.log('  Admin 2: trustee@templetrust.org');
  console.log('  Auditor: auditor@templetrust.org');
  console.log('  Devotee: devotee@templetrust.org');
  process.exit(0);
};

seedDatabase().catch((err) => {
  console.error('Seed error:', err);
  process.exit(1);
});
