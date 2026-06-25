import fs from 'fs';
import { createWorker } from 'tesseract.js';
import { findUploadedDoc, getAppDocuments } from './documentRules.js';

let workerPromise = null;

async function getWorker() {
  if (!workerPromise) {
    workerPromise = (async () => {
      const worker = await createWorker('eng');
      return worker;
    })();
  }
  return workerPromise;
}

export async function ocrImage(filePath) {
  if (!filePath || !fs.existsSync(filePath)) return '';
  const worker = await getWorker();
  const { data } = await worker.recognize(filePath);
  return data.text || '';
}

const NAME_SKIP =
  /government|india|authority|unique|identification|aadhaar|aadhar|male|female|year|birth|help|uidai/i;

export function parseNameFromFrontText(text) {
  if (!text) return null;
  const matches = text.match(/\b([A-Z][a-z]+(?:\s+[A-Z][a-z]+){1,3})\b/g) || [];
  for (const candidate of matches) {
    if (!NAME_SKIP.test(candidate) && candidate.length >= 5) {
      return candidate.trim();
    }
  }
  return null;
}

export function parseDobFromText(text) {
  if (!text) return null;

  const genderAdjacent = text.match(
    /(\d{1,2})\s*[\/\-.]\s*(\d{1,2})\s*[\/\-.]\s*(\d{4})\s*(?:\n|\s)*(?:Male|Female|M|F)\b/i
  );
  if (genderAdjacent) {
    return buildDate(genderAdjacent[3], genderAdjacent[2], genderAdjacent[1]);
  }

  const labeled = text.match(
    /(?:DOB|Date\s*of\s*Birth|Year\s*of\s*Birth)\s*[:\-]?\s*(\d{1,2})\s*[\/\-.]\s*(\d{1,2})\s*[\/\-.]\s*(\d{4})/i
  );
  if (labeled) {
    return buildDate(labeled[3], labeled[2], labeled[1]);
  }

  const dates = [...text.matchAll(/\b(\d{1,2})\s*[\/\-.]\s*(\d{1,2})\s*[\/\-.]\s*(\d{4})\b/g)];
  for (const match of dates) {
    const year = Number(match[3]);
    if (year >= 1995 && year <= 2012) {
      return buildDate(match[3], match[2], match[1]);
    }
  }
  return null;
}

function buildDate(year, month, day) {
  const y = Number(year);
  const m = Number(month);
  const d = Number(day);
  if (!y || !m || !d || m < 1 || m > 12 || d < 1 || d > 31) return null;
  return new Date(Date.UTC(y, m - 1, d));
}

const INDIAN_STATES = [
  'Andhra Pradesh',
  'Arunachal Pradesh',
  'Assam',
  'Bihar',
  'Chhattisgarh',
  'Delhi',
  'Goa',
  'Gujarat',
  'Haryana',
  'Himachal Pradesh',
  'Jharkhand',
  'Karnataka',
  'Kerala',
  'Madhya Pradesh',
  'Maharashtra',
  'Manipur',
  'Meghalaya',
  'Mizoram',
  'Nagaland',
  'Odisha',
  'Punjab',
  'Rajasthan',
  'Sikkim',
  'Tamil Nadu',
  'Telangana',
  'Tripura',
  'Uttar Pradesh',
  'Uttarakhand',
  'West Bengal',
];

