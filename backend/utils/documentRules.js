export const DOCUMENT_LABELS = {
  aadharFront: 'Aadhar Card (Front)',
  aadharBack: 'Aadhar Card (Back)',
  photo: 'Passport Photo',
  tenth: '10th Marksheet / Certificate',
  twelfth: '12th Marksheet / Certificate',
  caste: 'Caste Certificate',
  obc: 'OBC Certificate',
  ews: 'EWS Certificate',
  pwd: 'PwD Certificate',
  ncc: 'NCC Certificate',
};

export const ALL_DOCUMENT_TYPES = Object.keys(DOCUMENT_LABELS);

export function hasUploadedDoc(docs, type) {
  if (type === 'aadharFront') {
    return docs.some((doc) => doc.type === 'aadharFront' || doc.type === 'aadhar');
  }
  return docs.some((doc) => doc.type === type);
}

export function findUploadedDoc(docs, type) {
  if (type === 'aadharFront') {
    return docs.find((doc) => doc.type === 'aadharFront' || doc.type === 'aadhar');
  }
  return docs.find((doc) => doc.type === type);
}

export function getRequiredDocumentTypes(mainCategory, subCategory) {
  const types = ['aadharFront', 'aadharBack', 'photo', 'tenth', 'twelfth'];
  if (['SC', 'ST'].includes(mainCategory)) types.push('caste');
  if (mainCategory === 'OBC') types.push('obc');
  if (mainCategory === 'EWS') types.push('ews');
  if (subCategory === 'PH') types.push('pwd');
  if (subCategory === 'NCC') types.push('ncc');
  return types;
}

/** Documents the admin cross-matches against CNET portal copies (Aadhar excluded — app verifies internally). */
export const AADHAR_DOC_TYPES = ['aadharFront', 'aadharBack'];

export function getAdminCrossMatchDocumentTypes(mainCategory, subCategory) {
  return getRequiredDocumentTypes(mainCategory, subCategory).filter(
    (type) => !AADHAR_DOC_TYPES.includes(type)
  );
}

const CITY_ALIASES = new Map([
  ['prayagraj', 'allahabad'],
  ['allahabad', 'prayagraj'],
  ['ilahabad', 'allahabad'],
]);

