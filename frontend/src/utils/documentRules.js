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

export const AADHAR_DOC_TYPES = ['aadharFront', 'aadharBack'];

export function hasUploadedDoc(docs, type) {
  if (type === 'aadharFront') {
    return docs.some((doc) => doc.type === 'aadharFront' || doc.type === 'aadhar');
  }
  return docs.some((doc) => doc.type === type);
}

export function getAdminCrossMatchDocumentTypes(mainCategory, subCategory) {
  const types = ['photo', 'tenth', 'twelfth'];
  if (['SC', 'ST'].includes(mainCategory)) types.push('caste');
  if (mainCategory === 'OBC') types.push('obc');
  if (mainCategory === 'EWS') types.push('ews');
  if (subCategory === 'PH') types.push('pwd');
  if (subCategory === 'NCC') types.push('ncc');
  return types;
}

export function getRequiredDocumentTypes(mainCategory, subCategory) {
  return [...AADHAR_DOC_TYPES, ...getAdminCrossMatchDocumentTypes(mainCategory, subCategory)];
}

export function getAppDocuments(documents = []) {
  return documents.filter((doc) => doc.source !== 'cnet');
}

export function findUploadedDoc(docs, type) {
  if (type === 'aadharFront') {
    return docs.find((doc) => doc.type === 'aadharFront' || doc.type === 'aadhar');
  }
  return docs.find((doc) => doc.type === type);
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
