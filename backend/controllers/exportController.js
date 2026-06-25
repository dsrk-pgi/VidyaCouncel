import fs from 'fs';
import path from 'path';
import jwt from 'jsonwebtoken';
import PDFDocument from 'pdfkit';
import ExcelJS from 'exceljs';
import { Candidate } from '../models/Candidate.js';
import { SeatMatrix } from '../models/SeatMatrix.js';
import { DOCUMENT_LABELS } from '../utils/documentRules.js';
import { JWT_SECRET } from '../middleware/auth.js';
import { UPLOAD_DIR } from '../middleware/upload.js';

const DOCUMENT_EXPORT_COLUMNS = Object.entries(DOCUMENT_LABELS).map(([key, label]) => ({
  key: `doc_${key}`,
  header: `${label} Link`,
  width: 34,
}));

const EXPORT_COLUMNS = [
  { header: 'Registration ID', key: 'registrationId', width: 16 },
  { header: 'Roll No.', key: 'rollNo', width: 14 },
  { header: 'Open Rank', key: 'openRank', width: 12 },
  { header: 'Category Rank', key: 'categoryRank', width: 14 },
  { header: 'Sub Category Rank', key: 'subCategoryRank', width: 18 },
  { header: 'Full Name', key: 'fullName', width: 24 },
  { header: "Father's Name", key: 'fatherName', width: 22 },
  { header: "Mother's Name", key: 'motherName', width: 22 },
  { header: 'Email', key: 'email', width: 28 },
  { header: 'Mobile', key: 'mobile', width: 16 },
  { header: 'Name as per 10th', key: 'nameAsPerTenth', width: 24 },
  { header: 'Address', key: 'address', width: 36 },
  { header: 'Date of Birth', key: 'dateOfBirth', width: 14 },
  { header: 'Hostel Facility', key: 'hostelFacility', width: 14 },
  { header: 'Gender', key: 'gender', width: 10 },
  { header: 'Main Category', key: 'mainCategory', width: 12 },
  { header: 'Sub-Category', key: 'subCategory', width: 14 },
  { header: 'CNET Percentile', key: 'cnetPercentile', width: 16 },
  { header: '10th Percentage', key: 'tenthStandardTotalPercentage', width: 14 },
  { header: 'Total Exam Marks', key: 'totalExamMarks', width: 14 },
  { header: '12th Physics', key: 'twelfthPhysics', width: 12 },
  { header: '12th Chemistry', key: 'twelfthChemistry', width: 14 },
  { header: '12th Biology', key: 'twelfthBiology', width: 12 },
  { header: '12th English', key: 'twelfthEnglish', width: 12 },
  { header: '12th English Passed', key: 'twelfthEnglishPassed', width: 16 },
  ...DOCUMENT_EXPORT_COLUMNS,
  { header: 'Core Eligibility Status', key: 'coreEligibilityStatus', width: 36 },
  { header: 'Allotted Quota Used', key: 'allottedQuotaUsed', width: 20 },
  { header: 'Seat Matrix Allocation Status', key: 'seatMatrixAllocationStatus', width: 28 },
  { header: 'Status', key: 'status', width: 12 },
  { header: 'Submitted At', key: 'submittedAt', width: 20 },
];

function getExportDir() {
  const dir = process.env.EXPORT_DIR || './exports';
  const resolved = path.resolve(dir);
  if (!fs.existsSync(resolved)) {
    fs.mkdirSync(resolved, { recursive: true });
  }
  return resolved;
}

function getBaseUrl(req) {
  if (process.env.PUBLIC_BASE_URL) {
    return process.env.PUBLIC_BASE_URL.replace(/\/$/, '');
  }
  const host = req.get('host');
  const protocol = req.protocol;
  return `${protocol}://${host}`;
}

function formatDate(value) {
  if (!value) return '';
  return new Date(value).toISOString().slice(0, 10);
}

