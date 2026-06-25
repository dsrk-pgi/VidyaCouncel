import fs from 'fs';
import crypto from 'crypto';
import path from 'path';
import { Candidate } from '../models/Candidate.js';
import { SeatMatrix } from '../models/SeatMatrix.js';
import { runValidationPipeline, formatInstitutionalBlockReason, getInstitutionalFailureMessages } from '../utils/validationRules.js';
import {
  ALL_DOCUMENT_TYPES,
  AADHAR_DOC_TYPES,
  runDocumentCrossMatch,
  validateAadharConsistency,
  DOCUMENT_LABELS,
  getAppDocuments,
  getCnetDocuments,
} from '../utils/documentRules.js';
import { UPLOAD_DIR } from '../middleware/upload.js';
import { syncAadharMetadata } from '../utils/aadharExtraction.js';

const APP_DOCUMENT_TYPES = ALL_DOCUMENT_TYPES;

function appendAudit(candidate, message) {
  candidate.auditLog.push({ message, timestamp: new Date() });
}

function isCandidateEditable(candidate) {
  if (candidate.status === 'Approved') return false;
  if (candidate.status === 'Rejected' && candidate.rejectedByAdmin) return false;
  return true;
}

function healAutoRejected(candidate) {
  let healed = false;
  if (candidate.status === 'Rejected' && !candidate.rejectedByAdmin) {
    candidate.status = 'Draft';
    candidate.coreEligibilityStatus = 'Draft — complete your application and upload documents';
    healed = true;
  }
  if (candidate.status === 'Pending' && !candidate.submittedAt) {
    candidate.status = 'Draft';
    healed = true;
  }
  return healed;
}

function hashFile(filePath) {
  const buffer = fs.readFileSync(filePath);
  return crypto.createHash('sha256').update(buffer).digest('hex');
}

function applyCrossMatchToCandidate(candidate) {
  const prev = candidate.documentVerification || {};
  const crossMatch = runDocumentCrossMatch(candidate);
  candidate.documentVerification = {
    status: crossMatch.allMatched ? 'Matched' : 'Pending',
    lastCheckedAt: new Date(),
    checks: crossMatch.checks,
    photoVisuallyConfirmed: prev.photoVisuallyConfirmed || false,
    photoConfirmedAt: prev.photoConfirmedAt,
  };
  return crossMatch;
}

