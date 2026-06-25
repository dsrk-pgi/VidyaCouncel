import { useEffect, useRef, useState } from 'react';
import { api } from '../services/api.js';
import {
  DOCUMENT_LABELS,
  AADHAR_DOC_TYPES,
  getRequiredDocumentTypes,
  getAppDocuments,
  findUploadedDoc,
} from '../utils/documentRules.js';

const EMPTY_FORM = {
  registrationId: '',
  rollNo: '',
  openRank: '',
  categoryRank: '',
  subCategoryRank: '',
  fullName: '',
  fatherName: '',
  motherName: '',
  nameAsPerTenth: '',
  address: '',
  dateOfBirth: '',
  hostelFacility: '',
  email: '',
  mobile: '',
  mainCategory: 'UR',
  subCategory: 'OPEN',
  cnetPercentile: '',
  tenthStandardTotalPercentage: '',
  examSubjectMarks: {
    nursingAptitude: '',
    physics: '',
    chemistry: '',
    biology: '',
    english: '',
  },
  twelfthMarks: {
    physics: '',
    chemistry: '',
    biology: '',
    english: '',
    englishPassed: false,
  },
  documentMetadata: {
    aadharAddress: '',
    aadharName: '',
    aadharDateOfBirth: '',
    dobAsPerTenth: '',
    casteCertificateName: '',
    casteCertificateIssueDate: '',
    pwdDisabilityPercentage: '',
    pwdDisabilityType: '',
    pwdLowerLimbConfirmed: false,
    obcCertificateDate: '',
    ewsCertificateDate: '',
    nccCertificateType: 'NONE',
    nccCertificateGrade: 'NONE',
    aadharAutoExtracted: false,
  },
};

const EXAM_SUBJECT_LABELS = {
  nursingAptitude: 'Nursing Aptitude',
  physics: 'Physics',
  chemistry: 'Chemistry',
  biology: 'Biology',
  english: 'English',
};

const TWELFTH_LABELS = {
  physics: 'Physics',
  chemistry: 'Chemistry',
  biology: 'Biology',
  english: 'English',
};

function FormField({ id, label, required, hint, children }) {
  return (
    <div className="auth-field">
      <label htmlFor={id} className="block text-sm font-semibold text-brand-olive-50">
        {label}
        {required && <span className="text-brand-warning"> *</span>}
      </label>
      {hint && <p className="text-xs leading-relaxed text-brand-muted">{hint}</p>}
      {children}
    </div>
  );
}

function FormAlert({ type, children }) {
  if (!children) return null;
  const styles =
    type === 'success'
      ? 'border-brand-primary/40 bg-brand-primary/15 text-brand-primary'
      : type === 'error'
        ? 'border-brand-warning/40 bg-brand-warning/10 text-brand-warning'
        : 'border-brand-border bg-brand-olive-950/50 text-brand-olive-100';
  return (
    <div
      role="alert"
      className={`rounded-lg border px-4 py-3 text-sm font-medium ${styles}`}
    >
      {children}
    </div>
  );
}

function displayNumber(value) {
  return value === 0 || value === '0' ? '' : value;
}

function formatDate(value) {
  if (!value) return '';
  return new Date(value).toISOString().slice(0, 10);
}

