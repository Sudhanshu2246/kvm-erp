import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import PDFDocument from 'pdfkit';
import dayjs from 'dayjs';
import { SCHOOL_DEFAULTS } from '../config/constants.js';
import { amountToIndianWords, formatINR, toPaise } from './money.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ASSETS_DIR = path.resolve(__dirname, '../assets');
const SCHOOL_LOGO_PATH = path.join(ASSETS_DIR, 'school-logo.jpg');
const SARASWATI_IMAGE_PATH = path.join(ASSETS_DIR, 'saraswati.jpg');

/**
 * Color tokens aligned strictly with the frontend dashboard theme (index.css):
 * Espresso leather, forest sage green, antique brass, warm parchment paper, and espresso ink.
 */
const THEME = {
  leather: '#4A2F21',
  leatherDeep: '#3D261B',
  leatherText: '#EFE0C6',
  green: '#2F6B4F',
  greenDeep: '#1F4C37',
  greenSoft: '#E1EADB',
  brass: '#C7A45C',
  brassDark: '#A8843C',
  brassSoft: '#EFE4C9',
  paper: '#FAF7F1',
  paperLight: '#FBF8F2',
  paperAlt: '#F4EFE6',
  border: '#DCD3C4',
  borderStrong: '#C5B8A5',
  ink: '#2A2520',
  inkSecondary: '#4A423A',
  muted: '#847869',
  success: '#3B7D4F',
  danger: '#A6402F',
  dangerBg: '#F2DFD6',
  warning: '#A5761F',
};

function hasAsset(filePath) {
  try {
    return fs.existsSync(filePath);
  } catch {
    return false;
  }
}

function resolveSchoolMeta(schoolInfo = {}) {
  return {
    name: schoolInfo.schoolName || SCHOOL_DEFAULTS.schoolName,
    address: schoolInfo.schoolAddress || SCHOOL_DEFAULTS.schoolAddress,
    phone: schoolInfo.schoolPhone || SCHOOL_DEFAULTS.schoolPhone,
    email: schoolInfo.schoolEmail || SCHOOL_DEFAULTS.schoolEmail,
    website: schoolInfo.schoolWebsite || SCHOOL_DEFAULTS.schoolWebsite,
    motto: schoolInfo.schoolMotto || SCHOOL_DEFAULTS.schoolMotto,
    affiliation: schoolInfo.schoolAffiliation || SCHOOL_DEFAULTS.schoolAffiliation,
  };
}

/**
 * Draw common school header for Kamla Vidya Mandir Payslip and Timetable PDFs.
 * @param {PDFKit.PDFDocument} doc
 * @param {string} title
 * @param {object} [schoolInfo]
 */
function drawSchoolHeader(doc, title, schoolInfo = {}) {
  const school = resolveSchoolMeta(schoolInfo);

  doc.rect(0, 0, doc.page.width, doc.page.height).fill(THEME.paper);
  doc.rect(40, 35, doc.page.width - 80, 72).fill(THEME.leather);
  doc.rect(40, 105, doc.page.width - 80, 2.5).fill(THEME.brass);

  let textX = 55;
  if (hasAsset(SCHOOL_LOGO_PATH)) {
    doc.circle(72, 71, 25).fill(THEME.paperLight);
    doc.image(SCHOOL_LOGO_PATH, 50, 49, { width: 44, height: 44 });
    textX = 108;
  }

  doc
    .fillColor(THEME.brass)
    .fontSize(17)
    .font('Helvetica-Bold')
    .text(school.name.toUpperCase(), textX, 45);
  doc
    .fillColor(THEME.leatherText)
    .fontSize(8.5)
    .font('Helvetica')
    .text(`${school.address}  |  Ph: ${school.phone}`, textX, 68);
  doc
    .fillColor(THEME.brassSoft)
    .fontSize(8)
    .text(`${school.email}  |  ${school.website}`, textX, 82);

  doc
    .fillColor('#FFFFFF')
    .fontSize(12)
    .font('Helvetica-Bold')
    .text(title, 40, 60, { width: doc.page.width - 95, align: 'right' });

  doc.fillColor(THEME.ink).moveDown(2);
  doc.y = 120;
}

/**
 * Collect PDFKit output stream into a Buffer.
 * @param {(doc: PDFKit.PDFDocument) => void} buildFn
 * @param {object} [options]
 * @returns {Promise<Buffer>}
 */