export async function getMyProfile(req, res) {
  try {
    const candidate = await Candidate.findById(req.user.id);
    if (!candidate) return res.status(404).json({ error: 'Candidate not found' });

    if (healAutoRejected(candidate)) {
      appendAudit(candidate, 'Application restored to draft — you can continue editing');
      await candidate.save();
    }

    res.json(candidate);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
}

export async function updateMyProfile(req, res) {
  try {
    const candidate = await Candidate.findById(req.user.id);
    if (!candidate) return res.status(404).json({ error: 'Candidate not found' });

    healAutoRejected(candidate);

    if (!isCandidateEditable(candidate)) {
      return res.status(403).json({ error: 'Application is locked and cannot be edited' });
    }

    const { passwordHash, ...updates } = req.body;

    if (updates.email?.trim()) {
      const normalizedEmail = updates.email.trim().toLowerCase();
      if (normalizedEmail !== candidate.email) {
        const existing = await Candidate.findOne({
          email: normalizedEmail,
          _id: { $ne: candidate._id },
        });
        if (existing) {
          return res.status(409).json({ error: 'Email already registered by another account' });
        }
        candidate.email = normalizedEmail;
      }
      delete updates.email;
    }

    if (updates.mobile?.trim()) {
      candidate.mobile = updates.mobile.trim();
      delete updates.mobile;
    }

    Object.assign(candidate, updates);

    const meta = candidate.documentMetadata || {};
    const appDocs = getAppDocuments(candidate);
    const hasAadharFront = appDocs.some((d) => d.type === 'aadharFront' || d.type === 'aadhar');
    const hasAadharBack = appDocs.some((d) => d.type === 'aadharBack');
    if (hasAadharFront && hasAadharBack && (!meta.aadharName?.trim() || !meta.aadharAddress?.trim())) {
      try {
        await syncAadharMetadata(candidate);
      } catch {
        // Profile save continues; validation surfaces any remaining gaps.
      }
    }

    const validation = runValidationPipeline(candidate, { autoReject: false });
    validation.failures.forEach((failure) => appendAudit(candidate, failure.message));

    const wasPending = candidate.status === 'Pending' && candidate.submittedAt;
    if (validation.eligible) {
      appendAudit(
        candidate,
        wasPending
          ? 'Application details updated — all institutional gates currently pass'
          : 'Draft saved — all institutional gates currently pass'
      );
    } else {
      appendAudit(
        candidate,
        wasPending
          ? 'Application details updated — complete remaining items before resubmitting'
          : 'Draft saved — complete remaining items before submitting'
      );
    }

    if (candidate.status !== 'Pending') {
      candidate.status = 'Draft';
    }

    await candidate.save();
    res.json({
      ...candidate.toObject(),
      validationIssues: validation.failures.map((f) => f.message),
      canSubmit: validation.eligible,
    });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
}

export async function submitMyApplication(req, res) {
  try {
    const candidate = await Candidate.findById(req.user.id);
    if (!candidate) return res.status(404).json({ error: 'Candidate not found' });

    healAutoRejected(candidate);

    if (!isCandidateEditable(candidate)) {
      return res.status(403).json({ error: 'Application is locked and cannot be submitted' });
    }

    try {
      await syncAadharMetadata(candidate);
    } catch {
      // Submission can continue; validation will surface missing extracted fields.
    }

    const validation = runValidationPipeline(candidate, { autoReject: false });
    validation.failures.forEach((failure) => appendAudit(candidate, failure.message));

    if (!validation.eligible) {
      await candidate.save();
      return res.status(422).json({
        error: 'Application cannot be submitted yet. Complete all required fields and upload documents.',
        validationIssues: validation.failures.map((f) => f.message),
        candidate,
      });
    }

    candidate.status = 'Pending';
    candidate.submittedAt = new Date();
    appendAudit(candidate, 'Application submitted for admin review');
    await candidate.save();

    res.json({
      ...candidate.toObject(),
      message: 'Application submitted successfully for review',
    });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
}

export async function uploadDocument(req, res) {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'No file uploaded' });
    }

    const { type } = req.body;
    if (!APP_DOCUMENT_TYPES.includes(type)) {
      fs.unlinkSync(req.file.path);
      return res.status(400).json({ error: 'Invalid document type' });
    }

    const candidate = await Candidate.findById(req.user.id);
    if (!candidate) return res.status(404).json({ error: 'Candidate not found' });

    healAutoRejected(candidate);

    if (!isCandidateEditable(candidate)) {
      fs.unlinkSync(req.file.path);
      return res.status(403).json({ error: 'Application is locked' });
    }

    candidate.uploadedDocuments = candidate.uploadedDocuments.filter(
      (doc) => !(doc.type === type && doc.source !== 'cnet')
    );
    candidate.uploadedDocuments.push({
      type,
      source: 'app',
      filename: req.file.filename,
      originalName: req.file.originalname,
      mimeType: req.file.mimetype,
      path: req.file.path,
      fileHash: hashFile(req.file.path),
    });
    candidate.documentVerification = candidate.documentVerification || {};
    candidate.documentVerification.status = 'Pending';
    if (type === 'photo') {
      candidate.documentVerification.photoVisuallyConfirmed = false;
      candidate.documentVerification.photoConfirmedAt = undefined;
    }
    appendAudit(candidate, `App document uploaded: ${type} (${req.file.originalname})`);

    if (['aadharFront', 'aadharBack', 'aadhar'].includes(type)) {
      try {
        const extraction = await syncAadharMetadata(candidate);
        if (extraction.synced && extraction.parsed) {
          const parts = [];
          if (extraction.parsed.name) parts.push('name');
          if (extraction.parsed.address) parts.push('address');
          if (extraction.parsed.dateOfBirth) parts.push('date of birth');
          if (parts.length) {
            appendAudit(candidate, `Aadhar auto-extracted from card: ${parts.join(', ')}`);
          }
        }
      } catch (extractError) {
        appendAudit(candidate, `Aadhar OCR failed — upload clearer images or enter details manually`);
      }
    }

    const validation = runValidationPipeline(candidate, { autoReject: false });
    if (candidate.status !== 'Pending') {
      candidate.status = 'Draft';
    }

    await candidate.save();

    res.status(201).json({
      ...candidate.toObject(),
      validationIssues: validation.failures.map((f) => f.message),
      canSubmit: validation.eligible,
    });
  } catch (error) {
    if (req.file?.path && fs.existsSync(req.file.path)) {
      fs.unlinkSync(req.file.path);
    }
    res.status(400).json({ error: error.message });
  }
}

