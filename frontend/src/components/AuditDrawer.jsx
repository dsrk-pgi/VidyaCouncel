const SUBJECT_LABELS = [
  ['nursingAptitude', 'Nursing Aptitude'],
  ['physics', 'Physics'],
  ['chemistry', 'Chemistry'],
  ['biology', 'Biology'],
  ['english', 'English'],
];

export default function AuditDrawer({ open, onClose, candidate }) {
  if (!open || !candidate) return null;

  const marks = candidate.examSubjectMarks || {};
  const tieBreak = candidate.tieBreakingMatrix?.[0] || {};

  return (
    <>
      <div className="fixed inset-0 z-40 bg-black/40" onClick={onClose} aria-hidden="true" />
      <aside className="fixed right-0 top-0 z-50 flex h-full w-full max-w-md flex-col border-l border-brand-border bg-brand-olive-900 shadow-2xl">
        <div className="flex items-center justify-between border-b border-brand-border px-5 py-4">
          <div>
            <p className="text-xs uppercase tracking-wider text-brand-muted">Audit Trace Panel</p>
            <h2 className="text-lg font-semibold text-brand-olive-50">{candidate.fullName}</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded border border-brand-border px-2 py-1 text-sm text-brand-muted"
          >
            ✕
          </button>
        </div>

        <div className="flex-1 space-y-6 overflow-y-auto p-5 text-sm">
          <section>
            <h3 className="mb-2 font-medium text-brand-primary">5-Subject Exam Marks (120 Q / 24 each)</h3>
            <div className="grid grid-cols-2 gap-2 rounded-lg border border-brand-border bg-brand-panel p-3">
              {SUBJECT_LABELS.map(([key, label]) => (
                <div key={key} className="flex justify-between gap-2">
                  <span className="text-brand-muted">{label}</span>
                  <span className="font-mono">{marks[key] ?? 0}/24</span>
                </div>
              ))}
              <div className="col-span-2 flex justify-between border-t border-brand-border pt-2 font-medium">
                <span>Total</span>
                <span>{candidate.totalExamMarks ?? 0}/120</span>
              </div>
            </div>
          </section>

          <section>
            <h3 className="mb-2 font-medium text-brand-primary">Merit Ranks</h3>
            <div className="rounded-lg border border-brand-border bg-brand-panel p-3">
              <p>
                Open Rank: <strong>{candidate.openRank ?? '—'}</strong>
              </p>
              <p>
                Category Rank: <strong>{candidate.categoryRank ?? '—'}</strong>
              </p>
              <p>
                Sub Category Rank: <strong>{candidate.subCategoryRank ?? '—'}</strong>
              </p>
            </div>
          </section>

          <section>
            <h3 className="mb-2 font-medium text-brand-primary">Percentile vs Cutoff Gate</h3>
            <div className="rounded-lg border border-brand-border bg-brand-panel p-3">
              <p>
                CNET Percentile: <strong>{candidate.cnetPercentile?.toFixed(2)}</strong>
              </p>
              <p>
                Required Gate: <strong>{candidate.percentileCutoffGate ?? '—'}th</strong>
              </p>
              <p className={candidate.percentileStatus?.includes('Below') ? 'text-red-400' : 'text-brand-primary'}>
                {candidate.percentileStatus}
              </p>
            </div>
          </section>

          <section>
            <h3 className="mb-2 font-medium text-brand-primary">Selected Seat Category</h3>
            <div className="rounded-lg border border-brand-border bg-brand-panel p-3">
              <p>
                Main: <strong>{candidate.mainCategory}</strong>
              </p>
              <p>
                Sub: <strong>{candidate.subCategory}</strong>
              </p>
              <p>
                Allotted Quota: <strong>{candidate.allottedQuotaUsed || 'Not yet allocated'}</strong>
              </p>
              <p>
                Matrix Status: <strong>{candidate.seatMatrixAllocationStatus}</strong>
              </p>
            </div>
          </section>

          <section>
            <h3 className="mb-2 font-medium text-brand-primary">Tie-Breaking Matrix</h3>
            <ol className="list-decimal space-y-1 rounded-lg border border-brand-border bg-brand-panel p-3 pl-8 text-xs">
              <li>Biology: {tieBreak.biologyMarks}</li>
              <li>Chemistry: {tieBreak.chemistryMarks}</li>
              <li>Physics: {tieBreak.physicsMarks}</li>
              <li>Nursing Aptitude: {tieBreak.nursingAptitudeMarks}</li>
              <li>English: {tieBreak.englishMarks}</li>
              <li>Age (older wins): {tieBreak.candidateAge}</li>
              <li>10th %: {tieBreak.tenthStandardTotalPercentage}</li>
            </ol>
          </section>

          <section>
            <h3 className="mb-2 font-medium text-brand-primary">Core Eligibility</h3>
            <p className="rounded-lg border border-brand-border bg-brand-panel p-3 text-xs leading-relaxed">
              {candidate.coreEligibilityStatus}
            </p>
          </section>

          <section>
            <h3 className="mb-2 font-medium text-brand-primary">Audit Log</h3>
            <ul className="max-h-40 space-y-2 overflow-y-auto text-xs">
              {(candidate.auditLog || []).slice().reverse().map((entry, i) => (
                <li key={i} className="rounded border border-brand-border/50 bg-brand-panel p-2">
                  <span className="text-brand-muted">
                    {new Date(entry.timestamp).toLocaleString()} —{' '}
                  </span>
                  {entry.message}
                </li>
              ))}
            </ul>
          </section>
        </div>
      </aside>
    </>
  );
}