export function buildPdfBuffer(buildFn, options = { size: 'A4', margin: 40 }) {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument(options);
    const chunks = [];
    doc.on('data', (chunk) => chunks.push(chunk));
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', reject);
    buildFn(doc);
    doc.end();
  });
}

/**
 * Generate a formal Indian school Fee Receipt PDF buffer matching the dashboard's
 * warm parchment, espresso leather, forest green, and antique brass theme.
 * @param {object} params
 * @returns {Promise<Buffer>}
 */
export function generateFeeReceiptPdf({ payment, invoice, student, schoolInfo }) {
  return buildPdfBuffer(
    (doc) => {
      const school = resolveSchoolMeta(schoolInfo);
      const W = doc.page.width;
      const H = doc.page.height;
      const contentX = 38;
      const contentW = W - 76;

      // 1. Warm Parchment Background & Double Formal Frame (Espresso Leather + Antique Brass)
      doc.rect(0, 0, W, H).fill(THEME.paper);
      doc.rect(22, 22, W - 44, H - 44).lineWidth(1.8).strokeColor(THEME.leather).stroke();
      doc.rect(27, 27, W - 54, H - 54).lineWidth(0.8).strokeColor(THEME.brass).stroke();

      // 2. Subtle Centered School Crest Watermark
      if (hasAsset(SCHOOL_LOGO_PATH)) {
        doc.save();
        doc.opacity(0.05);
        doc.image(SCHOOL_LOGO_PATH, W / 2 - 110, H / 2 - 90, {
          width: 220,
          height: 220,
        });
        doc.restore();
      }

      // 3. Top Header Banner (School Logo left | Details center | Maa Saraswati right)
      doc.rect(28, 28, W - 56, 114).fill(THEME.paperLight);
      if (hasAsset(SCHOOL_LOGO_PATH)) {
        doc.image(SCHOOL_LOGO_PATH, 38, 40, { width: 76, height: 76 });
      }
      if (hasAsset(SARASWATI_IMAGE_PATH)) {
        doc.image(SARASWATI_IMAGE_PATH, W - 114, 38, { width: 78, height: 78 });
      }

      const centerX = 118;
      const centerW = W - 236;

      doc
        .fillColor(THEME.brassDark)
        .font('Helvetica-Bold')
        .fontSize(7.5)
        .text(school.motto, centerX, 38, { width: centerW, align: 'center' });

      doc
        .fillColor(THEME.leather)
        .font('Helvetica-Bold')
        .fontSize(18.5)
        .text(school.name.toUpperCase(), centerX, 50, {
          width: centerW,
          align: 'center',
        });

      doc
        .fillColor(THEME.inkSecondary)
        .font('Helvetica-Bold')
        .fontSize(8.2)
        .text(school.affiliation, centerX, 74, {
          width: centerW,
          align: 'center',
        });

      doc
        .fillColor(THEME.muted)
        .font('Helvetica')
        .fontSize(8)
        .text(school.address, centerX, 88, {
          width: centerW,
          align: 'center',
        });

      doc
        .fillColor(THEME.inkSecondary)
        .font('Helvetica')
        .fontSize(7.8)
        .text(`Ph: ${school.phone}   |   Email: ${school.email}`, centerX, 102, {
          width: centerW,
          align: 'center',
        });

      doc
        .fillColor(THEME.green)
        .font('Helvetica-Bold')
        .fontSize(8.2)
        .text(`Website: ${school.website}`, centerX, 116, {
          width: centerW,
          align: 'center',
          link: school.website,
          underline: true,
        });

      // Double espresso leather & antique brass header separator
      doc.moveTo(28, 141).lineTo(W - 28, 141).lineWidth(1.6).strokeColor(THEME.leather).stroke();
      doc.moveTo(28, 144).lineTo(W - 28, 144).lineWidth(0.9).strokeColor(THEME.brass).stroke();

      // 4. Official Receipt Title Ribbon (Espresso Leather)
      let y = 152;
      doc.rect(contentX, y, contentW, 25).fill(THEME.leather);
      doc
        .fillColor('#FFFFFF')
        .font('Helvetica-Bold')
        .fontSize(10.5)
        .text('OFFICIAL FEE RECEIPT', contentX + 12, y + 7);

      const sessionLabel = invoice?.academicYear?.name
        ? `Academic Session: ${invoice.academicYear.name}`
        : `Session: ${dayjs(payment.paidOn).format('YYYY')}`;
      doc
        .fillColor(THEME.brassSoft)
        .font('Helvetica-Bold')
        .fontSize(9)
        .text(sessionLabel, contentX, y + 7.5, {
          width: contentW - 12,
          align: 'right',
        });

      y += 32;

      // 5. Cancelled Banner (if cancelled)
      if (payment.isCancelled) {
        doc
          .rect(contentX, y, contentW, 34)
          .fillAndStroke(THEME.dangerBg, THEME.danger);
        doc
          .fillColor(THEME.danger)
          .font('Helvetica-Bold')
          .fontSize(11)
          .text('*** CANCELLED FEE RECEIPT ***', contentX, y + 5, {
            width: contentW,
            align: 'center',
          });
        doc
          .fillColor(THEME.ink)
          .font('Helvetica')
          .fontSize(8)
          .text(
            `Reason: ${payment.cancelReason || 'Cancelled by office'}${payment.cancelledBy?.name ? `  |  By: ${payment.cancelledBy.name}` : ''}`,
            contentX,
            y + 20,
            { width: contentW, align: 'center' }
          );
        y += 42;
      }

      // 6. Receipt Metadata Strip (4 columns)
      doc.rect(contentX, y, contentW, 38).fillAndStroke(THEME.paperAlt, THEME.borderStrong);
      const metaColW = contentW / 4;
      const metaCells = [
        ['RECEIPT NO.', payment.receiptNo],
        ['PAYMENT DATE', dayjs(payment.paidOn).format('DD MMM YYYY, hh:mm A')],
        ['PAYMENT MODE', payment.mode || 'CASH'],
        ['REFERENCE / TXN ID', payment.reference || 'Counter Cash'],
      ];
      metaCells.forEach(([lbl, val], idx) => {
        const cx = contentX + idx * metaColW;
        if (idx > 0) {
          doc
            .moveTo(cx, y + 6)
            .lineTo(cx, y + 32)
            .lineWidth(0.6)
            .strokeColor(THEME.borderStrong)
            .stroke();
        }
        doc
          .fillColor(THEME.muted)
          .font('Helvetica-Bold')
          .fontSize(6.8)
          .text(lbl, cx + 8, y + 7, { width: metaColW - 14 });
        doc
          .fillColor(idx === 0 ? THEME.green : THEME.ink)
          .font('Helvetica-Bold')
          .fontSize(8.8)
          .text(String(val), cx + 8, y + 19, {
            width: metaColW - 14,
            ellipsis: true,
          });
      });

      y += 48;

      // 7. Student & Guardian Details Box
      doc.rect(contentX, y, contentW, 92).fillAndStroke(THEME.paperLight, THEME.borderStrong);
      doc.rect(contentX, y, contentW, 20).fill(THEME.greenSoft);
      doc
        .fillColor(THEME.greenDeep)
        .font('Helvetica-Bold')
        .fontSize(8.5)
        .text('STUDENT & GUARDIAN PARTICULARS', contentX + 10, y + 6);

      const leftX = contentX + 10;
      const rightX = contentX + contentW / 2 + 6;
      const labelW = 90;
      const valW = contentW / 2 - labelW - 18;

      const drawPair = (xPos, rowY, label, val, boldVal = false, valColor = THEME.ink) => {
        doc.fillColor(THEME.muted).font('Helvetica').fontSize(8.5).text(label, xPos, rowY, {
          width: labelW,
        });
        doc
          .fillColor(valColor)
          .font(boldVal ? 'Helvetica-Bold' : 'Helvetica')
          .fontSize(8.8)
          .text(String(val || '-'), xPos + labelW, rowY, {
            width: valW,
            ellipsis: true,
          });
      };

      const classLabel = `${student.class?.name || '-'} (${student.section?.name || '-'})`;
      const statusColor =
        invoice?.status === 'PAID'
          ? THEME.success
          : invoice?.status === 'OVERDUE'
            ? THEME.danger
            : THEME.warning;

      drawPair(leftX, y + 28, 'Student Name:', student.name, true);
      drawPair(leftX, y + 44, 'Admission No:', student.admissionNo, true, THEME.leather);
      drawPair(
        leftX,
        y + 60,
        'Class / Section:',
        student.rollNumber ? `${classLabel} • Roll ${student.rollNumber}` : classLabel
      );
      drawPair(leftX, y + 76, 'Fee Period:', invoice?.periodLabel || '-', true);

      drawPair(rightX, y + 28, "Father's Name:", student.fatherName || '-');
      drawPair(rightX, y + 44, "Mother's Name:", student.motherName || '-');
      drawPair(rightX, y + 60, 'Guardian Phone:', student.guardianPhone || '-');
      drawPair(rightX, y + 76, 'Invoice Status:', invoice?.status || 'PAID', true, statusColor);

      y += 104;

      // 8. Itemized Fee Breakdown Table (Forest Green Header)
      const colSnoW = 40;
      const colPeriodW = 95;
      const colAmtW = 120;
      const colHeadW = contentW - colSnoW - colPeriodW - colAmtW;

      doc.rect(contentX, y, contentW, 24).fill(THEME.green);
      doc.fillColor('#FFFFFF').font('Helvetica-Bold').fontSize(8.8);
      doc.text('S.No', contentX + 8, y + 7, { width: colSnoW - 10 });
      doc.text('Fee Head / Particulars', contentX + colSnoW, y + 7, { width: colHeadW - 8 });
      doc.text('Period', contentX + colSnoW + colHeadW, y + 7, {
        width: colPeriodW - 8,
        align: 'center',
      });
      doc.text('Amount (INR)', contentX + colSnoW + colHeadW + colPeriodW, y + 7, {
        width: colAmtW - 10,
        align: 'right',
      });

      y += 24;
      const items =
        invoice?.items && invoice.items.length > 0
          ? invoice.items
          : [{ feeHead: { name: 'Tuition & Academic Fee' }, amount: invoice?.totalAmount || payment.amount }];

      items.forEach((item, idx) => {
        const rowH = 22;
        doc
          .rect(contentX, y, contentW, rowH)
          .fillAndStroke(idx % 2 === 1 ? THEME.paperAlt : THEME.paperLight, THEME.border);

        doc.fillColor(THEME.muted).font('Helvetica').fontSize(8.8);
        doc.text(String(idx + 1).padStart(2, '0'), contentX + 8, y + 6.5, {
          width: colSnoW - 10,
        });
        doc.fillColor(THEME.ink).font('Helvetica-Bold').fontSize(8.8);
        doc.text(item.feeHead?.name || 'Fee Component', contentX + colSnoW, y + 6.5, {
          width: colHeadW - 8,
        });
        doc.fillColor(THEME.inkSecondary).font('Helvetica').fontSize(8.5);
        doc.text(invoice?.periodLabel || '-', contentX + colSnoW + colHeadW, y + 6.5, {
          width: colPeriodW - 8,
          align: 'center',
        });
        doc.fillColor(THEME.ink).font('Helvetica-Bold').fontSize(8.8);
        doc.text(
          formatINR(item.amount),
          contentX + colSnoW + colHeadW + colPeriodW,
          y + 6.5,
          { width: colAmtW - 10, align: 'right' }
        );
        y += rowH;
      });

      y += 12;

      // 9. Left Amount-in-Words & Collector Box + Right Summary Totals
      const leftBoxW = 278;
      const rightBoxX = contentX + leftBoxW + 14;
      const rightBoxW = contentW - leftBoxW - 14;

      const grossPaise = toPaise(invoice?.totalAmount ?? payment.amount);
      const discPaise = toPaise(invoice?.discount ?? 0);
      const finePaise = toPaise(invoice?.fine ?? 0);
      const netPaise = Math.max(0, grossPaise - discPaise + finePaise);
      const paidToDatePaise = toPaise(invoice?.paidAmount ?? payment.amount);
      const balancePaise = Math.max(0, netPaise - paidToDatePaise);

      // Left box: Amount in words & metadata
      doc.rect(contentX, y, leftBoxW, 92).fillAndStroke(THEME.paperAlt, THEME.borderStrong);
      doc
        .fillColor(THEME.muted)
        .font('Helvetica-Bold')
        .fontSize(7.5)
        .text('AMOUNT RECEIVED (IN WORDS)', contentX + 10, y + 9);
      doc
        .fillColor(THEME.leather)
        .font('Helvetica-BoldOblique')
        .fontSize(9.2)
        .text(amountToIndianWords(payment.amount), contentX + 10, y + 22, {
          width: leftBoxW - 20,
        });

      doc
        .moveTo(contentX + 10, y + 54)
        .lineTo(contentX + leftBoxW - 10, y + 54)
        .lineWidth(0.5)
        .strokeColor(THEME.borderStrong)
        .stroke();

      doc
        .fillColor(THEME.inkSecondary)
        .font('Helvetica')
        .fontSize(8)
        .text(
          `Invoice Due Date: ${invoice?.dueDate ? dayjs(invoice.dueDate).format('DD MMM YYYY') : '-'}`,
          contentX + 10,
          y + 61
        )
        .text(
          `Collected By: ${payment.collectedBy?.name || 'Accounts Office'}`,
          contentX + 10,
          y + 74
        );

      // Right box: Numerical summary
      let sy = y;
      const drawSummaryRow = (label, valueStr, opts = {}) => {
        const { bold = false, bg = null, color = THEME.ink, height = 18 } = opts;
        if (bg) {
          doc.rect(rightBoxX, sy, rightBoxW, height).fill(bg);
        }
        doc
          .fillColor(color)
          .font(bold ? 'Helvetica-Bold' : 'Helvetica')
          .fontSize(bold ? 9.2 : 8.6)
          .text(label, rightBoxX + 6, sy + 4, { width: rightBoxW - 98 });
        doc
          .text(valueStr, rightBoxX + rightBoxW - 92, sy + 4, {
            width: 86,
            align: 'right',
          });
        sy += height;
      };

      drawSummaryRow('Invoice Gross Total:', formatINR(grossPaise / 100));
      if (discPaise > 0) {
        drawSummaryRow('Concession / Discount:', `- ${formatINR(discPaise / 100)}`, {
          color: THEME.success,
        });
      }
      if (finePaise > 0) {
        drawSummaryRow('Late Fine:', `+ ${formatINR(finePaise / 100)}`, {
          color: THEME.warning,
        });
      }
      drawSummaryRow('Net Invoice Payable:', formatINR(netPaise / 100), { bold: true });
      drawSummaryRow('Paid (This Receipt):', formatINR(payment.amount), {
        bold: true,
        bg: THEME.green,
        color: '#FFFFFF',
        height: 21,
      });
      drawSummaryRow('Total Paid to Date:', formatINR(paidToDatePaise / 100));
      drawSummaryRow('Balance Pending:', formatINR(balancePaise / 100), {
        bold: true,
        color: balancePaise > 0 ? THEME.danger : THEME.success,
      });

      // 10. Official Seal, Terms & Signature Footer
      const footerTop = Math.max(sy + 26, H - 142);

      doc
        .moveTo(contentX, footerTop - 8)
        .lineTo(W - contentX, footerTop - 8)
        .lineWidth(0.7)
        .strokeColor(THEME.borderStrong)
        .stroke();

      doc
        .fillColor(THEME.leather)
        .font('Helvetica-Bold')
        .fontSize(8)
        .text('Terms & Instructions:', contentX, footerTop);
      doc
        .fillColor(THEME.muted)
        .font('Helvetica')
        .fontSize(7.6)
        .text('1. Fees once deposited are non-refundable and non-transferable.', contentX, footerTop + 13)
        .text('2. Please keep this official receipt safely for future reference.', contentX, footerTop + 24)
        .text('3. Cheque / UPI / Bank settlements are subject to realization.', contentX, footerTop + 35);

      // Circular Official Stamp Emblem (Forest Green + Brass ring accent)
      const stampX = W - 210;
      const stampY = footerTop + 24;
      doc.save();
      doc.circle(stampX, stampY, 24).lineWidth(1.2).strokeColor(THEME.green).stroke();
      doc.circle(stampX, stampY, 20).lineWidth(0.6).strokeColor(THEME.brassDark).stroke();
      doc
        .fillColor(THEME.greenDeep)
        .font('Helvetica-Bold')
        .fontSize(5.4)
        .text('KAMLA VIDYA', stampX - 20, stampY - 11, { width: 40, align: 'center' })
        .text('MANDIR', stampX - 20, stampY - 4, { width: 40, align: 'center' })
        .fontSize(5)
        .text(payment.isCancelled ? 'CANCELLED' : 'PAID SEAL', stampX - 20, stampY + 5, {
          width: 40,
          align: 'center',
        });
      doc.restore();

      // Signature line
      doc
        .moveTo(W - 165, footerTop + 38)
        .lineTo(contentX + contentW, footerTop + 38)
        .lineWidth(0.8)
        .strokeColor(THEME.inkSecondary)
        .stroke();
      doc
        .fillColor(THEME.ink)
        .font('Helvetica-Bold')
        .fontSize(8)
        .text('Authorized Signatory', W - 165, footerTop + 42, {
          width: 127,
          align: 'center',
        });
      doc
        .fillColor(THEME.muted)
        .font('Helvetica')
        .fontSize(7)
        .text('Accounts & Fee Office', W - 165, footerTop + 53, {
          width: 127,
          align: 'center',
        });

      // Bottom Footer Strip inside border
      doc.rect(28, H - 52, W - 56, 24).fill(THEME.brassSoft);
      doc
        .fillColor(THEME.leather)
        .font('Helvetica')
        .fontSize(7.4)
        .text(
          `${school.name}  •  ${school.website}  •  ${school.email}  •  Generated ${dayjs().format('DD MMM YYYY, hh:mm A')}`,
          32,
          H - 43,
          { align: 'center', width: W - 64 }
        );
    },
    { size: 'A4', margin: 30 }
  );
}