export function parseAddressFromBackText(text) {
  if (!text) return null;

  const normalized = text.replace(/\s+/g, ' ');
  const pincode = [...normalized.matchAll(/\b(\d{6})\b/g)].pop()?.[1];
  if (!pincode) return null;

  const relation = normalized.match(
    /((?:S\/O|D\/O|C\/O|W\/O)\s*:\s*[A-Za-z.]+(?:\s+[A-Za-z.]+){0,3})/i
  )?.[1];

  const afterRelation = relation
    ? normalized.slice(normalized.indexOf(relation) + relation.length)
    : normalized;

  const houseRoad = afterRelation.match(
    /\b(\d{1,4}[A-Za-z]?(?:\/\d{1,4}[A-Za-z]?)?)\b[^A-Za-z0-9]{0,8}([A-Za-z][A-Za-z\s]{1,24}(?:road|rd|colony|nagar|lane|street|vihar|puram|ashiyana|ashiana)?)/i
  );

  const area = normalized.match(/\b(ashiyana|ashiana|beli|belli)\b[^,]{0,20}/i)?.[0];
  const city =
    normalized.match(/\b(Allahabad|Prayagraj|Ilahabad|Lucknow|Kanpur|Varanasi|Agra|Noida|Ghaziabad)\b/i)?.[1] ||
    normalized.match(/(?:ahabad|ayagraj)/i)
      ? normalized.match(/\b(Allahabad|Prayagraj)\b/i)?.[1] || 'Allahabad'
      : null;

  const state = INDIAN_STATES.find((s) => normalized.toLowerCase().includes(s.toLowerCase()));

  const parts = [];
  if (relation) parts.push(relation.trim());
  if (houseRoad) {
    parts.push(`${houseRoad[1]}, ${houseRoad[2].replace(/\s+/g, ' ').trim()}`);
  } else {
    const house = normalized.match(/\b(\d{1,4}[A-Za-z]?(?:\/\d{1,4}[A-Za-z]?)?)\b/)?.[1];
    const road = normalized.match(/\b([A-Za-z]{3,16}\s*(?:road|rd|colony|nagar))\b/i)?.[1];
    if (house) parts.push(house);
    if (road) parts.push(road.replace(/\s+/g, ' ').trim());
  }
  if (area && !parts.join(' ').toLowerCase().includes(area.toLowerCase().slice(0, 4))) {
    parts.push(area.replace(/\s+/g, ' ').trim());
  }
  if (city) parts.push(city);
  if (state) parts.push(`${state}, ${pincode}`);
  else parts.push(pincode);

  const address = parts.join(', ').replace(/\s+/g, ' ').trim();
  if (address.length < 15) return null;

  return { address, pincode };
}

export function parseAadharFromOcr({ frontText, backText }) {
  const addressResult = parseAddressFromBackText(backText);
  return {
    name: parseNameFromFrontText(frontText),
    dateOfBirth: parseDobFromText(frontText) || parseDobFromText(backText),
    address: addressResult?.address || null,
    pincode: addressResult?.pincode || null,
  };
}

export function ensureDobAsPerTenth(candidate) {
  if (!candidate.documentMetadata) candidate.documentMetadata = {};
  if (!candidate.documentMetadata.dobAsPerTenth && candidate.dateOfBirth) {
    candidate.documentMetadata.dobAsPerTenth = candidate.dateOfBirth;
  }
}

export async function syncAadharMetadata(candidate) {
  const appDocs = getAppDocuments(candidate);
  const frontDoc = findUploadedDoc(appDocs, 'aadharFront');
  const backDoc = findUploadedDoc(appDocs, 'aadharBack');

  if (!frontDoc && !backDoc) {
    return { synced: false, reason: 'no_aadhar_docs' };
  }

  candidate.documentMetadata = candidate.documentMetadata || {};
  const meta = candidate.documentMetadata;
  const cacheKey = `${frontDoc?.fileHash || ''}:${backDoc?.fileHash || ''}`;

  if (
    meta.aadharOcrCacheKey === cacheKey &&
    meta.aadharName?.trim() &&
    meta.aadharAddress?.trim()
  ) {
    ensureDobAsPerTenth(candidate);
    return { synced: true, cached: true };
  }

  let frontText = meta.aadharFrontOcrText || '';
  let backText = meta.aadharBackOcrText || '';

  if (frontDoc && meta.aadharFrontOcrHash !== frontDoc.fileHash) {
    frontText = await ocrImage(frontDoc.path);
    meta.aadharFrontOcrText = frontText;
    meta.aadharFrontOcrHash = frontDoc.fileHash;
  }

  if (backDoc && meta.aadharBackOcrHash !== backDoc.fileHash) {
    backText = await ocrImage(backDoc.path);
    meta.aadharBackOcrText = backText;
    meta.aadharBackOcrHash = backDoc.fileHash;
  }

  const parsed = parseAadharFromOcr({ frontText, backText });

  if (parsed.name) meta.aadharName = parsed.name;
  if (parsed.address) meta.aadharAddress = parsed.address;
  if (parsed.dateOfBirth) meta.aadharDateOfBirth = parsed.dateOfBirth;

  meta.aadharOcrCacheKey = cacheKey;
  meta.aadharAutoExtracted = !!(parsed.name || parsed.address || parsed.dateOfBirth);
  meta.aadharExtractedAt = new Date();

  ensureDobAsPerTenth(candidate);

  return { synced: true, cached: false, parsed };
}
