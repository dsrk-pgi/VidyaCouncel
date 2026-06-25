import mongoose from 'mongoose';

export const EXAM_TOTAL_MARKS = 120;
export const EXAM_MARKS_PER_SUBJECT = 24;

const SUBJECT_KEYS = ['biology', 'chemistry', 'physics', 'nursingAptitude', 'english'];

export const TIE_BREAKING_SEQUENCE = [
  { field: 'biologyMarks', label: 'Biology Marks' },
  { field: 'chemistryMarks', label: 'Chemistry Marks' },
  { field: 'physicsMarks', label: 'Physics Marks' },
  { field: 'nursingAptitudeMarks', label: 'Nursing Aptitude Marks' },
  { field: 'englishMarks', label: 'English Marks' },
  { field: 'candidateAge', label: 'Candidate Age (Older takes precedence)' },
  { field: 'tenthStandardTotalPercentage', label: '10th Standard Total Marks Percentage' },
];

const examSubjectMarksSchema = new mongoose.Schema(
  {
    nursingAptitude: { type: Number, min: 0, max: EXAM_MARKS_PER_SUBJECT, default: 0 },
    physics: { type: Number, min: 0, max: EXAM_MARKS_PER_SUBJECT, default: 0 },
    chemistry: { type: Number, min: 0, max: EXAM_MARKS_PER_SUBJECT, default: 0 },
    biology: { type: Number, min: 0, max: EXAM_MARKS_PER_SUBJECT, default: 0 },
    english: { type: Number, min: 0, max: EXAM_MARKS_PER_SUBJECT, default: 0 },
  },
  { _id: false }
);

const tieBreakingEntrySchema = new mongoose.Schema(
  {
    biologyMarks: { type: Number, default: 0 },
    chemistryMarks: { type: Number, default: 0 },
    physicsMarks: { type: Number, default: 0 },
    nursingAptitudeMarks: { type: Number, default: 0 },
    englishMarks: { type: Number, default: 0 },
    candidateAge: { type: Number, default: 0 },
    tenthStandardTotalPercentage: { type: Number, default: 0 },
  },
  { _id: false }
);

const twelfthMarksSchema = new mongoose.Schema(
  {
    physics: { type: Number, min: 0, max: 100, default: 0 },
    chemistry: { type: Number, min: 0, max: 100, default: 0 },
    biology: { type: Number, min: 0, max: 100, default: 0 },
    english: { type: Number, min: 0, max: 100, default: 0 },
    englishPassed: { type: Boolean, default: false },
  },
  { _id: false }
);

const documentMetadataSchema = new mongoose.Schema(
  {
    aadharAddress: { type: String, trim: true },
    aadharName: { type: String, trim: true },
    aadharDateOfBirth: { type: Date },
    aadharAutoExtracted: { type: Boolean, default: false },
    aadharExtractedAt: { type: Date },
    aadharFrontOcrText: { type: String, default: '' },
    aadharBackOcrText: { type: String, default: '' },
    aadharFrontOcrHash: { type: String, default: '' },
    aadharBackOcrHash: { type: String, default: '' },
    aadharOcrCacheKey: { type: String, default: '' },
    dobAsPerTenth: { type: Date },
    casteCertificateName: { type: String, trim: true },
    casteCertificateIssueDate: { type: Date },
    pwdDisabilityPercentage: { type: Number, min: 0, max: 100 },
    pwdDisabilityType: { type: String, trim: true },
    pwdLowerLimbConfirmed: { type: Boolean, default: false },
    obcCertificateDate: { type: Date },
    ewsCertificateDate: { type: Date },
    nccCertificateType: { type: String, enum: ['A', 'B', 'C', 'NONE', ''], default: 'NONE' },
    nccCertificateGrade: { type: String, enum: ['A', 'B', 'C', 'NONE', ''], default: 'NONE' },
  },
  { _id: false }
);

