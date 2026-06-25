import SeatMatrixModal from './SeatMatrixModal.jsx';
import AuditDrawer from './AuditDrawer.jsx';
import DocumentVerificationModal from './DocumentVerificationModal.jsx';

const STATUS_COLORS = {
  Approved: 'text-brand-primary',
  Rejected: 'text-red-400',
  Pending: 'text-brand-warning',
  Draft: 'text-brand-muted',
  Waitlisted: 'text-brand-warning',
};

export default function AdminCockpit({
  candidates,
  selected,
  onSelect,
  onRefresh,
  onApprove,
  onReject,
  onExport,
  onLogout,
  seatMatrixOpen,
  onOpenSeatMatrix,
  onCloseSeatMatrix,
  seatMatrixData,
  auditOpen,
  onCloseAudit,
  documentModalOpen,
  onCloseDocumentModal,
  onDocumentUpdated,
  approving,
  exportStatus,
}) {
  const docsVerified =
    selected?.documentVerification?.checks?.length > 0 &&
    selected.documentVerification.checks.every((check) => check.matched);
  const canApproveOrReject =
    selected &&
    selected.status !== 'Approved' &&
    selected.status !== 'Rejected' &&
    (selected.status === 'Pending' || selected.status === 'Draft');

  return (
    <div className="min-h-screen bg-brand-olive-950">
      <header className="sticky top-0 z-30 border-b border-brand-border bg-brand-olive-900/95 backdrop-blur">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 py-4 lg:px-8">
          <div>
            <p className="text-xs uppercase tracking-widest text-brand-muted">SGPGIMS College of Nursing</p>
            <h1 className="text-xl font-semibold text-brand-olive-50 lg:text-2xl">
              CounselFlow Admin Cockpit
            </h1>
            <p className="text-sm text-brand-muted">ABVMU CNET-2026 · 120-Question Matrix · 60 Seats</p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={onOpenSeatMatrix}
              className="rounded-lg bg-brand-primary px-5 py-2.5 text-sm font-semibold text-brand-olive-950 shadow-lg transition hover:brightness-110"
            >
              View Live Counseling Seat Matrix
            </button>
            <button
              type="button"
              onClick={onExport}
              className="rounded-lg border border-brand-border bg-brand-panel px-4 py-2.5 text-sm text-brand-olive-50 hover:bg-brand-olive-800"
            >
              Export EOD Ledger
            </button>
            <button
              type="button"
              onClick={onRefresh}
              className="rounded-lg border border-brand-border px-4 py-2.5 text-sm text-brand-muted hover:text-brand-olive-50"
            >
              Refresh
            </button>
            <button
              type="button"
              onClick={onLogout}
              className="rounded-lg border border-brand-border px-4 py-2.5 text-sm text-brand-muted hover:text-red-300"
            >
              Logout
            </button>
          </div>
        </div>
        {exportStatus && (
          <div className="border-t border-brand-border bg-brand-olive-800/50 px-4 py-2 text-sm text-brand-olive-100 lg:px-8">
            {exportStatus}
          </div>
        )}
      </header>

      <main className="mx-auto grid max-w-7xl gap-6 px-4 py-6 lg:grid-cols-[1fr_380px] lg:px-8">
        <section className="overflow-hidden rounded-xl border border-brand-border bg-brand-panel">
          <div className="border-b border-brand-border px-4 py-3">
            <h2 className="font-medium text-brand-olive-50">Candidate Queue</h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[720px] text-left text-sm">
              <thead className="bg-brand-olive-900 text-brand-muted">
                <tr>
                  <th className="px-4 py-3">Registration</th>
                  <th className="px-4 py-3">Roll No.</th>
                  <th className="px-4 py-3">Name</th>
                  <th className="px-4 py-3">Percentile</th>
                  <th className="px-4 py-3">Category</th>
                  <th className="px-4 py-3">Eligibility</th>
                  <th className="px-4 py-3">Status</th>
                </tr>
              </thead>
              <tbody>
                {candidates.map((c) => (
                  <tr
                    key={c._id}
                    onClick={() => onSelect(c)}
                    className={`cursor-pointer border-t border-brand-border/60 transition hover:bg-brand-olive-800/50 ${
                      selected?._id === c._id ? 'bg-brand-olive-800/80' : ''
                    }`}
                  >
                    <td className="px-4 py-3 font-mono text-xs">{c.registrationId}</td>
                    <td className="px-4 py-3 font-mono text-xs">{c.rollNo}</td>
                    <td className="px-4 py-3">{c.fullName}</td>
                    <td className="px-4 py-3">{c.cnetPercentile?.toFixed(1)}</td>
                    <td className="px-4 py-3">
                      {c.mainCategory}/{c.subCategory}
                    </td>
                    <td className="max-w-[180px] truncate px-4 py-3 text-xs text-brand-muted">
                      {c.coreEligibilityStatus}
                    </td>
                    <td className={`px-4 py-3 font-medium ${STATUS_COLORS[c.status] || ''}`}>
                      {c.status}
                    </td>
                  </tr>
                ))}
                {!candidates.length && (
                  <tr>
                    <td colSpan={7} className="px-4 py-8 text-center text-brand-muted">
                      No candidates registered yet.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </section>

        <aside className="space-y-4">
          {selected ? (
            <div className="rounded-xl border border-brand-border bg-brand-panel p-4">
              <h3 className="mb-3 font-medium text-brand-olive-50">{selected.fullName}</h3>
              <dl className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <dt className="text-brand-muted">Quota</dt>
                  <dd>
                    {selected.mainCategory}/{selected.subCategory}
                  </dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-brand-muted">Percentile Gate</dt>
                  <dd>{selected.percentileStatus}</dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-brand-muted">Seat Status</dt>
                  <dd>{selected.seatMatrixAllocationStatus}</dd>
                </div>
              </dl>

              <div className="mt-4 flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => onSelect({ ...selected, _documentMode: true })}
                  className="rounded-lg border border-brand-primary/40 px-3 py-2 text-xs text-brand-primary hover:bg-brand-primary/10"
                >
                  Verify Documents
                </button>
                <button
                  type="button"
                  onClick={() => onSelect({ ...selected, _auditMode: true })}
                  className="rounded-lg border border-brand-border px-3 py-2 text-xs hover:bg-brand-olive-800"
                >
                  Open Audit Trace
                </button>
                {canApproveOrReject && (
                  <>
                    <button
                      type="button"
                      disabled={
                        approving ||
                        !docsVerified ||
                        (selected.coreEligibilityStatus &&
                          !selected.coreEligibilityStatus.startsWith('Eligible'))
                      }
                      onClick={() => onApprove(selected._id)}
                      className="rounded-lg bg-brand-primary px-3 py-2 text-xs font-semibold text-brand-olive-950 disabled:cursor-not-allowed disabled:opacity-40"
                      title={
                        selected.coreEligibilityStatus &&
                        !selected.coreEligibilityStatus.startsWith('Eligible')
                          ? selected.coreEligibilityStatus
                          : !docsVerified
                            ? 'Complete document cross-match first'
                            : undefined
                      }
                    >
                      {approving ? 'Allocating…' : 'Approve'}
                    </button>
                    <button
                      type="button"
                      onClick={() => onReject(selected._id)}
                      className="rounded-lg border border-red-500/40 px-3 py-2 text-xs text-red-300 hover:bg-red-950/30"
                    >
                      Reject
                    </button>
                  </>
                )}
              </div>
            </div>
          ) : (
            <div className="rounded-xl border border-dashed border-brand-border p-6 text-center text-sm text-brand-muted">
              Select a candidate to review and approve
            </div>
          )}
        </aside>
      </main>

      <SeatMatrixModal open={seatMatrixOpen} onClose={onCloseSeatMatrix} data={seatMatrixData} />
      <AuditDrawer open={auditOpen} onClose={onCloseAudit} candidate={selected} />
      <DocumentVerificationModal
        open={documentModalOpen}
        candidate={selected}
        onClose={onCloseDocumentModal}
        onUpdated={onDocumentUpdated}
        onApprove={onApprove}
        onReject={onReject}
        approving={approving}
      />
    </div>
  );
}
