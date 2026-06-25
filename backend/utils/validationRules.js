import { computeAgeOnDate } from '../models/Candidate.js';
import {
  validateAadharConsistency,
  validateCasteCertificate,
  validateObcEwsCertificateYear,
  validateRequiredDocumentsUploaded,
} from './documentRules.js';

const CERT_VALIDITY_CUTOFF = new Date('2026-04-01T00:00:00.000Z');
const AGE_REFERENCE_DATE = new Date('2026-12-31T00:00:00.000Z');

export function resolvePercentileCutoff(mainCategory, subCategory) {
  if (['SC', 'ST', 'OBC'].includes(mainCategory)) return 40;
  if (subCategory === 'PH') return 45;
  return 50;
}

export function validatePercentileGate(candidate) {
  const cutoff = resolvePercentileCutoff(candidate.mainCategory, candidate.subCategory);
  candidate.percentileCutoffGate = cutoff;

  if ((candidate.cnetPercentile ?? 0) < cutoff) {
    return {
      passed: false,
      status: 'Rejected',
      message: 'Ineligible - Fails Minimum Qualifying Entrance Percentile Cutoff',
      cutoff,
    };
  }

  return {
    passed: true,
    status: 'Eligible',
    message: `Meets ${cutoff}th percentile gate`,
    cutoff,
  };
}

export function validateTwelfthCompliance(candidate) {
  const twelfth = candidate.twelfthMarks || {};
  const pcbAggregate =
    (twelfth.physics || 0) + (twelfth.chemistry || 0) + (twelfth.biology || 0);
  const pcbAverage = pcbAggregate / 3;

  const isReserved = ['SC', 'ST', 'OBC'].includes(candidate.mainCategory);
  const isGeneral = ['UR', 'EWS'].includes(candidate.mainCategory);
  const requiredPcb = isReserved ? 40 : isGeneral ? 45 : 45;

  if (pcbAverage < requiredPcb) {
    return {
      passed: false,
      message: `Ineligible - 12th PCB aggregate ${pcbAverage.toFixed(1)}% below required ${requiredPcb}%`,
    };
  }

  if (!twelfth.englishPassed) {
    return {
      passed: false,
      message: 'Ineligible - English not passed individually in 12th standard',
    };
  }

  return { passed: true, message: '12th standard PCB and English compliance verified' };
}

export function validateAge(candidate) {
  const age = computeAgeOnDate(candidate.dateOfBirth, AGE_REFERENCE_DATE);
  if (age < 17) {
    return { passed: false, message: 'Ineligible - Age Deficit', age };
  }
  return { passed: true, message: `Age verified: ${age} years on 31-Dec-2026`, age };
}

export function validatePwdCertificate(candidate) {
  if (candidate.subCategory !== 'PH') {
    return { passed: true, message: 'PwD certificate check not applicable' };
  }

  const meta = candidate.documentMetadata || {};
  const percentage = meta.pwdDisabilityPercentage;
  const type = (meta.pwdDisabilityType || '').toLowerCase();

  const inRange = percentage >= 40 && percentage <= 50;
  const lowerLimb =
    meta.pwdLowerLimbConfirmed ||
    type.includes('lower limb') ||
    type.includes('lower extremity') ||
    type.includes('lower extrimity') ||
    type.includes('loco-motor');

  if (!inRange || !lowerLimb) {
    return {
      passed: false,
      message:
        'Ineligible - PwD certificate must show 40-50% disability confined to lower extremity (lower limb)',
    };
  }

  return { passed: true, message: 'Horizontal PwD reservation certificate validated' };
}

export function validateObcEwsTimeline(candidate) {
  return validateObcEwsCertificateYear(candidate);
}

export function validateNccQuota(candidate) {
  if (candidate.subCategory !== 'NCC') {
    return { passed: true, message: 'NCC quota gate not applicable' };
  }

  const meta = candidate.documentMetadata || {};
  const certType = (meta.nccCertificateType || '').toUpperCase();
  const certGrade = (meta.nccCertificateGrade || '').toUpperCase();

  if (certType === 'A' || certType === 'B') {
    return {
      passed: false,
      message: 'Ineligible - NCC A/B certificates are not acceptable; only C certificate with grade B',
    };
  }

  if (certType !== 'C' || certGrade !== 'B') {
    return {
      passed: false,
      message: 'Ineligible - Only valid NCC C certificate with grade B is acceptable',
    };
  }

  return { passed: true, message: 'NCC C certificate grade B validated' };
}

export function validatePersonalDetails(candidate) {
  const failures = [];

  if (!candidate.fullName?.trim()) {
    failures.push('Full name is required');
  }
  if (!candidate.fatherName?.trim()) {
    failures.push("Father's name is required");
  }
  if (!candidate.motherName?.trim()) {
    failures.push("Mother's name is required");
  }
  if (!candidate.email?.trim()) {
    failures.push('Email is required');
  }
  if (!candidate.mobile?.trim()) {
    failures.push('Mobile number is required');
  }
  if (!candidate.address?.trim()) {
    failures.push('Residential address is required');
  }
  if (!candidate.dateOfBirth) {
    failures.push('Date of birth is required');
  }
  if (!['Yes', 'No'].includes(candidate.hostelFacility)) {
    failures.push('Hostel Facility selection is required');
  }
  if (!candidate.registrationId?.trim()) {
    failures.push('Registration ID is required');
  }
  if (!candidate.rollNo?.trim()) {
    failures.push('Roll No. is required');
  }
  if (!candidate.openRank || candidate.openRank < 1) {
    failures.push('Open Rank is required');
  }

  return {
    passed: failures.length === 0,
    message: failures.length ? failures.join('; ') : 'Personal details complete',
  };
}

export function runValidationPipeline(candidate, { autoReject = true, skipAadhar = false } = {}) {
  const checks = [
    validatePersonalDetails(candidate),
    validatePercentileGate(candidate),
    validateTwelfthCompliance(candidate),
    validateAge(candidate),
    ...(skipAadhar ? [] : [validateAadharConsistency(candidate)]),
    validateRequiredDocumentsUploaded(candidate),
    validateCasteCertificate(candidate),
    validatePwdCertificate(candidate),
    validateObcEwsTimeline(candidate),
    validateNccQuota(candidate),
  ];

  const failures = checks.filter((check) => !check.passed);
  const percentileCheck = checks[0];

  candidate.percentileStatus = percentileCheck.passed
    ? `Qualified (>= ${percentileCheck.cutoff}th percentile)`
    : `Below cutoff (${percentileCheck.cutoff}th required)`;

  if (failures.length) {
    candidate.coreEligibilityStatus = failures.map((f) => f.message).join('; ');
    if (autoReject) {
      candidate.status = 'Rejected';
    }
    return { eligible: false, checks, failures };
  }

  candidate.coreEligibilityStatus = 'Eligible - All institutional pass gates cleared';
  return { eligible: true, checks, failures: [] };
}

export function getInstitutionalFailureMessages(validation) {
  return (validation.failures || []).map((f) => f.message).filter(Boolean);
}

export function formatInstitutionalBlockReason(failureMessages) {
  if (!failureMessages?.length) {
    return 'Candidate fails institutional pass gates';
  }
  const lines = failureMessages.map((message, index) => `${index + 1}. ${message}`);
  return `Cannot approve — ${failureMessages.length} institutional pass gate(s) failed:\n\n${lines.join('\n')}`;
}
