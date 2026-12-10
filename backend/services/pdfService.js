const PDFDocument = require('pdfkit');

const COLORS = {
  green: '#0F3D2E',
  gold: '#C59B27',
  ivory: '#FAF7F0',
  charcoal: '#1F2421',
  muted: '#5A6560',
  border: '#E2DDD0',
  saffron: '#D97724',
};

const formatINR = (amount) => {
  return `INR ${Number(amount || 0).toLocaleString('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
};

const formatDate = (dateVal) => {
  if (!dateVal) return 'N/A';
  return new Date(dateVal).toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
};

const drawHeader = (doc, title, subtitle) => {
  doc.rect(0, 0, doc.page.width, 95).fill(COLORS.green);
  doc.rect(0, 95, doc.page.width, 5).fill(COLORS.gold);

  doc
    .fillColor('#FFFFFF')
    .font('Helvetica-Bold')
    .fontSize(22)
    .text('TEMPLETRUST', 50, 26);

  doc
    .fillColor('#E8DFC5')
    .font('Helvetica')
    .fontSize(10)
    .text('Temple Donation Transparency & Financial Management Platform', 50, 54);

  doc
    .fillColor(COLORS.gold)
    .font('Helvetica-Bold')
    .fontSize(12)
    .text(title, 50, 30, { align: 'right', width: doc.page.width - 100 });

  doc
    .fillColor('#E8DFC5')
    .font('Helvetica')
    .fontSize(9)
    .text(subtitle, 50, 48, { align: 'right', width: doc.page.width - 100 });

  doc.moveDown(3);
  doc.y = 122;
};

const drawFooterDisclaimer = (doc) => {
  const bottomY = doc.page.height - 65;
  doc
    .strokeColor(COLORS.border)
    .lineWidth(1)
    .moveTo(50, bottomY)
    .lineTo(doc.page.width - 50, bottomY)
    .stroke();

  doc
    .fillColor(COLORS.muted)
    .font('Helvetica')
    .fontSize(8)
    .text(
      'Disclaimer: Published figures and receipts reflect recorded and verified platform transactions on TempleTrust and are not automatically an independently certified statutory audit.',
      50,
      bottomY + 10,
      { width: doc.page.width - 100, align: 'center' }
    );
};

const generateDonationReceiptPdf = (donation, res) => {
  const doc = new PDFDocument({ margin: 50, size: 'A4' });

  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader(
    'Content-Disposition',
    `attachment; filename="TempleTrust-Receipt-${donation.donationId}.pdf"`
  );

  doc.pipe(res);

  drawHeader(doc, 'OFFICIAL DONATION RECEIPT', `Receipt ID: ${donation.donationId}`);

  // Highlight amount card
  const boxTop = doc.y;
  doc
    .roundedRect(50, boxTop, doc.page.width - 100, 74, 8)
    .fillAndStroke(COLORS.ivory, COLORS.gold);

  doc
    .fillColor(COLORS.muted)
    .font('Helvetica-Bold')
    .fontSize(9)
    .text('VERIFIED CONTRIBUTION AMOUNT', 70, boxTop + 14);

  doc
    .fillColor(COLORS.green)
    .font('Helvetica-Bold')
    .fontSize(24)
    .text(formatINR(donation.amount), 70, boxTop + 30);

  doc
    .fillColor(COLORS.saffron)
    .font('Helvetica-Bold')
    .fontSize(10)
    .text(`STATUS: ${String(donation.paymentStatus).toUpperCase()}`, 70, boxTop + 36, {
      align: 'right',
      width: doc.page.width - 140,
    });

  doc.y = boxTop + 95;

  const templeName = donation.templeId?.name || 'Registered Temple';
  const templeLocation = donation.templeId?.location || '';
  const donorDisplay = donation.anonymous
    ? 'Anonymous Devotee'
    : donation.donorNameSnapshot || donation.userId?.name || 'Devotee';

  const rows = [
    ['Donation Reference ID', donation.donationId],
    ['Payment Gateway Transaction ID', donation.paymentId || 'N/A'],
    ['Gateway Order Reference', donation.orderId || 'N/A'],
    ['Payment Date', formatDate(donation.paymentDate || donation.createdAt)],
    ['Temple Name', templeName],
    ['Temple Location', templeLocation || 'India'],
    ['Donor Name', donorDisplay],
    ['Donation Purpose', donation.purpose],
    ['Festival Campaign', donation.festivalId?.name || 'General / Non-Festival'],
    ['Anonymous Contribution', donation.anonymous ? 'Yes (Publicly Hidden)' : 'No'],
  ];

  doc
    .fillColor(COLORS.green)
    .font('Helvetica-Bold')
    .fontSize(13)
    .text('Transaction Details', 50, doc.y);

  doc.moveDown(0.6);

  rows.forEach(([label, value], index) => {
    const rowY = doc.y;
    if (index % 2 === 0) {
      doc.rect(50, rowY - 4, doc.page.width - 100, 24).fill('#F6F4EE');
    }
    doc
      .fillColor(COLORS.muted)
      .font('Helvetica-Bold')
      .fontSize(10)
      .text(label, 60, rowY + 2, { width: 200 });
    doc
      .fillColor(COLORS.charcoal)
      .font('Helvetica')
      .fontSize(10)
      .text(String(value), 270, rowY + 2, { width: doc.page.width - 330 });
    doc.y = rowY + 24;
  });

  if (donation.notes) {
    doc.moveDown(0.8);
    doc
      .fillColor(COLORS.muted)
      .font('Helvetica-Bold')
      .fontSize(10)
      .text('Donor Note:', 50);
    doc
      .fillColor(COLORS.charcoal)
      .font('Helvetica')
      .fontSize(10)
      .text(donation.notes, 50);
  }

  doc.moveDown(1.5);
  doc
    .fillColor(COLORS.green)
    .font('Helvetica-Bold')
    .fontSize(10)
    .text('Thank you for supporting transparent temple stewardship.', 50);

  drawFooterDisclaimer(doc);
  doc.end();
};

const generateMonthlyReportPdf = (report, templeName, res) => {
  const doc = new PDFDocument({ margin: 50, size: 'A4' });
  const monthLabel = new Date(report.year, report.month - 1, 1).toLocaleString('en-IN', {
    month: 'long',
    year: 'numeric',
  });

  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader(
    'Content-Disposition',
    `attachment; filename="TempleTrust-Monthly-Report-${report.year}-${String(report.month).padStart(2, '0')}.pdf"`
  );

  doc.pipe(res);
  drawHeader(doc, 'MONTHLY FINANCIAL REPORT', `${templeName} | ${monthLabel}`);

  const summaryItems = [
    ['Opening Recorded Balance', formatINR(report.openingBalance)],
    ['Total Verified Donations', formatINR(report.totalDonations)],
    ['Total Approved Expenses', formatINR(report.totalApprovedExpenses)],
    ['Pending Expenses (Not Deducted)', formatINR(report.pendingExpensesAmount || 0)],
    ['Closing Recorded Balance', formatINR(report.closingBalance)],
  ];

  doc
    .fillColor(COLORS.green)
    .font('Helvetica-Bold')
    .fontSize(13)
    .text('Executive Financial Summary', 50, doc.y);

  doc.moveDown(0.5);
  summaryItems.forEach(([label, val], idx) => {
    const y = doc.y;
    const isClosing = idx === summaryItems.length - 1;
    if (isClosing) {
      doc.rect(50, y - 4, doc.page.width - 100, 26).fill(COLORS.green);
      doc.fillColor('#FFFFFF').font('Helvetica-Bold').fontSize(10.5).text(label, 60, y + 3);
      doc
        .fillColor(COLORS.gold)
        .font('Helvetica-Bold')
        .fontSize(10.5)
        .text(val, 270, y + 3, { align: 'right', width: doc.page.width - 330 });
      doc.y = y + 28;
    } else {
      if (idx % 2 === 0) doc.rect(50, y - 4, doc.page.width - 100, 24).fill('#F6F4EE');
      doc.fillColor(COLORS.muted).font('Helvetica-Bold').fontSize(10).text(label, 60, y + 2);
      doc
        .fillColor(COLORS.charcoal)
        .font('Helvetica-Bold')
        .fontSize(10)
        .text(val, 270, y + 2, { align: 'right', width: doc.page.width - 330 });
      doc.y = y + 24;
    }
  });

  doc.moveDown(1);
  doc
    .fillColor(COLORS.green)
    .font('Helvetica-Bold')
    .fontSize(12)
    .text('Category-Wise Approved Expenses', 50, doc.y);
  doc.moveDown(0.4);

  if (!report.categoryBreakdown || report.categoryBreakdown.length === 0) {
    doc.fillColor(COLORS.muted).font('Helvetica').fontSize(10).text('No approved expenses recorded in this period.');
  } else {
    report.categoryBreakdown.forEach((item, idx) => {
      const y = doc.y;
      if (idx % 2 === 0) doc.rect(50, y - 3, doc.page.width - 100, 22).fill('#F6F4EE');
      doc
        .fillColor(COLORS.charcoal)
        .font('Helvetica')
        .fontSize(10)
        .text(`${item.category} (${item.count} txns)`, 60, y + 2);
      doc
        .fillColor(COLORS.charcoal)
        .font('Helvetica-Bold')
        .fontSize(10)
        .text(formatINR(item.amount), 270, y + 2, { align: 'right', width: doc.page.width - 330 });
      doc.y = y + 22;
    });
  }

  doc.moveDown(1);
  doc
    .fillColor(COLORS.green)
    .font('Helvetica-Bold')
    .fontSize(12)
    .text('Festival Collections', 50, doc.y);
  doc.moveDown(0.4);

  if (!report.festivalCollections || report.festivalCollections.length === 0) {
    doc.fillColor(COLORS.muted).font('Helvetica').fontSize(10).text('No festival-specific collections recorded in this period.');
  } else {
    report.festivalCollections.forEach((item, idx) => {
      const y = doc.y;
      if (idx % 2 === 0) doc.rect(50, y - 3, doc.page.width - 100, 22).fill('#F6F4EE');
      doc
        .fillColor(COLORS.charcoal)
        .font('Helvetica')
        .fontSize(10)
        .text(`${item.festivalName} (${item.count} donations)`, 60, y + 2);
      doc
        .fillColor(COLORS.charcoal)
        .font('Helvetica-Bold')
        .fontSize(10)
        .text(formatINR(item.amount), 270, y + 2, { align: 'right', width: doc.page.width - 330 });
      doc.y = y + 22;
    });
  }

  doc.moveDown(1);
  const summary = report.transactionSummary || {};
  doc
    .fillColor(COLORS.muted)
    .font('Helvetica')
    .fontSize(9)
    .text(
      `Verification Summary: ${summary.verifiedDonationCount || 0} verified donations | ${summary.approvedExpenseCount || 0} approved expenses | ${summary.pendingExpenseCount || 0} pending expenses | ${summary.rejectedExpenseCount || 0} rejected expenses. Generated on ${formatDate(report.generatedAt || new Date())}.`
    );

  drawFooterDisclaimer(doc);
  doc.end();
};

const generateAuditReportPdf = (auditData, res) => {
  const doc = new PDFDocument({ margin: 50, size: 'A4' });
  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Disposition', `attachment; filename="TempleTrust-Audit-Report-${Date.now()}.pdf"`);

  doc.pipe(res);
  drawHeader(doc, 'AUDITOR VERIFICATION REPORT', `Generated: ${formatDate(new Date())}`);

  doc
    .fillColor(COLORS.green)
    .font('Helvetica-Bold')
    .fontSize(13)
    .text('Financial Integrity Overview', 50, doc.y);
  doc.moveDown(0.5);

  const overviewRows = [
    ['Total Verified Donations', formatINR(auditData.overview.totalVerifiedDonations)],
    ['Total Approved Expenses', formatINR(auditData.overview.totalApprovedExpenses)],
    ['Pending Expenses (Unverified)', formatINR(auditData.overview.totalPendingExpenses)],
    ['Rejected Expenses', formatINR(auditData.overview.totalRejectedExpenses)],
    ['Recorded Available Balance', formatINR(auditData.overview.recordedBalance)],
    ['Detected Discrepancies / Flags', String(auditData.discrepancies.length)],
  ];

  overviewRows.forEach(([label, val], idx) => {
    const y = doc.y;
    if (idx % 2 === 0) doc.rect(50, y - 3, doc.page.width - 100, 22).fill('#F6F4EE');
    doc.fillColor(COLORS.muted).font('Helvetica-Bold').fontSize(10).text(label, 60, y + 2);
    doc
      .fillColor(COLORS.charcoal)
      .font('Helvetica-Bold')
      .fontSize(10)
      .text(val, 270, y + 2, { align: 'right', width: doc.page.width - 330 });
    doc.y = y + 22;
  });

  doc.moveDown(1);
  doc
    .fillColor(COLORS.green)
    .font('Helvetica-Bold')
    .fontSize(13)
    .text('Audit Findings & Discrepancies', 50, doc.y);
  doc.moveDown(0.5);

  if (auditData.discrepancies.length === 0) {
    doc
      .fillColor(COLORS.green)
      .font('Helvetica')
      .fontSize(10)
      .text('No financial discrepancies or missing documentation flags detected.');
  } else {
    auditData.discrepancies.forEach((d, i) => {
      doc
        .fillColor(COLORS.saffron)
        .font('Helvetica-Bold')
        .fontSize(10)
        .text(`${i + 1}. [${d.severity.toUpperCase()}] ${d.title}`, 50);
      doc
        .fillColor(COLORS.charcoal)
        .font('Helvetica')
        .fontSize(9.5)
        .text(d.description, 65);
      doc.moveDown(0.4);
    });
  }

  drawFooterDisclaimer(doc);
  doc.end();
};

module.exports = {
  generateDonationReceiptPdf,
  generateMonthlyReportPdf,
  generateAuditReportPdf,
};