/**
 * Generate Salary Payslip PDF buffer.
 * @param {object} params
 * @returns {Promise<Buffer>}
 */
export function generatePayslipPdf({ salaryPayment, teacher, schoolInfo }) {
  return buildPdfBuffer((doc) => {
    drawSchoolHeader(doc, 'SALARY PAYSLIP', schoolInfo);

    const monthName = dayjs()
      .year(salaryPayment.year)
      .month(salaryPayment.month - 1)
      .format('MMMM YYYY');

    doc.fontSize(10).font('Helvetica-Bold').fillColor(THEME.ink);
    doc.text(`Payslip No: ${salaryPayment.payslipNo}`, 40, 128);
    doc.text(`Pay Period: ${monthName}`, 360, 128, { align: 'right', width: 195 });

    const yStart = 152;
    doc
      .rect(40, yStart, doc.page.width - 80, 82)
      .fillAndStroke(THEME.paperLight, THEME.borderStrong);
    doc.fillColor(THEME.ink).font('Helvetica').fontSize(9.5);
    doc.text(`Employee Name: ${teacher.name}`, 50, yStart + 12);
    doc.text(`Employee ID: ${teacher.employeeId}`, 50, yStart + 30);
    doc.text(`Designation: ${teacher.designation}`, 50, yStart + 48);
    doc.text(`Bank: ${teacher.bankName || '-'}`, 310, yStart + 12);
    doc.text(`Account No: ${teacher.accountNo || '-'}`, 310, yStart + 30);
    doc.text(`Status: ${salaryPayment.status}`, 310, yStart + 48);
    doc.text(
      `Paid On: ${salaryPayment.paidOn ? dayjs(salaryPayment.paidOn).format('DD MMM YYYY') : 'Pending'}`,
      50,
      yStart + 65
    );
    doc.text(`Mode: ${salaryPayment.mode || '-'}`, 310, yStart + 65);

    let y = yStart + 105;
    doc.rect(40, y, doc.page.width - 80, 24).fill(THEME.greenSoft);
    doc.fillColor(THEME.greenDeep).font('Helvetica-Bold').fontSize(10);
    doc.text('Component', 52, y + 7);
    doc.text('Amount', 420, y + 7, { width: 120, align: 'right' });

    y += 30;
    doc.fillColor(THEME.ink).font('Helvetica').fontSize(10);
    const rows = [
      ['Gross Salary (Basic + Allowances)', salaryPayment.gross],
      ['Standard Deductions', salaryPayment.deductions],
      ['Unpaid Leave Deduction', salaryPayment.leaveDeduction],
    ];
    for (const [label, amt] of rows) {
      doc.text(label, 52, y);
      doc.text(formatINR(amt), 420, y, { width: 120, align: 'right' });
      y += 22;
    }

    doc.moveTo(40, y + 4).lineTo(doc.page.width - 40, y + 4).strokeColor(THEME.borderStrong).stroke();
    y += 14;
    doc.font('Helvetica-Bold').fontSize(11).fillColor(THEME.green);
    doc.text('Net Payable / Paid:', 260, y, { width: 160, align: 'right' });
    doc.text(formatINR(salaryPayment.net), 420, y, { width: 120, align: 'right' });

    doc.fontSize(8.5).fillColor(THEME.muted).font('Helvetica');
    doc.text(
      `Generated by Kamla Vidya Mandir ERP on ${dayjs().format('DD MMM YYYY HH:mm')}.`,
      40,
      doc.page.height - 60,
      { align: 'center', width: doc.page.width - 80 }
    );
  });
}