function candidateToForm(candidate) {
  if (!candidate) return EMPTY_FORM;
  return {
    registrationId: candidate.registrationId || candidate.applicationId || '',
    rollNo: candidate.rollNo || '',
    openRank: candidate.openRank ?? '',
    categoryRank: candidate.categoryRank ?? '',
    subCategoryRank: candidate.subCategoryRank ?? '',
    fullName: candidate.fullName || '',
    fatherName: candidate.fatherName || '',
    motherName: candidate.motherName || '',
    nameAsPerTenth: candidate.nameAsPerTenth || '',
    address: candidate.address || '',
    dateOfBirth: formatDate(candidate.dateOfBirth),
    hostelFacility: candidate.hostelFacility || '',
    email: candidate.email || '',
    mobile: candidate.mobile || '',
    mainCategory: candidate.mainCategory || 'UR',
    subCategory: candidate.subCategory || 'OPEN',
    cnetPercentile: candidate.cnetPercentile ?? '',
    tenthStandardTotalPercentage: candidate.tenthStandardTotalPercentage ?? '',
    examSubjectMarks: {
      nursingAptitude: candidate.examSubjectMarks?.nursingAptitude ?? '',
      physics: candidate.examSubjectMarks?.physics ?? '',
      chemistry: candidate.examSubjectMarks?.chemistry ?? '',
      biology: candidate.examSubjectMarks?.biology ?? '',
      english: candidate.examSubjectMarks?.english ?? '',
    },
    twelfthMarks: {
      physics: candidate.twelfthMarks?.physics ?? '',
      chemistry: candidate.twelfthMarks?.chemistry ?? '',
      biology: candidate.twelfthMarks?.biology ?? '',
      english: candidate.twelfthMarks?.english ?? '',
      englishPassed: candidate.twelfthMarks?.englishPassed ?? false,
    },
    documentMetadata: {
      aadharAddress: candidate.documentMetadata?.aadharAddress || '',
      aadharName: candidate.documentMetadata?.aadharName || '',
      aadharDateOfBirth: formatDate(candidate.documentMetadata?.aadharDateOfBirth),
      dobAsPerTenth: formatDate(candidate.documentMetadata?.dobAsPerTenth),
      casteCertificateName: candidate.documentMetadata?.casteCertificateName || '',
      casteCertificateIssueDate: formatDate(candidate.documentMetadata?.casteCertificateIssueDate),
      pwdDisabilityPercentage: candidate.documentMetadata?.pwdDisabilityPercentage ?? '',
      pwdDisabilityType: candidate.documentMetadata?.pwdDisabilityType ?? '',
      pwdLowerLimbConfirmed: candidate.documentMetadata?.pwdLowerLimbConfirmed ?? false,
      obcCertificateDate: formatDate(candidate.documentMetadata?.obcCertificateDate),
      ewsCertificateDate: formatDate(candidate.documentMetadata?.ewsCertificateDate),
      nccCertificateType: candidate.documentMetadata?.nccCertificateType || 'NONE',
      nccCertificateGrade: candidate.documentMetadata?.nccCertificateGrade || 'NONE',
      aadharAutoExtracted: candidate.documentMetadata?.aadharAutoExtracted || false,
    },
  };
}

function buildPayload(form) {
  return {
    registrationId: form.registrationId,
    rollNo: form.rollNo,
    openRank: Number(form.openRank) || undefined,
    categoryRank: form.categoryRank ? Number(form.categoryRank) : undefined,
    subCategoryRank: form.subCategoryRank ? Number(form.subCategoryRank) : undefined,
    fullName: form.fullName,
    fatherName: form.fatherName,
    motherName: form.motherName,
    email: form.email,
    mobile: form.mobile,
    nameAsPerTenth: form.nameAsPerTenth,
    address: form.address,
    dateOfBirth: form.dateOfBirth,
    hostelFacility: form.hostelFacility,
    mainCategory: form.mainCategory,
    subCategory: form.subCategory,
    cnetPercentile: Number(form.cnetPercentile),
    tenthStandardTotalPercentage: Number(form.tenthStandardTotalPercentage),
    examSubjectMarks: Object.fromEntries(
      Object.entries(form.examSubjectMarks).map(([k, v]) => [k, Number(v) || 0])
    ),
    twelfthMarks: {
      physics: Number(form.twelfthMarks.physics) || 0,
      chemistry: Number(form.twelfthMarks.chemistry) || 0,
      biology: Number(form.twelfthMarks.biology) || 0,
      english: Number(form.twelfthMarks.english) || 0,
      englishPassed: form.twelfthMarks.englishPassed,
    },
    documentMetadata: {
      ...form.documentMetadata,
      aadharDateOfBirth: form.documentMetadata.aadharDateOfBirth || undefined,
      dobAsPerTenth: form.documentMetadata.dobAsPerTenth || undefined,
      casteCertificateIssueDate: form.documentMetadata.casteCertificateIssueDate || undefined,
      pwdDisabilityPercentage: Number(form.documentMetadata.pwdDisabilityPercentage) || undefined,
      obcCertificateDate: form.documentMetadata.obcCertificateDate || undefined,
      ewsCertificateDate: form.documentMetadata.ewsCertificateDate || undefined,
    },
  };
}

function getRequiredDocTypes(form) {
  return getRequiredDocumentTypes(form.mainCategory, form.subCategory);
}

