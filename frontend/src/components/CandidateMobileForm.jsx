import { useEffect, useState } from 'react';
import { api } from '../services/api.js';
import { saveDraftToLocalDisk, loadDraftFromLocalDisk, clearDraftFromLocalDisk } from '../utils/compression.js';

const EMPTY_FORM = {
  registrationId: '',
  rollNo: '',
  openRank: '',
  categoryRank: '',
  subCategoryRank: '',
  fullName: '',
  dateOfBirth: '',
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
    pwdDisabilityPercentage: '',
    pwdDisabilityType: '',
    pwdLowerLimbConfirmed: false,
    obcCertificateDate: '',
    ewsCertificateDate: '',
    nccCertificateType: 'NONE',
    nccCertificateGrade: 'NONE',
  },
};

function buildPayload(form) {
  return {
    registrationId: form.registrationId,
    rollNo: form.rollNo,
    openRank: Number(form.openRank) || undefined,
    categoryRank: form.categoryRank ? Number(form.categoryRank) : undefined,
    subCategoryRank: form.subCategoryRank ? Number(form.subCategoryRank) : undefined,
    fullName: form.fullName,
    dateOfBirth: form.dateOfBirth,
    mobile: form.mobile,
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
      pwdDisabilityPercentage: Number(form.documentMetadata.pwdDisabilityPercentage) || undefined,
      obcCertificateDate: form.documentMetadata.obcCertificateDate || undefined,
      ewsCertificateDate: form.documentMetadata.ewsCertificateDate || undefined,
    },
  };
}