function formatDateTime(value) {
  if (!value) return '';
  return new Date(value).toLocaleString();
}

export function createDocumentExportLink(baseUrl, candidateId, docId) {
  const token = jwt.sign(
    { candidateId: candidateId.toString(), docId: docId.toString(), purpose: 'export-document' },
    JWT_SECRET,
    { expiresIn: '90d' }
  );
  return `${baseUrl}/api/exports/document/${token}`;
}

function mapCandidateRow(candidate, baseUrl) {
  const appDocs = (candidate.uploadedDocuments || []).filter((doc) => doc.source !== 'cnet');
  const docLinks = {};

  for (const [type, label] of Object.entries(DOCUMENT_LABELS)) {
    const doc = appDocs.find((item) => item.type === type);
    docLinks[`doc_${type}`] = doc?._id
      ? {
          text: doc.originalName || label,
          hyperlink: createDocumentExportLink(baseUrl, candidate._id, doc._id),
        }
      : '';
  }

  return {
    registrationId: candidate.registrationId || '',
    rollNo: candidate.rollNo || '',
    openRank: candidate.openRank ?? '',
    categoryRank: candidate.categoryRank ?? '',
    subCategoryRank: candidate.subCategoryRank ?? '',
    fullName: candidate.fullName || '',
    fatherName: candidate.fatherName || '',
    motherName: candidate.motherName || '',
    email: candidate.email || '',
    mobile: candidate.mobile || '',
    nameAsPerTenth: candidate.nameAsPerTenth || '',
    address: candidate.address || '',
    dateOfBirth: formatDate(candidate.dateOfBirth),
    hostelFacility: candidate.hostelFacility || '',
    gender: candidate.gender || '',
    mainCategory: candidate.mainCategory || '',
    subCategory: candidate.subCategory || '',
    cnetPercentile: candidate.cnetPercentile ?? '',
    tenthStandardTotalPercentage: candidate.tenthStandardTotalPercentage ?? '',
    totalExamMarks: candidate.totalExamMarks ?? '',
    twelfthPhysics: candidate.twelfthMarks?.physics ?? '',
    twelfthChemistry: candidate.twelfthMarks?.chemistry ?? '',
    twelfthBiology: candidate.twelfthMarks?.biology ?? '',
    twelfthEnglish: candidate.twelfthMarks?.english ?? '',
    twelfthEnglishPassed: candidate.twelfthMarks?.englishPassed ? 'Yes' : 'No',
    ...docLinks,
    coreEligibilityStatus: candidate.coreEligibilityStatus || '',
    allottedQuotaUsed: candidate.allottedQuotaUsed || '—',
    seatMatrixAllocationStatus: candidate.seatMatrixAllocationStatus || '',
    status: candidate.status || '',
    submittedAt: formatDateTime(candidate.submittedAt),
  };
}

function applyHyperlinkCell(cell, value) {
  if (value && typeof value === 'object' && value.hyperlink) {
    cell.value = value;
    cell.font = { color: { argb: 'FF0563C1' }, underline: true };
    return;
  }
  cell.value = value ?? '';
}

function addCandidateRow(sheet, rowData) {
  const row = sheet.addRow(rowData);
  EXPORT_COLUMNS.forEach((column, index) => {
    const value = rowData[column.key];
    if (value && typeof value === 'object' && value.hyperlink) {
      applyHyperlinkCell(row.getCell(index + 1), value);
    }
  });
  return row;
}

