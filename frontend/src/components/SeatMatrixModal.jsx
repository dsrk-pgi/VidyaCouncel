const MAIN_CATEGORIES = ['UR', 'EWS', 'OBC', 'SC', 'ST'];
const SUB_COLUMNS = [
  { key: 'OPEN', label: 'OP (Open)' },
  { key: 'PH', label: 'PWD' },
  { key: 'EX', label: 'EXS' },
  { key: 'FF', label: 'FF' },
  { key: 'NCC', label: 'NCC' },
];

function buildConsolidatedRows(rows) {
  return MAIN_CATEGORIES.map((category) => {
    const categoryRows = rows.filter((row) => row.mainCategory === category);
    const cells = Object.fromEntries(
      SUB_COLUMNS.map(({ key }) => {
        const match = categoryRows.find((row) => row.subCategory === key);
        return [key, match?.total_seats ?? 0];
      })
    );
    const total = categoryRows.reduce((sum, row) => sum + row.total_seats, 0);
    return { category, ...cells, total };
  });
}

function buildColumnTotals(consolidated) {
  const totals = Object.fromEntries(SUB_COLUMNS.map(({ key }) => [key, 0]));
  let grandTotal = 0;
  for (const row of consolidated) {
    for (const { key } of SUB_COLUMNS) {
      totals[key] += row[key];
    }
    grandTotal += row.total;
  }
  return { ...totals, total: grandTotal };
}

export default function SeatMatrixModal({ open, onClose, data }) {
  if (!open) return null;

  const rows = data?.rows || [];
  const totals = data?.totals || { total_seats: 0, filled_seats: 0, remaining_seats: 0 };
  const consolidated = buildConsolidatedRows(rows);
  const columnTotals = buildColumnTotals(consolidated);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="seat-matrix-title"
        className="max-h-[90vh] w-full max-w-5xl overflow-hidden rounded-2xl border border-brand-border bg-brand-olive-900 shadow-2xl"
      >
        <div className="flex items-center justify-between border-b border-brand-border px-6 py-4">
          <div>
            <h2 id="seat-matrix-title" className="text-lg font-semibold text-brand-olive-50">
              Live Counseling Seat Matrix
            </h2>
            <p className="text-sm text-brand-muted">Consolidated Seat Matrix · SGPGIMS · 60 Total Seats · CNET-2026</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-brand-border px-3 py-1.5 text-sm text-brand-muted hover:text-brand-olive-50"
          >
            Close
          </button>
        </div>

        <div className="max-h-[75vh] space-y-6 overflow-auto p-6">
          <section>
            <h3 className="mb-3 text-sm font-semibold text-brand-olive-50">Consolidated Seat Matrix</h3>
            <table className="w-full text-left text-sm">
              <thead className="bg-brand-olive-950 text-brand-muted">
                <tr>
                  <th className="px-4 py-3">Category</th>
                  {SUB_COLUMNS.map((col) => (
                    <th key={col.key} className="px-4 py-3 text-right">
                      {col.label}
                    </th>
                  ))}
                  <th className="px-4 py-3 text-right">Total Seats</th>
                </tr>
              </thead>
              <tbody>
                {consolidated.map((row) => (
                  <tr key={row.category} className="border-t border-brand-border/50">
                    <td className="px-4 py-3 font-medium">{row.category}</td>
                    {SUB_COLUMNS.map((col) => (
                      <td key={col.key} className="px-4 py-3 text-right">
                        {row[col.key]}
                      </td>
                    ))}
                    <td className="px-4 py-3 text-right font-semibold">{row.total}</td>
                  </tr>
                ))}
              </tbody>
              <tfoot className="border-t-2 border-brand-primary/40 bg-brand-olive-950 font-semibold">
                <tr>
                  <td className="px-4 py-3">Total</td>
                  {SUB_COLUMNS.map((col) => (
                    <td key={col.key} className="px-4 py-3 text-right">
                      {columnTotals[col.key]}
                    </td>
                  ))}
                  <td className="px-4 py-3 text-right text-brand-primary">{columnTotals.total}</td>
                </tr>
              </tfoot>
            </table>
          </section>

          <section>
            <h3 className="mb-3 text-sm font-semibold text-brand-olive-50">Live Availability</h3>
            <table className="w-full text-left text-sm">
              <thead className="bg-brand-olive-950 text-brand-muted">
                <tr>
                  <th className="px-4 py-3">Category</th>
                  <th className="px-4 py-3">Sub-Category</th>
                  <th className="px-4 py-3 text-right">Total Seats</th>
                  <th className="px-4 py-3 text-right">Filled Seats</th>
                  <th className="px-4 py-3 text-right">Active Remaining</th>
                  <th className="px-4 py-3">Flag</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((row) => {
                  const exhausted = row.remaining_seats === 0;
                  return (
                    <tr
                      key={`${row.mainCategory}-${row.subCategory}`}
                      className="border-t border-brand-border/50"
                    >
                      <td className="px-4 py-3">{row.mainCategory}</td>
                      <td className="px-4 py-3">{row.subCategory}</td>
                      <td className="px-4 py-3 text-right">{row.total_seats}</td>
                      <td className="px-4 py-3 text-right">{row.filled_seats}</td>
                      <td
                        className={`px-4 py-3 text-right font-semibold ${
                          exhausted ? 'text-brand-warning' : 'text-brand-primary'
                        }`}
                      >
                        {row.remaining_seats}
                      </td>
                      <td className="px-4 py-3">
                        {exhausted && row.total_seats > 0 ? (
                          <span className="rounded-full bg-brand-warning/15 px-2 py-0.5 text-xs font-bold text-brand-warning">
                            POOL EXHAUSTED
                          </span>
                        ) : row.total_seats === 0 ? (
                          <span className="text-xs text-brand-muted">N/A</span>
                        ) : (
                          <span className="text-xs text-brand-primary">VACANT</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
              <tfoot className="border-t-2 border-brand-primary/40 bg-brand-olive-950">
                <tr className="font-semibold">
                  <td className="px-4 py-4" colSpan={2}>
                    Aggregate
                  </td>
                  <td className="px-4 py-4 text-right text-brand-olive-50">{totals.total_seats}</td>
                  <td className="px-4 py-4 text-right text-brand-olive-50">{totals.filled_seats}</td>
                  <td className="px-4 py-4 text-right text-brand-primary">{totals.remaining_seats}</td>
                  <td className="px-4 py-4 text-xs text-brand-muted">Live totals</td>
                </tr>
              </tfoot>
            </table>
          </section>
        </div>
      </div>
    </div>
  );
}