export default function CandidateApplicationForm() {
  const [form, setForm] = useState(EMPTY_FORM);
  const [uploadedDocuments, setUploadedDocuments] = useState([]);
  const [status, setStatus] = useState('Draft');
  const [rejectedByAdmin, setRejectedByAdmin] = useState(false);
  const [coreEligibilityStatus, setCoreEligibilityStatus] = useState('');
  const [validationIssues, setValidationIssues] = useState([]);
  const [canSubmit, setCanSubmit] = useState(false);
  const [submittedAt, setSubmittedAt] = useState(null);
  const [seatAvailable, setSeatAvailable] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [submittingApplication, setSubmittingApplication] = useState(false);
  const [uploading, setUploading] = useState('');
  const [notice, setNotice] = useState(null);
  const [loading, setLoading] = useState(true);
  const actionsRef = useRef(null);

  const showNotice = (type, text) => {
    setNotice({ type, text });
    requestAnimationFrame(() => {
      actionsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    });
  };

  const applyCandidateState = (candidate) => {
    setForm(candidateToForm(candidate));
    setUploadedDocuments(candidate.uploadedDocuments || []);
    setStatus(candidate.status || 'Draft');
    setRejectedByAdmin(candidate.rejectedByAdmin || false);
    setCoreEligibilityStatus(candidate.coreEligibilityStatus || '');
    setValidationIssues(candidate.validationIssues || []);
    setCanSubmit(candidate.canSubmit ?? false);
    setSubmittedAt(candidate.submittedAt || null);
  };

  useEffect(() => {
    api
      .getMyProfile()
      .then(applyCandidateState)
      .catch((err) => setNotice({ type: 'error', text: err.message }))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    if (!form.mainCategory || !form.subCategory) return;
    api
      .checkSeatAvailability(form.mainCategory, form.subCategory)
      .then(setSeatAvailable)
      .catch(() => setSeatAvailable(null));
  }, [form.mainCategory, form.subCategory]);

  const poolExhausted = seatAvailable && !seatAvailable.available && seatAvailable.total_seats > 0;
  const requiredDocs = getRequiredDocTypes(form);
  const locked = status === 'Approved' || (status === 'Rejected' && rejectedByAdmin);
  const pendingReview = status === 'Pending' && submittedAt;
  const canEdit = !locked;
  const submitDisabled = locked || submittingApplication || pendingReview;

  const update = (path, value) => {
    setForm((prev) => {
      const next = structuredClone(prev);
      const keys = path.split('.');
      let ref = next;
      for (let i = 0; i < keys.length - 1; i += 1) ref = ref[keys[i]];
      ref[keys.at(-1)] = value;
      return next;
    });
  };

  const handleSubmit = async (e) => {
    e?.preventDefault?.();
    if (!canEdit) return;
    setSubmitting(true);
    setNotice(null);
    try {
      const updated = await api.updateMyProfile(buildPayload(form));
      applyCandidateState(updated);
      if (updated.validationIssues?.length) {
        showNotice(
          'error',
          pendingReview
            ? 'Details saved, but some items still need attention before admin review.'
            : 'Your data has been saved, but please complete the remaining items before submitting.'
        );
      } else {
        showNotice(
          'success',
          pendingReview
            ? 'Your application details have been updated successfully.'
            : 'Your data has been saved successfully.'
        );
      }
    } catch (err) {
      showNotice('error', err.message || 'Save failed. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleSubmitApplication = async () => {
    if (!canEdit) return;
    if (pendingReview) {
      showNotice('success', 'Your application is already submitted and is under admin review.');
      return;
    }
    setSubmittingApplication(true);
    setNotice(null);
    try {
      const saved = await api.updateMyProfile(buildPayload(form));
      applyCandidateState(saved);

      const updated = await api.submitApplication();
      applyCandidateState(updated);
      showNotice(
        'success',
        'Your application has been submitted successfully and is now under admin review.'
      );
    } catch (err) {
      if (err.payload?.candidate) {
        applyCandidateState(err.payload.candidate);
      }
      if (err.payload?.validationIssues?.length) {
        setValidationIssues(err.payload.validationIssues);
        setCoreEligibilityStatus(
          err.payload.candidate?.coreEligibilityStatus || err.payload.validationIssues.join('; ')
        );
      }
      showNotice('error', err.message || 'Submission failed. Please complete all required fields.');
    } finally {
      setSubmittingApplication(false);
    }
  };

  const handleUpload = async (type, file) => {
    if (!file || !canEdit) return;
    setUploading(type);
    setNotice(null);
    const isAadhar = AADHAR_DOC_TYPES.includes(type);
    try {
      const updated = await api.uploadDocument(type, file);
      applyCandidateState(updated);
      const extracted = updated.documentMetadata?.aadharAutoExtracted;
      showNotice(
        'success',
        isAadhar && extracted
          ? `${DOCUMENT_LABELS[type] || type} uploaded — name, address, and DOB read from your card automatically.`
          : isAadhar
            ? `${DOCUMENT_LABELS[type] || type} uploaded — reading card details (upload both front and back for best results).`
            : `${DOCUMENT_LABELS[type] || type} uploaded successfully.`
      );
    } catch (err) {
      showNotice('error', err.message || 'Upload failed.');
    } finally {
      setUploading('');
    }
  };

  if (loading) {
    return <p className="text-sm text-brand-muted">Loading your application…</p>;
  }

  return (
    <div className="space-y-6">
      <form
        onSubmit={handleSubmit}
        className="rounded-xl border border-brand-border bg-brand-panel p-4 text-sm"
      >
        <h3 className="mb-1 font-medium text-brand-olive-50">Application Details</h3>
        <p className="mb-4 text-xs text-brand-muted">
          {canEdit
            ? 'Complete or update your personal details, academic information, and document uploads. Sign in anytime to edit before admin approval.'
            : 'Your application is finalized and cannot be changed.'}
        </p>

        {locked && (
          <p className="mb-3 rounded-lg bg-brand-warning/10 px-3 py-2 text-xs text-brand-warning">
            {status === 'Approved' && 'Your application is approved and cannot be edited.'}
            {status === 'Rejected' &&
              rejectedByAdmin &&
              'Your application was rejected by the administrator and cannot be edited.'}
          </p>
        )}

          {pendingReview && (
            <div className="mb-3 rounded-lg border border-brand-primary/40 bg-brand-primary/10 px-4 py-3 text-sm text-brand-primary">
              Your application was submitted
              {submittedAt ? ` on ${new Date(submittedAt).toLocaleString()}` : ''} and is under admin
              review. You can still update your details below and click <strong>Update Details</strong>{' '}
              to save changes.
            </div>
          )}

          {!locked && validationIssues.length > 0 && (
          <div className="mb-3 rounded-lg border border-brand-warning/30 bg-brand-warning/5 px-3 py-2 text-xs text-brand-warning">
            <p className="mb-1 font-semibold">Complete before submitting:</p>
            <ul className="list-inside list-disc space-y-0.5">
              {validationIssues.map((issue) => (
                <li key={issue}>{issue}</li>
              ))}
            </ul>
          </div>
        )}

        {!locked && status === 'Draft' && !validationIssues.length && coreEligibilityStatus && (
          <p className="mb-3 rounded-lg bg-brand-primary/10 px-3 py-2 text-xs text-brand-primary">
            {coreEligibilityStatus}
          </p>
        )}

        {poolExhausted && (
          <p className="mb-3 rounded-lg bg-brand-warning/10 px-3 py-2 text-xs text-brand-warning">
            POOL EXHAUSTED for {form.mainCategory}/{form.subCategory}
          </p>
        )}

        <div className="grid gap-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <FormField id="registrationId" label="Registration ID" required hint="Your CNET / counseling registration number">
              <input
                id="registrationId"
                required
                disabled={!canEdit}
                placeholder="e.g. CNET2026001"
                value={form.registrationId}
                onChange={(e) => update('registrationId', e.target.value)}
                className="auth-input disabled:opacity-60"
              />
            </FormField>

            <FormField id="rollNo" label="Roll No." required hint="Your examination roll number">
              <input
                id="rollNo"
                required
                disabled={!canEdit}
                placeholder="Enter roll number"
                value={form.rollNo}
                onChange={(e) => update('rollNo', e.target.value)}
                className="auth-input disabled:opacity-60"
              />
            </FormField>
          </div>

          <FormField id="fullName" label="Full Name" required hint="Name as on official documents">
            <input
              id="fullName"
              required
              disabled={!canEdit}
              placeholder="Enter your full name"
              value={form.fullName}
              onChange={(e) => update('fullName', e.target.value)}
              className="auth-input disabled:opacity-60"
            />
          </FormField>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <FormField id="fatherName" label="Father's Name" required>
              <input
                id="fatherName"
                required
                disabled={!canEdit}
                placeholder="Father's full name"
                value={form.fatherName}
                onChange={(e) => update('fatherName', e.target.value)}
                className="auth-input disabled:opacity-60"
              />
            </FormField>

            <FormField id="motherName" label="Mother's Name" required>
              <input
                id="motherName"
                required
                disabled={!canEdit}
                placeholder="Mother's full name"
                value={form.motherName}
                onChange={(e) => update('motherName', e.target.value)}
                className="auth-input disabled:opacity-60"
              />
            </FormField>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <FormField id="email" label="Email ID" required hint="Used for login and correspondence">
              <input
                id="email"
                required
                disabled={!canEdit}
                type="email"
                placeholder="example@email.com"
                value={form.email}
                onChange={(e) => update('email', e.target.value)}
                className="auth-input disabled:opacity-60"
              />
            </FormField>

            <FormField id="mobile" label="Mobile Number" required hint="10-digit mobile number">
              <input
                id="mobile"
                required
                disabled={!canEdit}
                type="tel"
                placeholder="10-digit mobile number"
                value={form.mobile}
                onChange={(e) => update('mobile', e.target.value)}
                className="auth-input disabled:opacity-60"
              />
            </FormField>
          </div>

          <FormField id="nameAsPerTenth" label="Name as per 10th Certificate" required hint="Must match your Aadhar card and caste certificate (if applicable)">
            <input
              id="nameAsPerTenth"
              required
              disabled={!canEdit}
              placeholder="Name exactly as on 10th certificate"
              value={form.nameAsPerTenth}
              onChange={(e) => update('nameAsPerTenth', e.target.value)}
              className="auth-input disabled:opacity-60"
            />
          </FormField>

          <FormField id="dobAsPerTenth" label="Date of Birth as per 10th Certificate" required hint="Must match your entered date of birth and Aadhar card">
            <input
              id="dobAsPerTenth"
              required
              disabled={!canEdit}
              type="date"
              value={form.documentMetadata.dobAsPerTenth}
              onChange={(e) => update('documentMetadata.dobAsPerTenth', e.target.value)}
              className="auth-input disabled:opacity-60"
            />
          </FormField>

          <FormField id="address" label="Residential Address" required hint="Full postal address for correspondence">
            <textarea
              id="address"
              required
              disabled={!canEdit}
              rows={3}
              placeholder="House no., street, city, district, state, PIN"
              value={form.address}
              onChange={(e) => update('address', e.target.value)}
              className="auth-input min-h-[88px] resize-y disabled:opacity-60"
            />
          </FormField>

          <FormField id="dateOfBirth" label="Date of Birth" required hint="Must be on or before 31-Dec-2009 (age 17+ on 31-Dec-2026)">
            <input
              id="dateOfBirth"
              required
              disabled={!canEdit}
              type="date"
              value={form.dateOfBirth}
              onChange={(e) => update('dateOfBirth', e.target.value)}
              className="auth-input disabled:opacity-60"
            />
          </FormField>

          <FormField id="hostelFacility" label="Hostel Facility" required hint="Do you require hostel accommodation?">
            <select
              id="hostelFacility"
              required
              disabled={!canEdit}
              value={form.hostelFacility}
              onChange={(e) => update('hostelFacility', e.target.value)}
              className="auth-input disabled:opacity-60"
            >
              <option value="">Select</option>
              <option value="Yes">Yes</option>
              <option value="No">No</option>
            </select>
          </FormField>

          <div className="rounded-lg border border-brand-border/60 bg-brand-olive-950/40 p-3">
            <p className="mb-1 text-sm font-medium text-brand-olive-50">Aadhar Verification</p>
            <p className="mb-3 text-xs text-brand-muted">
              Upload Aadhar front and back below — the application reads your card automatically and
              checks it against your address, name as per 10th, and date of birth. You can correct
              any field manually if the scan is incomplete.
            </p>
            {form.documentMetadata.aadharAutoExtracted && (
              <p className="mb-3 rounded-lg bg-brand-primary/10 px-3 py-2 text-xs text-brand-primary">
                Details below were auto-filled from your uploaded Aadhar card.
              </p>
            )}
            <div className="grid gap-3">
              <FormField
                id="aadharName"
                label="Name as on Aadhar"
                required
                hint="Auto-filled from Aadhar front when uploaded"
              >
                <input
                  id="aadharName"
                  required
                  disabled={!canEdit}
                  placeholder="Filled automatically after Aadhar front upload"
                  value={form.documentMetadata.aadharName}
                  onChange={(e) => update('documentMetadata.aadharName', e.target.value)}
                  className="auth-input disabled:opacity-60"
                />
              </FormField>
              <FormField
                id="aadharAddress"
                label="Address as printed on Aadhar"
                required
                hint="Auto-filled from Aadhar back — must match your residential address above"
              >
                <textarea
                  id="aadharAddress"
                  required
                  disabled={!canEdit}
                  rows={2}
                  placeholder="Filled automatically after Aadhar back upload"
                  value={form.documentMetadata.aadharAddress}
                  onChange={(e) => update('documentMetadata.aadharAddress', e.target.value)}
                  className="auth-input min-h-[72px] resize-y disabled:opacity-60"
                />
              </FormField>
              <FormField
                id="aadharDob"
                label="Date of Birth as on Aadhar"
                required
                hint="Auto-filled from Aadhar front when readable"
              >
                <input
                  id="aadharDob"
                  required
                  disabled={!canEdit}
                  type="date"
                  value={form.documentMetadata.aadharDateOfBirth}
                  onChange={(e) => update('documentMetadata.aadharDateOfBirth', e.target.value)}
                  className="auth-input disabled:opacity-60"
                />
              </FormField>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <FormField id="mainCategory" label="Main Category" required>
              <select
                id="mainCategory"
                disabled={!canEdit}
                value={form.mainCategory}
                onChange={(e) => update('mainCategory', e.target.value)}
                className="auth-input disabled:opacity-60"
              >
                {['UR', 'EWS', 'OBC', 'SC', 'ST'].map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </FormField>

            <FormField id="subCategory" label="Sub Category" required hint="Quota: OPEN, PH, EX, FF, NCC">
              <select
                id="subCategory"
                disabled={!canEdit}
                value={form.subCategory}
                onChange={(e) => update('subCategory', e.target.value)}
                className="auth-input disabled:opacity-60"
              >
                {['OPEN', 'PH', 'EX', 'FF', 'NCC'].map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </FormField>
          </div>

          <FormField id="cnetPercentile" label="CNET Percentile" hint="Your entrance exam percentile score">
            <input
              id="cnetPercentile"
              disabled={!canEdit}
              type="number"
              step="0.01"
              min="0"
              max="100"
              placeholder="e.g. 72.5"
              value={displayNumber(form.cnetPercentile)}
              onChange={(e) => update('cnetPercentile', e.target.value)}
              className="auth-input disabled:opacity-60"
            />
          </FormField>

          <div className="rounded-lg border border-brand-border/60 bg-brand-olive-950/40 p-3">
            <p className="mb-3 text-sm font-medium text-brand-olive-50">Merit Ranks</p>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <FormField id="openRank" label="Open Rank" required hint="Overall merit rank">
                <input
                  id="openRank"
                  required
                  disabled={!canEdit}
                  type="number"
                  min="1"
                  placeholder="Enter open rank"
                  value={displayNumber(form.openRank)}
                  onChange={(e) => update('openRank', e.target.value)}
                  className="auth-input disabled:opacity-60"
                />
              </FormField>
              <FormField id="categoryRank" label="Category Rank" hint="Optional — rank within your main category">
                <input
                  id="categoryRank"
                  disabled={!canEdit}
                  type="number"
                  min="1"
                  placeholder="Optional"
                  value={displayNumber(form.categoryRank)}
                  onChange={(e) => update('categoryRank', e.target.value)}
                  className="auth-input disabled:opacity-60"
                />
              </FormField>
              <FormField id="subCategoryRank" label="Sub Category Rank" hint="Optional — rank within your sub-category quota">
                <input
                  id="subCategoryRank"
                  disabled={!canEdit}
                  type="number"
                  min="1"
                  placeholder="Optional"
                  value={displayNumber(form.subCategoryRank)}
                  onChange={(e) => update('subCategoryRank', e.target.value)}
                  className="auth-input disabled:opacity-60"
                />
              </FormField>
            </div>
          </div>

          <div className="rounded-lg border border-brand-border/60 bg-brand-olive-950/40 p-3">
            <p className="mb-3 text-sm font-medium text-brand-olive-50">Exam Marks</p>
            <p className="mb-3 text-xs text-brand-muted">Enter marks out of 24 for each subject (total max 120)</p>
            <div className="grid gap-3">
              {Object.entries(form.examSubjectMarks).map(([key, val]) => (
                <FormField
                  key={key}
                  id={`exam-${key}`}
                  label={EXAM_SUBJECT_LABELS[key] || key}
                  hint="Max 24 marks"
                >
                  <input
                    id={`exam-${key}`}
                    disabled={!canEdit}
                    type="number"
                    min="0"
                    max="24"
                    placeholder="0 – 24"
                    value={displayNumber(val)}
                    onChange={(e) => update(`examSubjectMarks.${key}`, e.target.value)}
                    className="auth-input disabled:opacity-60"
                  />
                </FormField>
              ))}
            </div>
          </div>

          <div className="rounded-lg border border-brand-border/60 bg-brand-olive-950/40 p-3">
            <p className="mb-3 text-sm font-medium text-brand-olive-50">12th Standard Marks</p>
            <p className="mb-3 text-xs text-brand-muted">PCB + English (percentage or marks as applicable)</p>
            <div className="grid gap-3">
              {['physics', 'chemistry', 'biology', 'english'].map((key) => (
                <FormField key={key} id={`12th-${key}`} label={TWELFTH_LABELS[key]} hint="12th standard">
                  <input
                    id={`12th-${key}`}
                    disabled={!canEdit}
                    type="number"
                    min="0"
                    max="100"
                    placeholder="Enter marks"
                    value={displayNumber(form.twelfthMarks[key])}
                    onChange={(e) => update(`twelfthMarks.${key}`, e.target.value)}
                    className="auth-input disabled:opacity-60"
                  />
                </FormField>
              ))}
            </div>
            <label className="mt-3 flex items-center gap-2 text-sm text-brand-olive-100">
              <input
                disabled={!canEdit}
                type="checkbox"
                checked={form.twelfthMarks.englishPassed}
                onChange={(e) => update('twelfthMarks.englishPassed', e.target.checked)}
              />
              English passed individually in 12th
            </label>
          </div>

          <FormField id="tenthPercent" label="10th Standard Total Percentage" hint="Overall percentage in 10th board exam">
            <input
              id="tenthPercent"
              disabled={!canEdit}
              type="number"
              min="0"
              max="100"
              step="0.01"
              placeholder="e.g. 85.5"
              value={displayNumber(form.tenthStandardTotalPercentage)}
              onChange={(e) => update('tenthStandardTotalPercentage', e.target.value)}
              className="auth-input disabled:opacity-60"
            />
          </FormField>

          {['SC', 'ST', 'OBC'].includes(form.mainCategory) && (
            <>
              <FormField id="casteName" label="Name on Caste Certificate" required={['SC', 'ST'].includes(form.mainCategory)} hint="Must match name as per 10th certificate">
                <input
                  id="casteName"
                  required={['SC', 'ST'].includes(form.mainCategory)}
                  disabled={!canEdit}
                  value={form.documentMetadata.casteCertificateName}
                  onChange={(e) => update('documentMetadata.casteCertificateName', e.target.value)}
                  className="auth-input disabled:opacity-60"
                />
              </FormField>
              {['SC', 'ST'].includes(form.mainCategory) && (
                <FormField id="casteDate" label="Caste Certificate Issue Date" required>
                  <input
                    id="casteDate"
                    required
                    disabled={!canEdit}
                    type="date"
                    value={form.documentMetadata.casteCertificateIssueDate}
                    onChange={(e) => update('documentMetadata.casteCertificateIssueDate', e.target.value)}
                    className="auth-input disabled:opacity-60"
                  />
                </FormField>
              )}
            </>
          )}

          {form.subCategory === 'PH' && (
            <>
              <FormField id="pwdPercent" label="PwD Disability Percentage" hint="Must be between 40% and 50% for PH quota">
                <input
                  id="pwdPercent"
                  disabled={!canEdit}
                  type="number"
                  min="40"
                  max="50"
                  placeholder="40 – 50"
                  value={displayNumber(form.documentMetadata.pwdDisabilityPercentage)}
                  onChange={(e) => update('documentMetadata.pwdDisabilityPercentage', e.target.value)}
                  className="auth-input disabled:opacity-60"
                />
              </FormField>
              <FormField id="pwdType" label="Disability Type" hint="Must be lower extremity (lower limb) as per certificate">
                <input
                  id="pwdType"
                  disabled={!canEdit}
                  placeholder="e.g. Lower extremity / lower limb"
                  value={form.documentMetadata.pwdDisabilityType}
                  onChange={(e) => update('documentMetadata.pwdDisabilityType', e.target.value)}
                  className="auth-input disabled:opacity-60"
                />
              </FormField>
              <label className="flex items-center gap-2 text-sm text-brand-olive-100">
                <input
                  disabled={!canEdit}
                  type="checkbox"
                  checked={form.documentMetadata.pwdLowerLimbConfirmed}
                  onChange={(e) => update('documentMetadata.pwdLowerLimbConfirmed', e.target.checked)}
                />
                I confirm disability is confined to lower extremity (lower limb)
              </label>
            </>
          )}

          {form.mainCategory === 'OBC' && (
            <FormField id="obcDate" label="OBC Certificate Issue Date" required hint="Issue year must be 2025">
              <input
                id="obcDate"
                required
                disabled={!canEdit}
                type="date"
                value={form.documentMetadata.obcCertificateDate}
                onChange={(e) => update('documentMetadata.obcCertificateDate', e.target.value)}
                className="auth-input disabled:opacity-60"
              />
            </FormField>
          )}

          {form.mainCategory === 'EWS' && (
            <FormField id="ewsDate" label="EWS Certificate Issue Date" required hint="Must be on or after 1 April 2026">
              <input
                id="ewsDate"
                required
                disabled={!canEdit}
                type="date"
                value={form.documentMetadata.ewsCertificateDate}
                onChange={(e) => update('documentMetadata.ewsCertificateDate', e.target.value)}
                className="auth-input disabled:opacity-60"
              />
            </FormField>
          )}

          {form.subCategory === 'NCC' && (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <FormField id="nccType" label="NCC Certificate Type">
                <select
                  id="nccType"
                  disabled={!canEdit}
                  value={form.documentMetadata.nccCertificateType}
                  onChange={(e) => update('documentMetadata.nccCertificateType', e.target.value)}
                  className="auth-input disabled:opacity-60"
                >
                  <option value="NONE">Select certificate type</option>
                  <option value="A">A (Not valid)</option>
                  <option value="B">B (Not valid)</option>
                  <option value="C">C (Valid)</option>
                </select>
              </FormField>
              <FormField id="nccGrade" label="NCC Certificate Grade">
                <select
                  id="nccGrade"
                  disabled={!canEdit}
                  value={form.documentMetadata.nccCertificateGrade}
                  onChange={(e) => update('documentMetadata.nccCertificateGrade', e.target.value)}
                  className="auth-input disabled:opacity-60"
                >
                  <option value="NONE">Select grade</option>
                  <option value="B">B</option>
                </select>
              </FormField>
            </div>
          )}
        </div>
      </form>

      <section className="rounded-xl border border-brand-border bg-brand-panel p-4 text-sm">
        <h3 className="mb-3 font-medium text-brand-olive-50">Upload Documents</h3>
        <p className="mb-4 text-xs text-brand-muted">
          Upload all documents required for {form.mainCategory}/{form.subCategory}. PDF, JPG, or PNG · Max 5 MB each.
        </p>

        <div className="grid gap-3">
          {requiredDocs.map((type) => {
            const uploaded = findUploadedDoc(getAppDocuments(uploadedDocuments), type);
            return (
              <div
                key={type}
                className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-brand-border/60 bg-brand-olive-950/50 px-3 py-2"
              >
                <div>
                  <p className="font-medium text-brand-olive-50">
                    {DOCUMENT_LABELS[type] || type}
                    <span className="ml-1 text-brand-warning">*</span>
                  </p>
                  {uploaded && (
                    <p className="text-xs text-brand-primary">Uploaded: {uploaded.originalName}</p>
                  )}
                </div>
                {canEdit && (
                  <label className="cursor-pointer rounded-lg border border-brand-border px-3 py-1.5 text-xs hover:bg-brand-olive-800">
                    {uploading === type
                      ? AADHAR_DOC_TYPES.includes(type)
                        ? 'Reading Aadhar…'
                        : 'Uploading…'
                      : uploaded
                        ? 'Replace'
                        : 'Choose file'}
                    <input
                      type="file"
                      accept=".pdf,.jpg,.jpeg,.png"
                      className="hidden"
                      disabled={!!uploading}
                      onChange={(e) => {
                        handleUpload(type, e.target.files?.[0]);
                        e.target.value = '';
                      }}
                    />
                  </label>
                )}
              </div>
            );
          })}
        </div>
      </section>

      <div
        ref={actionsRef}
        className="rounded-xl border border-brand-border bg-brand-panel p-4"
      >
        {notice && (
          <div className="mb-4">
            <FormAlert type={notice.type}>{notice.text}</FormAlert>
          </div>
        )}
        <div className="flex flex-col gap-3 sm:flex-row">
          <button
            type="button"
            disabled={!canEdit || submitting}
            onClick={handleSubmit}
            className="flex-1 rounded-lg border border-brand-border py-2.5 font-semibold text-brand-olive-50 transition-colors hover:bg-brand-olive-800 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {submitting ? 'Saving…' : pendingReview ? 'Update Details' : 'Save Draft'}
          </button>
          <button
            type="button"
            disabled={submitDisabled}
            onClick={handleSubmitApplication}
            className={`flex-1 rounded-lg py-2.5 font-semibold transition-all disabled:cursor-not-allowed ${
              pendingReview
                ? 'border border-brand-border bg-brand-olive-800 text-brand-muted'
                : submittingApplication
                  ? 'bg-brand-primary/70 text-brand-olive-950'
                  : 'bg-brand-primary text-brand-olive-950 hover:bg-brand-primary/90 disabled:bg-brand-olive-800 disabled:text-brand-muted'
            }`}
          >
            {submittingApplication
              ? 'Submitting…'
              : pendingReview
                ? '✓ Application Submitted'
                : 'Submit Application'}
          </button>
        </div>
      </div>
    </div>
  );
}