export async function downloadDocument(req, res) {
  try {
    const candidate = await Candidate.findById(req.user.id);
    if (!candidate) return res.status(404).json({ error: 'Candidate not found' });

    const doc = candidate.uploadedDocuments.id(req.params.docId);
    if (!doc) return res.status(404).json({ error: 'Document not found' });

    const filePath = doc.path && fs.existsSync(doc.path)
      ? doc.path
      : path.join(UPLOAD_DIR, req.user.id, doc.source === 'cnet' ? 'cnet' : '', doc.filename);
    if (!fs.existsSync(filePath)) {
      return res.status(404).json({ error: 'File not found on disk' });
    }

    res.download(filePath, doc.originalName);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
}

export async function uploadCnetDocument(req, res) {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'No file uploaded' });
    }

    const { type } = req.body;
    if (!APP_DOCUMENT_TYPES.includes(type)) {
      fs.unlinkSync(req.file.path);
      return res.status(400).json({ error: 'Invalid document type' });
    }
    if (AADHAR_DOC_TYPES.includes(type)) {
      fs.unlinkSync(req.file.path);
      return res.status(400).json({
        error: 'Aadhar is verified automatically by the application and does not require CNET cross-match',
      });
    }

    const candidate = await Candidate.findById(req.params.id);
    if (!candidate) return res.status(404).json({ error: 'Candidate not found' });

    candidate.uploadedDocuments = candidate.uploadedDocuments.filter(
      (doc) => !(doc.type === type && doc.source === 'cnet')
    );
    candidate.uploadedDocuments.push({
      type,
      source: 'cnet',
      filename: req.file.filename,
      originalName: req.file.originalname,
      mimeType: req.file.mimetype,
      path: req.file.path,
      fileHash: hashFile(req.file.path),
    });

    if (type === 'photo') {
      candidate.documentVerification = candidate.documentVerification || {};
      candidate.documentVerification.photoVisuallyConfirmed = false;
      candidate.documentVerification.photoConfirmedAt = undefined;
    }

    const crossMatch = applyCrossMatchToCandidate(candidate);

    appendAudit(
      candidate,
      `CNET document uploaded by admin: ${type} (${req.file.originalname})`
    );
    await candidate.save();
    res.status(201).json({ candidate, crossMatch });
  } catch (error) {
    if (req.file?.path && fs.existsSync(req.file.path)) {
      fs.unlinkSync(req.file.path);
    }
    res.status(400).json({ error: error.message });
  }
}

