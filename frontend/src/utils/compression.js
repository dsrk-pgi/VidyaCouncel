/**
 * Client-side payload compression for local storage / offline drafts.
 * Preserves existing compression mechanics: JSON → UTF-8 → base64.
 */

export function compressPayload(data) {
  const json = JSON.stringify(data);
  const bytes = new TextEncoder().encode(json);
  let binary = '';
  bytes.forEach((b) => {
    binary += String.fromCharCode(b);
  });
  return btoa(binary);
}

export function decompressPayload(compressed) {
  const binary = atob(compressed);
  const bytes = Uint8Array.from(binary, (c) => c.charCodeAt(0));
  const json = new TextDecoder().decode(bytes);
  return JSON.parse(json);
}

const DRAFT_KEY = 'counselflow_candidate_draft';

export function saveDraftToLocalDisk(candidateDraft) {
  const compressed = compressPayload(candidateDraft);
  localStorage.setItem(DRAFT_KEY, compressed);
  return compressed;
}

export function loadDraftFromLocalDisk() {
  const compressed = localStorage.getItem(DRAFT_KEY);
  if (!compressed) return null;
  try {
    return decompressPayload(compressed);
  } catch {
    return null;
  }
}

export function clearDraftFromLocalDisk() {
  localStorage.removeItem(DRAFT_KEY);
}