export async function downloadExportDocument(req, res) {
  try {
    const payload = jwt.verify(req.params.token, JWT_SECRET);
    if (payload.purpose !== 'export-document') {
      return res.status(403).json({ error: 'Invalid document link' });
    }

    const candidate = await Candidate.findById(payload.candidateId);
    if (!candidate) return res.status(404).json({ error: 'Candidate not found' });

    const doc = candidate.uploadedDocuments.id(payload.docId);
    if (!doc) return res.status(404).json({ error: 'Document not found' });

    const filePath =
      doc.path && fs.existsSync(doc.path)
        ? doc.path
        : path.join(
            UPLOAD_DIR,
            payload.candidateId,
            doc.source === 'cnet' ? 'cnet' : '',
            doc.filename
          );

    if (!fs.existsSync(filePath)) {
      return res.status(404).json({ error: 'File not found on disk' });
    }

    res.download(filePath, doc.originalName);
  } catch (error) {
    res.status(400).json({ error: 'Invalid or expired document link' });
  }
}

export async function exportDailySummary(req, res) {
  try {
    const exportDir = getExportDir();
    const baseUrl = getBaseUrl(req);
    const dateStamp = new Date().toISOString().slice(0, 10);
    const baseName = `counselflow-eod-${dateStamp}`;

    const candidates = await Candidate.find().sort({ registrationId: 1 });
    const seatRows = await SeatMatrix.find();
    const rows = candidates.map((candidate) => mapCandidateRow(candidate, baseUrl));

    const xlsxPath = path.join(exportDir, `${baseName}.xlsx`);
    const pdfPath = path.join(exportDir, `${baseName}.pdf`);

    const workbook = new ExcelJS.Workbook();
    const sheet = workbook.addWorksheet('Daily Summary');
    sheet.columns = EXPORT_COLUMNS;
    rows.forEach((row) => addCandidateRow(sheet, row));

    const matrixSheet = workbook.addWorksheet('Seat Matrix');
    matrixSheet.columns = [
      { header: 'Category', key: 'mainCategory', width: 12 },
      { header: 'Sub-Category', key: 'subCategory', width: 14 },
      { header: 'Total Seats', key: 'total_seats', width: 12 },
      { header: 'Filled Seats', key: 'filled_seats', width: 12 },
      { header: 'Remaining Seats', key: 'remaining_seats', width: 16 },
    ];
    seatRows.forEach((row) =>
      matrixSheet.addRow({
        mainCategory: row.mainCategory,
        subCategory: row.subCategory,
        total_seats: row.total_seats,
        filled_seats: row.filled_seats,
        remaining_seats: row.total_seats - row.filled_seats,
      })
    );

    await workbook.xlsx.writeFile(xlsxPath);

    await new Promise((resolve, reject) => {
      const doc = new PDFDocument({ margin: 40, size: 'A4' });
      const stream = fs.createWriteStream(pdfPath);
      doc.pipe(stream);

      doc.fontSize(16).text('CounselFlow — End-of-Day Ledger Summary', { underline: true });
      doc.moveDown();
      doc.fontSize(10).text(`Generated: ${new Date().toLocaleString()}`);
      doc.moveDown();

      doc.fontSize(12).text('Candidate Ledger', { underline: true });
      doc.moveDown(0.5);

      const pdfColumns = EXPORT_COLUMNS.filter((column) => !column.key.startsWith('doc_'));
      doc.fontSize(8).text(pdfColumns.map((c) => c.header).join(' | '));
      doc.moveDown(0.3);

      rows.forEach((row) => {
        doc.text(
          pdfColumns
            .map((column) => {
              const value = row[column.key];
              if (value && typeof value === 'object' && value.hyperlink) {
                return value.hyperlink;
              }
              return value ?? '';
            })
            .join(' | ')
        );
      });

      doc.end();
      stream.on('finish', resolve);
      stream.on('error', reject);
    });

    res.json({
      message: 'Daily summary exported',
      paths: { xlsx: xlsxPath, pdf: pdfPath },
      recordCount: rows.length,
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
}

export async function listExports(req, res) {
  try {
    const exportDir = getExportDir();
    const files = fs.readdirSync(exportDir).map((name) => ({
      name,
      path: path.join(exportDir, name),
    }));
    res.json({ exportDir, files });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
}