const documentVerificationCheckSchema = new mongoose.Schema(
  {
    type: { type: String, required: true },
    label: { type: String, default: '' },
    appUploaded: { type: Boolean, default: false },
    cnetUploaded: { type: Boolean, default: false },
    matched: { type: Boolean, default: false },
    message: { type: String, default: '' },
  },
  { _id: false }
);

const uploadedDocumentSchema = new mongoose.Schema(
  {
    type: {
      type: String,
      enum: ['aadhar', 'aadharFront', 'aadharBack', 'photo', 'pwd', 'obc', 'ews', 'ncc', 'tenth', 'twelfth', 'caste', 'other'],
      required: true,
    },
    source: { type: String, enum: ['app', 'cnet'], default: 'app' },
    filename: { type: String, required: true },
    originalName: { type: String, required: true },
    mimeType: { type: String, required: true },
    path: { type: String, required: true },
    fileHash: { type: String, default: '' },
    uploadedAt: { type: Date, default: Date.now },
  },
  { _id: true }
);

const candidateSchema = new mongoose.Schema(
  {
    passwordHash: { type: String, required: true, select: false },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    mobile: { type: String, required: true, trim: true },

    registrationId: { type: String, trim: true },
    rollNo: { type: String, trim: true },
    openRank: { type: Number, min: 1 },
    categoryRank: { type: Number, min: 1 },
    subCategoryRank: { type: Number, min: 1 },
    fullName: { type: String, trim: true },
    fatherName: { type: String, trim: true },
    motherName: { type: String, trim: true },
    nameAsPerTenth: { type: String, trim: true },
    address: { type: String, trim: true },
    dateOfBirth: { type: Date },
    hostelFacility: { type: String, enum: ['Yes', 'No', ''], default: '' },
    gender: { type: String, trim: true },

    maxExamQuestions: { type: Number, default: EXAM_TOTAL_MARKS, immutable: true },
    examSubjectMarks: { type: examSubjectMarksSchema, default: () => ({}) },
    totalExamMarks: { type: Number, min: 0, max: EXAM_TOTAL_MARKS, default: 0 },

    cnetPercentile: { type: Number, min: 0, max: 100, default: 0 },
    percentileCutoffGate: { type: Number, min: 0, max: 100 },
    percentileStatus: { type: String, default: 'Pending' },

    tieBreakingMatrix: { type: [tieBreakingEntrySchema], default: [] },

    mainCategory: {
      type: String,
      enum: ['UR', 'EWS', 'OBC', 'SC', 'ST'],
      default: 'UR',
    },
    subCategory: {
      type: String,
      enum: ['OPEN', 'PH', 'EX', 'FF', 'NCC'],
      default: 'OPEN',
    },

    twelfthMarks: { type: twelfthMarksSchema, default: () => ({}) },
    tenthStandardTotalPercentage: { type: Number, min: 0, max: 100, default: 0 },

    documentMetadata: { type: documentMetadataSchema, default: () => ({}) },
    uploadedDocuments: { type: [uploadedDocumentSchema], default: [] },
    documentVerification: {
      status: { type: String, enum: ['Pending', 'Matched', 'Mismatch'], default: 'Pending' },
      lastCheckedAt: { type: Date },
      photoVisuallyConfirmed: { type: Boolean, default: false },
      photoConfirmedAt: { type: Date },
      aadharAdminOverride: { type: Boolean, default: false },
      aadharOverrideAt: { type: Date },
      checks: { type: [documentVerificationCheckSchema], default: [] },
    },
    applicationFinalized: { type: Boolean, default: false },
    finalizedAt: { type: Date },

    coreEligibilityStatus: { type: String, default: 'Pending Review' },
    rejectedByAdmin: { type: Boolean, default: false },
    submittedAt: { type: Date },
    status: {
      type: String,
      enum: ['Draft', 'Pending', 'Approved', 'Rejected', 'Waitlisted'],
      default: 'Draft',
    },
    allottedQuotaUsed: { type: String, default: '' },
    seatMatrixAllocationStatus: { type: String, default: 'Not Allocated' },

    auditLog: [{ message: String, timestamp: { type: Date, default: Date.now } }],
  },
  { timestamps: true }
);