export function normalizeText(str) {
  return (str || '')
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function expandCityAliases(text) {
  let expanded = text;
  for (const [from, to] of CITY_ALIASES) {
    if (expanded.includes(from)) {
      expanded = `${expanded} ${to}`;
    }
  }
  return expanded;
}

function extractPincode(str) {
  return (str || '').match(/\b(\d{6})\b/)?.[1] || null;
}

export function addressesMatch(addr1, addr2) {
  const a = expandCityAliases(normalizeText(addr1));
  const b = expandCityAliases(normalizeText(addr2));
  if (!a || !b) return false;
  if (a === b) return true;

  const pin1 = extractPincode(a);
  const pin2 = extractPincode(b);
  if (pin1 && pin2 && pin1 !== pin2) return false;

  const tokensA = new Set(a.split(' ').filter((t) => t.length > 2));
  const tokensB = new Set(b.split(' ').filter((t) => t.length > 2));
  let overlap = 0;
  for (const token of tokensA) {
    if (tokensB.has(token)) overlap += 1;
  }
  const ratio = overlap / Math.max(tokensA.size, tokensB.size, 1);
  const threshold = pin1 && pin2 && pin1 === pin2 ? 0.35 : 0.55;
  return ratio >= threshold;
}

export function sameDate(d1, d2) {
  if (!d1 || !d2) return false;
  return new Date(d1).toISOString().slice(0, 10) === new Date(d2).toISOString().slice(0, 10);
}

export function namesMatch(name1, name2) {
  const a = normalizeText(name1);
  const b = normalizeText(name2);
  if (!a || !b) return false;
  if (a === b) return true;
  return a.includes(b) || b.includes(a);
}

export function getAppDocuments(candidate) {
  return (candidate.uploadedDocuments || []).filter((doc) => doc.source !== 'cnet');
}

export function getCnetDocuments(candidate) {
  return (candidate.uploadedDocuments || []).filter((doc) => doc.source === 'cnet');
}

export function validateAadharConsistency(candidate) {
  const meta = candidate.documentMetadata || {};
  const failures = [];

  if (!meta.dobAsPerTenth && candidate.dateOfBirth) {
    if (!candidate.documentMetadata) candidate.documentMetadata = {};
    candidate.documentMetadata.dobAsPerTenth = candidate.dateOfBirth;
  }

  if (!candidate.address?.trim()) {
    failures.push('Residential address is required');
  }
  if (!meta.aadharAddress?.trim()) {
    failures.push(
      'Address could not be read from Aadhar back — upload a clear image of the back, or enter the address manually'
    );
  }
  if (
    candidate.address &&
    meta.aadharAddress &&
    !addressesMatch(candidate.address, meta.aadharAddress)
  ) {
    failures.push('Entered address does not match Aadhar address');
  }

  if (!candidate.nameAsPerTenth?.trim()) {
    failures.push('Name as per 10th certificate is required');
  }
  if (!meta.aadharName?.trim()) {
    failures.push(
      'Name could not be read from Aadhar front — upload a clear image of the front, or enter the name manually'
    );
  }
  if (
    candidate.nameAsPerTenth &&
    meta.aadharName &&
    !namesMatch(candidate.nameAsPerTenth, meta.aadharName)
  ) {
    failures.push('Name as per 10th certificate does not match name on Aadhar');
  }

  if (!candidate.dateOfBirth) {
    failures.push('Date of birth is required');
  }
  if (!meta.dobAsPerTenth) {
    failures.push('Date of birth as per 10th certificate is required');
  }
  if (!meta.aadharDateOfBirth) {
    failures.push(
      'Date of birth could not be read from Aadhar — upload a clear front image, or enter DOB manually'
    );
  }
  if (
    candidate.dateOfBirth &&
    meta.dobAsPerTenth &&
    !sameDate(candidate.dateOfBirth, meta.dobAsPerTenth)
  ) {
    failures.push('Date of birth does not match 10th certificate date of birth');
  }
  if (
    candidate.dateOfBirth &&
    meta.aadharDateOfBirth &&
    !sameDate(candidate.dateOfBirth, meta.aadharDateOfBirth)
  ) {
    failures.push('Date of birth does not match Aadhar date of birth');
  }
  if (
    meta.dobAsPerTenth &&
    meta.aadharDateOfBirth &&
    !sameDate(meta.dobAsPerTenth, meta.aadharDateOfBirth)
  ) {
    failures.push('10th certificate date of birth does not match Aadhar date of birth');
  }

  const aadharFront = findUploadedDoc(getAppDocuments(candidate), 'aadharFront');
  const aadharBack = findUploadedDoc(getAppDocuments(candidate), 'aadharBack');
  if (!aadharFront) {
    failures.push('Aadhar card (front) upload is required');
  }
  if (!aadharBack) {
    failures.push('Aadhar card (back) upload is required');
  }

  return {
    passed: failures.length === 0,
    message: failures[0] || 'Aadhar verified — address, name, and date of birth are consistent',
    failures,
  };
}

export function isAadharGateMessage(message) {
  const lower = (message || '').toLowerCase();
  return [
    'aadhar',
    'address could not be read from aadhar',
    'entered address does not match aadhar',
    'name could not be read from aadhar',
    'does not match name on aadhar',
    'could not be read from aadhar',
    'does not match aadhar date of birth',
    '10th certificate date of birth does not match aadhar',
    'aadhar card (front)',
    'aadhar card (back)',
  ].some((marker) => lower.includes(marker));
}

export function validateCasteCertificate(candidate) {
  if (!['SC', 'ST', 'OBC'].includes(candidate.mainCategory)) {
    return { passed: true, message: 'Caste certificate check not applicable' };
  }

  const meta = candidate.documentMetadata || {};
  const nameOnTenth = candidate.nameAsPerTenth || candidate.fullName;
  const nameOnCert = meta.casteCertificateName;

  if (['SC', 'ST'].includes(candidate.mainCategory)) {
    if (!nameOnCert?.trim()) {
      return {
        passed: false,
        message: 'Caste certificate name is required and must match 10th certificate name',
      };
    }
    if (!namesMatch(nameOnTenth, nameOnCert)) {
      return {
        passed: false,
        message: 'Caste certificate name must match name as per 10th certificate',
      };
    }
    if (!meta.casteCertificateIssueDate) {
      return { passed: false, message: 'Caste certificate issue date is required' };
    }
  }

  return { passed: true, message: 'Caste certificate metadata validated' };
}

export function validateObcEwsCertificateYear(candidate) {
  const meta = candidate.documentMetadata || {};
  const ewsCertMinIssueDate = new Date('2026-04-01T00:00:00.000Z');

  if (candidate.mainCategory === 'OBC') {
    if (!meta.obcCertificateDate) {
      return { passed: false, message: 'OBC certificate issue date is required' };
    }
    if (new Date(meta.obcCertificateDate).getFullYear() !== 2025) {
      return { passed: false, message: 'OBC certificate issue date must be in year 2025' };
    }
  }

  if (candidate.mainCategory === 'EWS') {
    if (!meta.ewsCertificateDate) {
      return { passed: false, message: 'EWS certificate issue date is required' };
    }
    const issueDate = new Date(meta.ewsCertificateDate);
    if (issueDate < ewsCertMinIssueDate) {
      return {
        passed: false,
        message: 'EWS certificate issue date must be on or after 1 April 2026',
      };
    }
  }

  return { passed: true, message: 'OBC/EWS certificate dates validated' };
}

export function validateRequiredDocumentsUploaded(candidate) {
  const required = getRequiredDocumentTypes(candidate.mainCategory, candidate.subCategory);
  const appDocs = getAppDocuments(candidate);
  const missing = required.filter((type) => !hasUploadedDoc(appDocs, type));

  if (missing.length) {
    return {
      passed: false,
      message: `Missing required document uploads: ${missing.map((t) => DOCUMENT_LABELS[t] || t).join(', ')}`,
      missing,
    };
  }

  return { passed: true, message: 'All required documents uploaded' };
}

export function runDocumentCrossMatch(candidate) {
  const required = getAdminCrossMatchDocumentTypes(candidate.mainCategory, candidate.subCategory);
  const appDocs = getAppDocuments(candidate);
  const cnetDocs = getCnetDocuments(candidate);
  const photoConfirmed = candidate.documentVerification?.photoVisuallyConfirmed === true;

  const checks = required.map((type) => {
    const appDoc = findUploadedDoc(appDocs, type);
    const cnetDoc = cnetDocs.find((doc) => doc.type === type);
    let message = 'App and CNET copies present';
    let matched = !!(appDoc && cnetDoc);
    let exactMatch = false;

    if (!appDoc && !cnetDoc) {
      message = 'Both app and CNET copies missing';
      matched = false;
    } else if (!appDoc) {
      message = 'Candidate app upload missing';
      matched = false;
    } else if (!cnetDoc) {
      message = 'Admin must upload CNET portal copy';
      matched = false;
    } else if (type === 'photo') {
      exactMatch =
        photoConfirmed ||
        !!(appDoc.fileHash && cnetDoc.fileHash && appDoc.fileHash === cnetDoc.fileHash);
      matched = exactMatch;
      message = exactMatch
        ? 'Examination photos matched'
        : 'Upload CNET exam photo and confirm visual match';
    }

    return {
      type,
      label: DOCUMENT_LABELS[type] || type,
      appUploaded: !!appDoc,
      cnetUploaded: !!cnetDoc,
      matched,
      exactMatch,
      message,
      appDocId: appDoc?._id?.toString(),
      cnetDocId: cnetDoc?._id?.toString(),
      appFileName: appDoc?.originalName,
      cnetFileName: cnetDoc?.originalName,
      appMimeType: appDoc?.mimeType,
      cnetMimeType: cnetDoc?.mimeType,
    };
  });

  const photoVerified = checks.find((check) => check.type === 'photo')?.matched || false;
  const allMatched = checks.every((check) => check.matched);

  return {
    status: allMatched ? 'Matched' : 'Pending',
    checks,
    allMatched,
    photoVerified,
  };
}