export default function CandidateMobileForm({ onCreated }) {
  const [form, setForm] = useState(EMPTY_FORM);
  const [seatAvailable, setSeatAvailable] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState('');

  useEffect(() => {
    const draft = loadDraftFromLocalDisk();
    if (draft) setForm({ ...EMPTY_FORM, ...draft });
  }, []);

  useEffect(() => {
    saveDraftToLocalDisk(form);
  }, [form]);

  useEffect(() => {
    if (!form.mainCategory || !form.subCategory) return;
    api
      .checkSeatAvailability(form.mainCategory, form.subCategory)
      .then(setSeatAvailable)
      .catch(() => setSeatAvailable(null));
  }, [form.mainCategory, form.subCategory]);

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
    e.preventDefault();
    setSubmitting(true);
    setMessage('');
    try {
      await api.createCandidate(buildPayload(form));
      clearDraftFromLocalDisk();
      setForm(EMPTY_FORM);
      setMessage('Candidate registered and validated.');
      onCreated?.();
    } catch (err) {
      setMessage(err.message || 'Registration failed');
    } finally {
      setSubmitting(false);
    }
  };

  const poolExhausted = seatAvailable && !seatAvailable.available && seatAvailable.total_seats > 0;

  return (
    <form
      onSubmit={handleSubmit}
      className="rounded-xl border border-brand-border bg-brand-panel p-4 text-sm"
    >
      <h3 className="mb-3 font-medium text-brand-olive-50">Candidate Registration (Mobile)</h3>

      {poolExhausted && (
        <p className="mb-3 rounded-lg bg-brand-warning/10 px-3 py-2 text-xs text-brand-warning">
          POOL EXHAUSTED for {form.mainCategory}/{form.subCategory}
        </p>
      )}

      <div className="grid gap-3">
        <input
          required
          placeholder="Registration ID"
          value={form.registrationId}
          onChange={(e) => update('registrationId', e.target.value)}
          className="rounded-lg border border-brand-border bg-brand-olive-950 px-3 py-2"
        />
        <input
          required
          placeholder="Roll No."
          value={form.rollNo}
          onChange={(e) => update('rollNo', e.target.value)}
          className="rounded-lg border border-brand-border bg-brand-olive-950 px-3 py-2"
        />
        <input
          required
          placeholder="Full Name"
          value={form.fullName}
          onChange={(e) => update('fullName', e.target.value)}
          className="rounded-lg border border-brand-border bg-brand-olive-950 px-3 py-2"
        />
        <input
          required
          type="date"
          value={form.dateOfBirth}
          onChange={(e) => update('dateOfBirth', e.target.value)}
          className="rounded-lg border border-brand-border bg-brand-olive-950 px-3 py-2"
        />

        <div className="grid grid-cols-2 gap-2">
          <select
            value={form.mainCategory}
            onChange={(e) => update('mainCategory', e.target.value)}
            className="rounded-lg border border-brand-border bg-brand-olive-950 px-2 py-2"
          >
            {['UR', 'EWS', 'OBC', 'SC', 'ST'].map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
          <select
            value={form.subCategory}
            onChange={(e) => update('subCategory', e.target.value)}
            className="rounded-lg border border-brand-border bg-brand-olive-950 px-2 py-2"
          >
            {['OPEN', 'PH', 'EX', 'FF', 'NCC'].map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </div>

        <input
          type="number"
          step="0.01"
          placeholder="CNET Percentile"
          value={form.cnetPercentile}
          onChange={(e) => update('cnetPercentile', e.target.value)}
          className="rounded-lg border border-brand-border bg-brand-olive-950 px-3 py-2"
        />

        <input
          required
          type="number"
          min="1"
          placeholder="Open Rank"
          value={form.openRank}
          onChange={(e) => update('openRank', e.target.value)}
          className="rounded-lg border border-brand-border bg-brand-olive-950 px-3 py-2"
        />
        <input
          type="number"
          min="1"
          placeholder="Category Rank (optional)"
          value={form.categoryRank}
          onChange={(e) => update('categoryRank', e.target.value)}
          className="rounded-lg border border-brand-border bg-brand-olive-950 px-3 py-2"
        />
        <input
          type="number"
          min="1"
          placeholder="Sub Category Rank (optional)"
          value={form.subCategoryRank}
          onChange={(e) => update('subCategoryRank', e.target.value)}
          className="rounded-lg border border-brand-border bg-brand-olive-950 px-3 py-2"
        />

        <p className="text-xs text-brand-muted">Exam marks (max 24 per subject / 120 total)</p>
        {Object.entries(form.examSubjectMarks).map(([key, val]) => (
          <input
            key={key}
            type="number"
            min="0"
            max="24"
            placeholder={key}
            value={val}
            onChange={(e) => update(`examSubjectMarks.${key}`, e.target.value)}
            className="rounded-lg border border-brand-border bg-brand-olive-950 px-3 py-2 capitalize"
          />
        ))}

        <p className="text-xs text-brand-muted">12th Standard (PCB + English)</p>
        {['physics', 'chemistry', 'biology', 'english'].map((key) => (
          <input
            key={key}
            type="number"
            placeholder={`12th ${key}`}
            value={form.twelfthMarks[key]}
            onChange={(e) => update(`twelfthMarks.${key}`, e.target.value)}
            className="rounded-lg border border-brand-border bg-brand-olive-950 px-3 py-2 capitalize"
          />
        ))}
        <label className="flex items-center gap-2 text-xs">
          <input
            type="checkbox"
            checked={form.twelfthMarks.englishPassed}
            onChange={(e) => update('twelfthMarks.englishPassed', e.target.checked)}
          />
          English passed individually
        </label>

        <input
          type="number"
          placeholder="10th Total Marks %"
          value={form.tenthStandardTotalPercentage}
          onChange={(e) => update('tenthStandardTotalPercentage', e.target.value)}
          className="rounded-lg border border-brand-border bg-brand-olive-950 px-3 py-2"
        />

        {form.subCategory === 'PH' && (
          <>
            <input
              type="number"
              placeholder="PwD disability % (40-50)"
              value={form.documentMetadata.pwdDisabilityPercentage}
              onChange={(e) => update('documentMetadata.pwdDisabilityPercentage', e.target.value)}
              className="rounded-lg border border-brand-border bg-brand-olive-950 px-3 py-2"
            />
            <input
              placeholder="Disability type (lower limb)"
              value={form.documentMetadata.pwdDisabilityType}
              onChange={(e) => update('documentMetadata.pwdDisabilityType', e.target.value)}
              className="rounded-lg border border-brand-border bg-brand-olive-950 px-3 py-2"
            />
          </>
        )}

        {(form.mainCategory === 'OBC' || form.mainCategory === 'EWS') && (
          <input
            type="date"
            placeholder="Certificate date (>= Apr 1, 2026)"
            value={
              form.mainCategory === 'OBC'
                ? form.documentMetadata.obcCertificateDate
                : form.documentMetadata.ewsCertificateDate
            }
            onChange={(e) =>
              update(
                form.mainCategory === 'OBC'
                  ? 'documentMetadata.obcCertificateDate'
                  : 'documentMetadata.ewsCertificateDate',
                e.target.value
              )
            }
            className="rounded-lg border border-brand-border bg-brand-olive-950 px-3 py-2"
          />
        )}

        {form.subCategory === 'NCC' && (
          <div className="grid grid-cols-2 gap-2">
            <select
              value={form.documentMetadata.nccCertificateType}
              onChange={(e) => update('documentMetadata.nccCertificateType', e.target.value)}
              className="rounded-lg border border-brand-border bg-brand-olive-950 px-2 py-2"
            >
              <option value="NONE">Cert Type</option>
              <option value="A">A (Rejected)</option>
              <option value="B">B (Rejected)</option>
              <option value="C">C (Valid)</option>
            </select>
            <select
              value={form.documentMetadata.nccCertificateGrade}
              onChange={(e) => update('documentMetadata.nccCertificateGrade', e.target.value)}
              className="rounded-lg border border-brand-border bg-brand-olive-950 px-2 py-2"
            >
              <option value="NONE">Grade</option>
              <option value="B">B</option>
            </select>
          </div>
        )}

        <button
          type="submit"
          disabled={submitting}
          className="rounded-lg bg-brand-primary py-2.5 font-semibold text-brand-olive-950 disabled:opacity-50"
        >
          {submitting ? 'Submitting…' : 'Register Candidate'}
        </button>

        {message && <p className="text-xs text-brand-olive-100">{message}</p>}
      </div>
    </form>
  );
}
