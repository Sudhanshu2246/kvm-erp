import { generateFeeReceiptPdf } from '../src/utils/pdfHelper.js';
import { amountToIndianWords } from '../src/utils/money.js';

describe('Fee Receipt PDF & Indian Currency Words', () => {
  test('amountToIndianWords formats Indian rupees cleanly', () => {
    expect(amountToIndianWords(3200)).toBe('Three Thousand Two Hundred Rupees Only');
    expect(amountToIndianWords(125450.5)).toBe(
      'One Lakh Twenty Five Thousand Four Hundred Fifty Rupees and Fifty Paise Only'
    );
  });

  test('generateFeeReceiptPdf creates valid single-page PDF with school crest & Saraswati emblem', async () => {
    const buffer = await generateFeeReceiptPdf({
      payment: {
        receiptNo: 'KVM-R-2026-000001',
        amount: '3200.00',
        mode: 'UPI',
        reference: 'UPI-998877',
        paidOn: new Date('2026-12-09T10:30:00Z'),
        isCancelled: false,
        collectedBy: { name: 'Sudhanshu (Super Admin)' },
      },
      invoice: {
        periodLabel: 'Dec 2026',
        totalAmount: '3200.00',
        discount: '0.00',
        fine: '0.00',
        paidAmount: '3200.00',
        status: 'PAID',
        dueDate: new Date('2026-12-10T00:00:00Z'),
        academicYear: { name: '2026-27' },
        items: [
          { feeHead: { name: 'Tuition Fee' }, amount: '2300.00' },
          { feeHead: { name: 'Transport Fee' }, amount: '900.00' },
        ],
      },
      student: {
        name: 'Aarav Sharma',
        admissionNo: 'KVM-2026-0001',
        rollNumber: '1',
        fatherName: 'Shri Ramesh Sharma',
        motherName: 'Smt. Sunita Sharma',
        guardianPhone: '9810010000',
        class: { name: 'Class 5' },
        section: { name: 'A' },
      },
      schoolInfo: {},
    });

    expect(Buffer.isBuffer(buffer)).toBe(true);
    expect(buffer.subarray(0, 5).toString('utf8')).toBe('%PDF-');
    expect(buffer.length).toBeGreaterThan(20000);
  });
});
