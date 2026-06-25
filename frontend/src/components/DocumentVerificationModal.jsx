import { useEffect, useState } from 'react';
import { api, auth } from '../services/api.js';
import { DOCUMENT_LABELS, getAdminCrossMatchDocumentTypes, AADHAR_DOC_TYPES, findUploadedDoc, isAadharGateMessage } from '../utils/documentRules.js';

const API_BASE = '/api';

function MatchTick({ matched }) {
  if (!matched) {
    return (
      <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-brand-warning/20 text-xs text-brand-warning">
        !
      </span>
    );
  }
  return (
    <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-green-500/20 text-green-400">
      <svg viewBox="0 0 20 20" fill="currentColor" className="h-4 w-4" aria-hidden="true">
        <path
          fillRule="evenodd"
          d="M16.704 5.29a1 1 0 010 1.42l-7.25 7.25a1 1 0 01-1.42 0l-3.25-3.25a1 1 0 111.42-1.42l2.54 2.54 6.54-6.54a1 1 0 011.42 0z"
          clipRule="evenodd"
        />
      </svg>
    </span>
  );
}

async function fetchDocumentBlob(candidateId, docId) {
  const token = auth.getToken();
  const response = await fetch(
    `${API_BASE}/candidates/${candidateId}/documents/${docId}/download`,
    { headers: token ? { Authorization: `Bearer ${token}` } : {} }
  );
  if (!response.ok) throw new Error('Failed to load document');
  return response.blob();
}

function DocumentPreview({ candidateId, doc, label }) {
  const [url, setUrl] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (!doc) return undefined;
    let objectUrl = '';
    fetchDocumentBlob(candidateId, doc._id)
      .then((blob) => {
        objectUrl = URL.createObjectURL(blob);
        setUrl(objectUrl);
      })
      .catch(() => setError('Preview unavailable'));
    return () => {
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [candidateId, doc?._id]);

  if (!doc) return <p className="text-sm text-red-300">Not uploaded</p>;
  if (error) return <p className="text-sm text-brand-muted">{doc.originalName}</p>;
  if (!url) return <p className="text-sm text-brand-muted">Loading preview…</p>;

  if (doc.mimeType?.startsWith('image/')) {
    return (
      <img
        src={url}
        alt={label}
        className="max-h-48 w-full rounded-lg border border-brand-border object-contain bg-black/20"
      />
    );
  }

  return (
    <a href={url} download={doc.originalName} className="text-sm text-brand-primary underline">
      {doc.originalName}
    </a>
  );
}

function DataRow({ label, value }) {
  return (
    <div>
      <p className="text-xs uppercase text-brand-muted">{label}</p>
      <p className="text-sm text-brand-olive-50">{value || '—'}</p>
    </div>
  );
}