/**
 * Generate Timetable PDF buffer in landscape A4.
 * @param {object} params
 * @returns {Promise<Buffer>}
 */
export function generateTimetablePdf({ title, subtitle, periods, entries, days, schoolInfo }) {
  return buildPdfBuffer(
    (doc) => {
      drawSchoolHeader(doc, 'TIMETABLE', schoolInfo);
      doc.fontSize(11).font('Helvetica-Bold').fillColor(THEME.ink).text(title, 40, 122);
      if (subtitle) {
        doc.fontSize(9).font('Helvetica').fillColor(THEME.muted).text(subtitle, 40, 137);
      }

      const startY = 158;
      const startX = 40;
      const tableWidth = doc.page.width - 80;
      const dayColW = 78;
      const periodColW = (tableWidth - dayColW) / Math.max(1, periods.length);
      const rowH = 44;

      // Header row
      doc.rect(startX, startY, tableWidth, 28).fill(THEME.green);
      doc.fillColor('#FFFFFF').font('Helvetica-Bold').fontSize(8);
      doc.text('Day', startX + 6, startY + 9, { width: dayColW - 10 });
      periods.forEach((p, idx) => {
        const x = startX + dayColW + idx * periodColW;
        doc.text(`${p.name}\n${p.startTime}-${p.endTime}`, x + 4, startY + 4, {
          width: periodColW - 8,
          align: 'center',
        });
      });

      const entryMap = new Map();
      for (const entry of entries) {
        entryMap.set(`${entry.dayOfWeek}:${entry.periodId}`, entry);
      }

      days.forEach((day, rIdx) => {
        const y = startY + 28 + rIdx * rowH;
        doc
          .rect(startX, y, tableWidth, rowH)
          .fillAndStroke(rIdx % 2 === 1 ? THEME.paperAlt : THEME.paperLight, THEME.borderStrong);
        doc.fillColor(THEME.leather).font('Helvetica-Bold').fontSize(8.5);
        doc.text(day, startX + 6, y + 16, { width: dayColW - 10 });

        periods.forEach((p, cIdx) => {
          const x = startX + dayColW + cIdx * periodColW;
          doc.rect(x, y, periodColW, rowH).strokeColor(THEME.borderStrong).stroke();
          if (p.isBreak) {
            doc.fillColor(THEME.brassDark).font('Helvetica-Bold').fontSize(7.5);
            doc.text('BREAK', x + 3, y + 16, { width: periodColW - 6, align: 'center' });
          } else {
            const e = entryMap.get(`${day}:${p.id}`);
            if (e) {
              doc.fillColor(THEME.ink).font('Helvetica-Bold').fontSize(7.5);
              doc.text(e.subject?.name || '', x + 3, y + 6, {
                width: periodColW - 6,
                align: 'center',
              });
              doc.fillColor(THEME.muted).font('Helvetica').fontSize(7);
              const subLine = e.teacher?.name || `${e.class?.name || ''} ${e.section?.name || ''}`;
              doc.text(subLine, x + 3, y + 22, { width: periodColW - 6, align: 'center' });
            }
          }
        });
      });

      doc.fontSize(8).fillColor(THEME.muted).font('Helvetica');
      doc.text(
        `Kamla Vidya Mandir  |  Generated ${dayjs().format('DD MMM YYYY HH:mm')}`,
        40,
        doc.page.height - 35,
        { align: 'center', width: doc.page.width - 80 }
      );
    },
    { size: 'A4', layout: 'landscape', margin: 40 }
  );
}