candidateSchema.index(
  { registrationId: 1 },
  {
    unique: true,
    partialFilterExpression: {
      registrationId: { $exists: true, $type: 'string', $gt: '' },
    },
  }
);

candidateSchema.pre('save', function normalizeRegistrationFields(next) {
  if (!this.registrationId?.trim()) {
    this.registrationId = undefined;
  } else {
    this.registrationId = this.registrationId.trim();
  }
  if (!this.rollNo?.trim()) {
    this.rollNo = undefined;
  } else {
    this.rollNo = this.rollNo.trim();
  }
  if (this.categoryRank == null || this.categoryRank === '') {
    this.categoryRank = undefined;
  }
  if (this.subCategoryRank == null || this.subCategoryRank === '') {
    this.subCategoryRank = undefined;
  }
  next();
});

candidateSchema.pre('save', function syncDerivedFields(next) {
  const marks = this.examSubjectMarks || {};
  this.totalExamMarks = SUBJECT_KEYS.reduce((sum, key) => sum + (marks[key] || 0), 0);

  const ageOnCutoff = computeAgeOnDate(this.dateOfBirth, new Date('2026-12-31'));
  this.tieBreakingMatrix = [
    {
      biologyMarks: marks.biology || 0,
      chemistryMarks: marks.chemistry || 0,
      physicsMarks: marks.physics || 0,
      nursingAptitudeMarks: marks.nursingAptitude || 0,
      englishMarks: marks.english || 0,
      candidateAge: ageOnCutoff,
      tenthStandardTotalPercentage: this.tenthStandardTotalPercentage || 0,
    },
  ];
  next();
});

export function computeAgeOnDate(dob, referenceDate) {
  if (!dob) return 0;
  const birth = new Date(dob);
  const ref = new Date(referenceDate);
  let age = ref.getFullYear() - birth.getFullYear();
  const monthDiff = ref.getMonth() - birth.getMonth();
  if (monthDiff < 0 || (monthDiff === 0 && ref.getDate() < birth.getDate())) {
    age -= 1;
  }
  return age;
}

export const Candidate = mongoose.model('Candidate', candidateSchema);

export async function fixRegistrationIdIndex() {
  await Candidate.updateMany(
    {
      registrationId: { $in: [null, ''] },
      applicationId: { $exists: true, $type: 'string', $gt: '' },
    },
    [{ $set: { registrationId: '$applicationId' } }]
  );

  await Candidate.updateMany(
    { $or: [{ registrationId: null }, { registrationId: '' }] },
    { $unset: { registrationId: 1 } }
  );

  await Candidate.updateMany({}, { $unset: { applicationId: 1 } });

  const indexes = await Candidate.collection.indexes();
  for (const idx of indexes) {
    if (idx.key?.applicationId === 1) {
      await Candidate.collection.dropIndex(idx.name);
    }
    if (idx.key?.registrationId === 1 && !idx.partialFilterExpression) {
      await Candidate.collection.dropIndex(idx.name);
    }
  }

  await Candidate.syncIndexes();
}

export async function healMisclassifiedRejections() {
  const rejected = await Candidate.updateMany(
    { status: 'Rejected', rejectedByAdmin: { $ne: true } },
    {
      $set: {
        status: 'Draft',
        coreEligibilityStatus: 'Draft — complete your application and upload documents',
      },
    }
  );
  const pending = await Candidate.updateMany(
    { status: 'Pending', submittedAt: { $exists: false } },
    { $set: { status: 'Draft' } }
  );
  const total = rejected.modifiedCount + pending.modifiedCount;
  if (total > 0) {
    console.log(`Restored ${total} application(s) to editable Draft status`);
  }
}