export default function DocumentVerificationModal({
  open,
  candidate,
  onClose,
  onUpdated,
  onApprove,
  onReject,
  approving,
}) {
  const [uploading, setUploading] = useState('');
  const [message, setMessage] = useState('');
  const [verification, setVerification] = useState(null);
  const [aadharVerification, setAadharVerification] = useState(null);
  const [eligibilityFailures, setEligibilityFailures] = useState([]);
  const [confirmingPhoto, setConfirmingPhoto] = useState(false);

  useEffect(() => {
    if (open && candidate) {
      setVerification(candidate.documentVerification || null);
      setAadharVerification(null);
      setEligibilityFailures([]);
      setMessage('');
      api
        .verifyDocuments(candidate._id)
        .then((result) => {
          setVerification(result.candidate.documentVerification);
          setAadharVerification(result.aadharVerification || null);
          setEligibilityFailures(result.eligibilityFailures || []);
          onUpdated?.(result.candidate);
        })
        .catch(() => {});
    }
  }, [open, candidate]);

  if (!open || !candidate) return null;

  const adminCrossMatchDocs = getAdminCrossMatchDocumentTypes(candidate.mainCategory, candidate.subCategory);
  const appDocs = (candidate.uploadedDocuments || []).filter((doc) => doc.source !== 'cnet');
  const cnetDocs = (candidate.uploadedDocuments || []).filter((doc) => doc.source === 'cnet');
  const appPhoto = appDocs.find((doc) => doc.type === 'photo');
  const cnetPhoto = cnetDocs.find((doc) => doc.type === 'photo');
  const photoCheck = verification?.checks?.find((item) => item.type === 'photo');
  const allMatched = verification?.checks?.every((check) => check.matched) || false;
  const aadharReady = aadharVerification?.passed ?? false;
  const gateFailures =
    eligibilityFailures.length > 0
      ? eligibilityFailures
      : candidate.coreEligibilityStatus &&
          !candidate.coreEligibilityStatus.startsWith('Eligible')
        ? candidate.coreEligibilityStatus.split('; ').filter(Boolean)
        : [];
  const gatesCleared = gateFailures.length === 0;
  const nonAadharGateFailures = gateFailures.filter((failure) => !isAadharGateMessage(failure));
  const aadharGateFailures = gateFailures.filter((failure) => isAadharGateMessage(failure));
  const canApproveAnyway = allMatched && !aadharReady && nonAadharGateFailures.length === 0;
  const readyToApprove = allMatched && aadharReady && gatesCleared;
  const canApproveOrReject =
    candidate.status !== 'Approved' &&
    candidate.status !== 'Rejected' &&
    (candidate.status === 'Pending' || candidate.status === 'Draft');
  const ineligible = !gatesCleared;
  const meta = candidate.documentMetadata || {};
  const marks = candidate.examSubjectMarks || {};

  const handleCnetUpload = async (type, file) => {
    if (!file) return;
    setUploading(type);
    setMessage('');
    try {
      const result = await api.uploadCnetDocument(candidate._id, type, file);
      setVerification(result.candidate.documentVerification);
      setMessage(`CNET copy uploaded for ${DOCUMENT_LABELS[type] || type}`);
      onUpdated?.(result.candidate);
    } catch (err) {
      setMessage(err.message || 'Upload failed');
    } finally {
      setUploading('');
    }
  };

  const handleVerify = async () => {
    setMessage('');
    try {
      const result = await api.verifyDocuments(candidate._id);
      setVerification(result.candidate.documentVerification);
      setAadharVerification(result.aadharVerification || null);
      setEligibilityFailures(result.eligibilityFailures || []);
      setMessage(
        result.crossMatch.allMatched && !(result.eligibilityFailures?.length)
          ? 'All documents and photos verified — ready to approve.'
          : result.eligibilityFailures?.length
            ? `Verification refreshed — ${result.eligibilityFailures.length} institutional gate(s) still blocking approval.`
            : 'Cross-match pending — complete CNET uploads and photo confirmation.'
      );
      onUpdated?.(result.candidate);
    } catch (err) {
      setMessage(err.message || 'Verification failed');
    }
  };

  const handleConfirmPhoto = async () => {
    setConfirmingPhoto(true);
    setMessage('');
    try {
      const result = await api.confirmPhotoMatch(candidate._id);
      setVerification(result.candidate.documentVerification);
      setMessage('Examination photos confirmed as matching.');
      onUpdated?.(result.candidate);
    } catch (err) {
      setMessage(err.message || 'Photo confirmation failed');
    } finally {
      setConfirmingPhoto(false);
    }
  };

  const handleApprove = async (options = {}) => {
    try {
      await onApprove?.(candidate._id, options);
      onClose?.();
    } catch (err) {
      const failures =
        err.payload?.failureMessages ||
        err.payload?.failures?.map((f) => f.message).filter(Boolean) ||
        [];
      if (failures.length) {
        setEligibilityFailures(failures);
        setMessage(
          `Approval blocked — ${failures.length} institutional pass gate(s) failed: ${failures.join('; ')}`
        );
      } else {
        setMessage(err.payload?.error || err.message || 'Approval failed');
      }
    }
  };

  const handleApproveAnyway = async () => {
    const issues =
      aadharVerification?.failures?.length > 0
        ? aadharVerification.failures
        : aadharGateFailures.length > 0
          ? aadharGateFailures
          : [aadharVerification?.message || 'Aadhar auto-verification failed'];

    const confirmed = window.confirm(
      `Aadhar auto-verification failed:\n\n${issues.map((item, index) => `${index + 1}. ${item}`).join('\n')}\n\nApprove anyway after you have manually verified the uploaded Aadhar card?`
    );
    if (!confirmed) return;
    await handleApprove({ overrideAadhar: true });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-black/75 p-4">
      <div className="my-4 w-full max-w-5xl rounded-2xl border border-brand-border bg-brand-panel shadow-2xl">
        <div className="flex items-start justify-between border-b border-brand-border px-5 py-4">
          <div>
            <p className="text-xs uppercase tracking-widest text-brand-muted">Cross-Match & Approval</p>
            <h2 className="text-xl font-semibold text-brand-olive-50">
              {candidate.fullName || candidate.email}
            </h2>
            <p className="text-sm text-brand-muted">
              {candidate.registrationId || 'No registration ID'}
              {candidate.rollNo ? ` · Roll ${candidate.rollNo}` : ''} · {candidate.mainCategory}/
              {candidate.subCategory}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-brand-border px-3 py-1.5 text-sm text-brand-muted hover:text-brand-olive-50"
          >
            Close
          </button>
        </div>

        <div className="space-y-5 px-5 py-4">
          {gateFailures.length > 0 && (
            <section className="rounded-xl border border-brand-warning/40 bg-brand-warning/10 p-4">
              <h3 className="mb-2 font-medium text-brand-warning">
                Institutional pass gates — approval blocked
              </h3>
              <p className="mb-3 text-xs text-brand-muted">
                Resolve each item below before this candidate can be approved. The candidate must
                update their application or documents where noted.
              </p>
              <ol className="list-decimal space-y-2 pl-5 text-sm text-brand-olive-50">
                {gateFailures.map((failure) => (
                  <li key={failure}>{failure}</li>
                ))}
              </ol>
            </section>
          )}

          <section className="rounded-xl border border-brand-border/60 bg-brand-olive-950/40 p-4">
            <h3 className="mb-3 font-medium text-brand-olive-50">Candidate Application Data</h3>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              <DataRow label="Email" value={candidate.email} />
              <DataRow label="Mobile" value={candidate.mobile} />
              <DataRow label="Full Name" value={candidate.fullName} />
              <DataRow label="Name as per 10th" value={candidate.nameAsPerTenth} />
              <DataRow
                label="Date of Birth"
                value={candidate.dateOfBirth && new Date(candidate.dateOfBirth).toLocaleDateString()}
              />
              <DataRow label="Hostel Facility" value={candidate.hostelFacility} />
              <DataRow label="CNET Percentile" value={candidate.cnetPercentile} />
              <DataRow label="10th %" value={candidate.tenthStandardTotalPercentage} />
              <DataRow label="Category" value={`${candidate.mainCategory}/${candidate.subCategory}`} />
              <DataRow label="Eligibility" value={candidate.coreEligibilityStatus} />
            </div>
            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              <DataRow label="Residential Address" value={candidate.address} />
              <DataRow label="Name on Aadhar" value={meta.aadharName} />
              <DataRow label="Address on Aadhar" value={meta.aadharAddress} />
              <DataRow
                label="DOB as per 10th"
                value={meta.dobAsPerTenth && new Date(meta.dobAsPerTenth).toLocaleDateString()}
              />
              <DataRow
                label="DOB on Aadhar"
                value={meta.aadharDateOfBirth && new Date(meta.aadharDateOfBirth).toLocaleDateString()}
              />
              <DataRow label="Caste Cert. Name" value={meta.casteCertificateName} />
            </div>
            <div className="mt-3 grid gap-2 sm:grid-cols-5">
              {Object.entries(marks).map(([key, val]) => (
                <DataRow key={key} label={key} value={val} />
              ))}
            </div>
          </section>

          <section className="rounded-xl border border-brand-border/60 bg-brand-olive-950/40 p-4">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <h3 className="font-medium text-brand-olive-50">Aadhar (Auto-Verified by Application)</h3>
                <MatchTick matched={aadharVerification?.passed} />
              </div>
              <button
                type="button"
                onClick={handleVerify}
                className="rounded-lg border border-brand-border px-3 py-1.5 text-xs hover:bg-brand-olive-800"
              >
                Refresh Status
              </button>
            </div>
            <p className="mb-4 text-xs text-brand-muted">
              Aadhar is read from uploaded card images (OCR) and cross-checked against address, name as per 10th, and date of birth.
              Admin does not upload or cross-match CNET copies for Aadhar.
            </p>
            {aadharVerification && !aadharVerification.passed && (
              <div className="mb-3 space-y-2">
                <p className="rounded-lg bg-brand-warning/10 px-3 py-2 text-xs text-brand-warning">
                  {aadharVerification.message}
                </p>
                {aadharVerification.failures?.length > 1 && (
                  <ul className="list-disc space-y-1 pl-5 text-xs text-brand-warning">
                    {aadharVerification.failures.map((failure) => (
                      <li key={failure}>{failure}</li>
                    ))}
                  </ul>
                )}
                {canApproveAnyway && (
                  <button
                    type="button"
                    disabled={approving}
                    onClick={handleApproveAnyway}
                    className="rounded-lg border border-brand-warning/50 bg-brand-warning/10 px-3 py-2 text-xs font-semibold text-brand-warning hover:bg-brand-warning/20 disabled:opacity-40"
                  >
                    {approving ? 'Approving…' : 'Approve Anyway (Manual Aadhar Review)'}
                  </button>
                )}
              </div>
            )}
            {aadharVerification?.passed && (
              <p className="mb-3 rounded-lg bg-green-500/10 px-3 py-2 text-xs text-green-400">
                {aadharVerification.message}
              </p>
            )}
            <div className="grid gap-3 sm:grid-cols-2">
              {AADHAR_DOC_TYPES.map((type) => {
                const appDoc = findUploadedDoc(appDocs, type);
                return (
                  <div key={type} className="rounded-lg border border-brand-border/40 p-3">
                    <p className="mb-2 text-xs uppercase text-brand-muted">
                      {DOCUMENT_LABELS[type] || type} (Candidate Upload)
                    </p>
                    <DocumentPreview candidateId={candidate._id} doc={appDoc} label={type} />
                  </div>
                );
              })}
            </div>
          </section>

          <section className="rounded-xl border border-brand-primary/30 bg-brand-olive-950/50 p-4">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <h3 className="font-medium text-brand-olive-50">Examination Photo Cross-Match</h3>
                <MatchTick matched={photoCheck?.matched} />
              </div>
              {appPhoto && cnetPhoto && !photoCheck?.matched && (
                <button
                  type="button"
                  disabled={confirmingPhoto}
                  onClick={handleConfirmPhoto}
                  className="rounded-lg bg-brand-primary px-4 py-2 text-xs font-semibold text-brand-olive-950"
                >
                  {confirmingPhoto ? 'Confirming…' : 'Confirm Photos Match'}
                </button>
              )}
            </div>
            <p className="mb-4 text-xs text-brand-muted">
              Compare candidate app photo with CNET examination photo. Upload the CNET exam photo, then
              confirm they match to show the green tick.
            </p>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="rounded-lg border border-brand-border/40 p-3">
                <p className="mb-2 text-xs uppercase text-brand-muted">App Photo (Candidate)</p>
                <DocumentPreview candidateId={candidate._id} doc={appPhoto} label="App photo" />
              </div>
              <div className="rounded-lg border border-brand-border/40 p-3">
                <p className="mb-2 text-xs uppercase text-brand-muted">CNET Examination Photo (Admin Upload)</p>
                {cnetPhoto ? (
                  <DocumentPreview candidateId={candidate._id} doc={cnetPhoto} label="CNET photo" />
                ) : (
                  <label className="inline-block cursor-pointer rounded-lg border border-brand-border px-3 py-2 text-xs hover:bg-brand-olive-800">
                    {uploading === 'photo' ? 'Uploading…' : 'Upload CNET exam photo'}
                    <input
                      type="file"
                      accept=".jpg,.jpeg,.png"
                      className="hidden"
                      disabled={!!uploading}
                      onChange={(e) => {
                        handleCnetUpload('photo', e.target.files?.[0]);
                        e.target.value = '';
                      }}
                    />
                  </label>
                )}
              </div>
            </div>
          </section>

          <section>
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <h3 className="font-medium text-brand-olive-50">Document Cross-Match</h3>
              <button
                type="button"
                onClick={handleVerify}
                className="rounded-lg border border-brand-border px-4 py-2 text-xs hover:bg-brand-olive-800"
              >
                Refresh Cross-Match
              </button>
            </div>

            <div className="grid gap-3">
              {adminCrossMatchDocs
                .filter((type) => type !== 'photo')
                .map((type) => {
                  const appDoc = findUploadedDoc(appDocs, type);
                  const cnetDoc = cnetDocs.find((doc) => doc.type === type);
                  const check = verification?.checks?.find((item) => item.type === type);
                  const matched = check?.matched ?? !!(appDoc && cnetDoc);

                  return (
                    <div
                      key={type}
                      className="rounded-xl border border-brand-border/60 bg-brand-olive-950/50 p-4"
                    >
                      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <MatchTick matched={matched} />
                          <p className="font-medium text-brand-olive-50">{DOCUMENT_LABELS[type] || type}</p>
                        </div>
                        <span className="text-xs text-brand-muted">{check?.message}</span>
                      </div>

                      <div className="grid gap-3 sm:grid-cols-2">
                        <div className="rounded-lg border border-brand-border/40 p-3">
                          <p className="mb-2 text-xs uppercase text-brand-muted">App Upload</p>
                          <DocumentPreview candidateId={candidate._id} doc={appDoc} label={type} />
                        </div>
                        <div className="rounded-lg border border-brand-border/40 p-3">
                          <p className="mb-2 text-xs uppercase text-brand-muted">CNET Copy</p>
                          {cnetDoc ? (
                            <DocumentPreview candidateId={candidate._id} doc={cnetDoc} label={`CNET ${type}`} />
                          ) : (
                            <label className="inline-block cursor-pointer rounded-lg border border-brand-border px-3 py-1.5 text-xs hover:bg-brand-olive-800">
                              {uploading === type ? 'Uploading…' : 'Upload CNET copy'}
                              <input
                                type="file"
                                accept=".pdf,.jpg,.jpeg,.png"
                                className="hidden"
                                disabled={!!uploading}
                                onChange={(e) => {
                                  handleCnetUpload(type, e.target.files?.[0]);
                                  e.target.value = '';
                                }}
                              />
                            </label>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
            </div>
          </section>

          {message && <p className="text-sm text-brand-olive-100">{message}</p>}

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-brand-border pt-4">
            <p className="text-sm text-brand-muted">
              Status:{' '}
              <span className={readyToApprove ? 'text-green-400' : 'text-brand-warning'}>
                {readyToApprove
                  ? 'All matched — ready to approve'
                  : canApproveAnyway
                    ? 'Aadhar auto-check failed — manual review available'
                    : ineligible
                      ? `${gateFailures.length} institutional gate(s) blocking approval`
                      : !allMatched || !aadharReady
                        ? 'Verification incomplete'
                        : 'Review in progress'}
              </span>
            </p>
            <div className="flex flex-wrap gap-2">
              {canApproveOrReject && (
                <>
                  <button
                    type="button"
                    onClick={() => onReject?.(candidate._id)}
                    className="rounded-lg border border-red-500/40 px-4 py-2 text-sm text-red-300"
                  >
                    Reject
                  </button>
                  <button
                    type="button"
                    disabled={approving || !readyToApprove}
                    onClick={() => handleApprove()}
                    className="rounded-lg bg-brand-primary px-5 py-2 text-sm font-semibold text-brand-olive-950 disabled:cursor-not-allowed disabled:opacity-40"
                    title={
                      !readyToApprove
                        ? gateFailures.length
                          ? gateFailures.join('; ')
                          : 'Complete document verification first'
                        : undefined
                    }
                  >
                    {approving ? 'Saving & Approving…' : 'Approve & Store Application'}
                  </button>
                  {canApproveAnyway && (
                    <button
                      type="button"
                      disabled={approving}
                      onClick={handleApproveAnyway}
                      className="rounded-lg border border-brand-warning/50 bg-brand-warning/10 px-5 py-2 text-sm font-semibold text-brand-warning hover:bg-brand-warning/20 disabled:opacity-40"
                    >
                      {approving ? 'Approving…' : 'Approve Anyway'}
                    </button>
                  )}
                </>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