export async function verifyDocuments(req, res) {
  try {
    const candidate = await Candidate.findById(req.params.id);
    if (!candidate) return res.status(404).json({ error: 'Candidate not found' });

    try {
      await syncAadharMetadata(candidate);
    } catch (extractError) {
      appendAudit(candidate, 'Aadhar OCR failed during verification refresh');
    }

    const crossMatch = applyCrossMatchToCandidate(candidate);
    const validation = runValidationPipeline(candidate, { autoReject: false });

    appendAudit(
      candidate,
      crossMatch.allMatched
        ? 'Document cross-match completed — all app and CNET copies verified'
        : 'Document cross-match pending — missing copies or photo not confirmed'
    );
    await candidate.save();

    res.json({
      candidate,
      crossMatch,
      aadharVerification: validateAadharConsistency(candidate),
      eligibilityFailures: getInstitutionalFailureMessages(validation),
      documentLabels: DOCUMENT_LABELS,
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
}

export async function confirmPhotoMatch(req, res) {
  try {
    const candidate = await Candidate.findById(req.params.id);
    if (!candidate) return res.status(404).json({ error: 'Candidate not found' });

    const appPhoto = getAppDocuments(candidate).find((doc) => doc.type === 'photo');
    const cnetPhoto = getCnetDocuments(candidate).find((doc) => doc.type === 'photo');

    if (!appPhoto || !cnetPhoto) {
      return res.status(422).json({ error: 'Both app photo and CNET examination photo are required' });
    }

    candidate.documentVerification = candidate.documentVerification || {};
    candidate.documentVerification.photoVisuallyConfirmed = true;
    candidate.documentVerification.photoConfirmedAt = new Date();

    const crossMatch = runDocumentCrossMatch(candidate);
    candidate.documentVerification.status = crossMatch.allMatched ? 'Matched' : 'Pending';
    candidate.documentVerification.lastCheckedAt = new Date();
    candidate.documentVerification.checks = crossMatch.checks;
    appendAudit(candidate, 'Admin confirmed app photo matches CNET examination photo');
    await candidate.save();

    res.json({ candidate, crossMatch });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
}

export async function downloadAdminDocument(req, res) {
  try {
    const candidate = await Candidate.findById(req.params.id);
    if (!candidate) return res.status(404).json({ error: 'Candidate not found' });

    const doc = candidate.uploadedDocuments.id(req.params.docId);
    if (!doc) return res.status(404).json({ error: 'Document not found' });

    const subfolder = doc.source === 'cnet' ? 'cnet' : '';
    const filePath = path.join(UPLOAD_DIR, req.params.id, subfolder, doc.filename);
    if (!fs.existsSync(filePath)) {
      return res.status(404).json({ error: 'File not found on disk' });
    }

    res.download(filePath, doc.originalName);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
}

export async function getDocumentRequirements(req, res) {
  res.json({
    labels: DOCUMENT_LABELS,
    message: 'Use getRequiredDocumentTypes on frontend with category/subcategory',
  });
}

export async function listCandidates(req, res) {
  try {
    const candidates = await Candidate.find().sort({ createdAt: -1 });
    res.json(candidates);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
}

export async function getCandidate(req, res) {
  try {
    const candidate = await Candidate.findById(req.params.id);
    if (!candidate) return res.status(404).json({ error: 'Candidate not found' });
    res.json(candidate);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
}

export async function createCandidate(req, res) {
  try {
    const candidate = new Candidate(req.body);
    const validation = runValidationPipeline(candidate);

    validation.failures.forEach((failure) => appendAudit(candidate, failure.message));
    if (validation.eligible) {
      appendAudit(candidate, 'Auto-validation passed all institutional gates');
    }

    await candidate.save();
    res.status(201).json(candidate);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
}

export async function updateCandidate(req, res) {
  try {
    const candidate = await Candidate.findById(req.params.id);
    if (!candidate) return res.status(404).json({ error: 'Candidate not found' });

    Object.assign(candidate, req.body);
    const validation = runValidationPipeline(candidate);

    validation.failures.forEach((failure) => appendAudit(candidate, failure.message));
    if (validation.eligible) {
      appendAudit(candidate, 'Re-validation passed all institutional gates');
    }

    await candidate.save();
    res.json(candidate);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
}

export async function approveCandidate(req, res) {
  try {
    const candidate = await Candidate.findById(req.params.id);
    if (!candidate) {
      return res.status(404).json({ error: 'Candidate not found' });
    }

    const overrideAadhar = req.body?.overrideAadhar === true;

    const crossMatch = runDocumentCrossMatch(candidate);
    if (!crossMatch.allMatched) {
      const pending = crossMatch.checks
        .filter((check) => !check.matched)
        .map((check) => check.message || `${check.label}: not verified`);
      return res.status(422).json({
        error: `Complete document cross-match before approval:\n\n${pending.map((m, i) => `${i + 1}. ${m}`).join('\n')}`,
        crossMatch,
        candidate,
      });
    }

    try {
      await syncAadharMetadata(candidate);
    } catch {
      appendAudit(candidate, 'Aadhar OCR failed during approval check');
    }

    if (overrideAadhar) {
      const aadharCheck = validateAadharConsistency(candidate);
      if (!aadharCheck.passed) {
        candidate.documentVerification = candidate.documentVerification || {};
        candidate.documentVerification.aadharAdminOverride = true;
        candidate.documentVerification.aadharOverrideAt = new Date();
        appendAudit(
          candidate,
          `Admin Aadhar override — manual review: ${aadharCheck.failures.join('; ')}`
        );
      }
    }

    const validation = runValidationPipeline(candidate, {
      autoReject: false,
      skipAadhar: overrideAadhar,
    });
    await candidate.save();

    if (!validation.eligible) {
      const failureMessages = getInstitutionalFailureMessages(validation);
      if (overrideAadhar) {
        candidate.documentVerification = candidate.documentVerification || {};
        candidate.documentVerification.aadharAdminOverride = false;
        candidate.documentVerification.aadharOverrideAt = undefined;
      }
      await candidate.save();
      return res.status(422).json({
        error: formatInstitutionalBlockReason(failureMessages),
        failureMessages,
        failures: validation.failures,
        candidate,
      });
    }

    const { mainCategory, subCategory } = candidate;
    const remainingExpr = { $gt: [{ $subtract: ['$total_seats', '$filled_seats'] }, 0] };

    const seatUpdate = await SeatMatrix.findOneAndUpdate(
      {
        mainCategory,
        subCategory,
        $expr: remainingExpr,
      },
      { $inc: { filled_seats: 1 } },
      { new: true }
    );

    if (!seatUpdate) {
      appendAudit(candidate, 'No seats available for this category/sub-category combination.');
      candidate.seatMatrixAllocationStatus = 'Pool Exhausted';
      await candidate.save();
      return res.status(409).json({
        error: 'No seats available for this category/sub-category combination.',
        candidate,
      });
    }

    candidate.status = 'Approved';
    candidate.allottedQuotaUsed = `${mainCategory}/${subCategory}`;
    candidate.seatMatrixAllocationStatus = 'Allocated';
    candidate.applicationFinalized = true;
    candidate.finalizedAt = new Date();
    candidate.documentVerification.status = 'Matched';
    appendAudit(
      candidate,
      `Approved — application data and documents stored; seat allocated: ${mainCategory}/${subCategory}`
    );

    try {
      await candidate.save();
    } catch (saveError) {
      await SeatMatrix.findOneAndUpdate(
        { mainCategory, subCategory },
        { $inc: { filled_seats: -1 } }
      );
      throw saveError;
    }

    const remaining = seatUpdate.total_seats - seatUpdate.filled_seats;
    res.json({ candidate, seatMatrix: { ...seatUpdate.toObject(), remaining_seats: remaining } });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
}

export async function rejectCandidate(req, res) {
  try {
    const candidate = await Candidate.findById(req.params.id);
    if (!candidate) return res.status(404).json({ error: 'Candidate not found' });

    candidate.status = 'Rejected';
    candidate.rejectedByAdmin = true;
    appendAudit(candidate, req.body.reason || 'Manually rejected by administrator');
    await candidate.save();
    res.json(candidate);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
}

export async function validateCandidate(req, res) {
  try {
    const candidate = await Candidate.findById(req.params.id);
    if (!candidate) return res.status(404).json({ error: 'Candidate not found' });

    const validation = runValidationPipeline(candidate);
    validation.failures.forEach((failure) => appendAudit(candidate, failure.message));
    await candidate.save();
    res.json({ candidate, validation });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
}
