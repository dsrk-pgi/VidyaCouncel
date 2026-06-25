import { useCallback, useEffect, useState } from 'react';
import { Navigate } from 'react-router-dom';
import AdminCockpit from '../components/AdminCockpit.jsx';
import { useAuth } from '../contexts/AuthContext.jsx';
import { api } from '../services/api.js';

export default function AdminDashboard() {
  const { isAdmin, loading, logout } = useAuth();
  const [candidates, setCandidates] = useState([]);
  const [selected, setSelected] = useState(null);
  const [seatMatrixOpen, setSeatMatrixOpen] = useState(false);
  const [seatMatrixData, setSeatMatrixData] = useState(null);
  const [auditOpen, setAuditOpen] = useState(false);
  const [documentModalOpen, setDocumentModalOpen] = useState(false);
  const [approving, setApproving] = useState(false);
  const [exportStatus, setExportStatus] = useState('');

  const refresh = useCallback(async () => {
    const data = await api.getCandidates();
    setCandidates(data);
    if (selected) {
      const updated = data.find((c) => c._id === selected._id);
      if (updated) setSelected(updated);
    }
  }, [selected]);

  const loadSeatMatrix = useCallback(async () => {
    const data = await api.getSeatMatrix();
    setSeatMatrixData(data);
    return data;
  }, []);

  useEffect(() => {
    if (isAdmin) {
      refresh().catch(console.error);
      loadSeatMatrix().catch(console.error);
    }
  }, [isAdmin]);

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-brand-olive-950 text-brand-muted">
        Loading…
      </div>
    );
  }

  if (!isAdmin) {
    return <Navigate to="/admin/login" replace />;
  }

  const handleSelect = (candidate) => {
    setSelected(candidate);
    if (candidate._auditMode) {
      setAuditOpen(true);
      return;
    }
    setDocumentModalOpen(true);
  };

  const handleOpenSeatMatrix = async () => {
    await loadSeatMatrix();
    setSeatMatrixOpen(true);
  };

  const handleApprove = async (id, options = {}) => {
    setApproving(true);
    try {
      await api.approveCandidate(id, options);
      await refresh();
      await loadSeatMatrix();
      setDocumentModalOpen(false);
    } catch (err) {
      const failures =
        err.payload?.failureMessages ||
        err.payload?.failures?.map((f) => f.message).filter(Boolean) ||
        [];
      const msg =
        failures.length > 0
          ? `Cannot approve — ${failures.length} institutional pass gate(s) failed:\n\n${failures.map((m, i) => `${i + 1}. ${m}`).join('\n')}`
          : err.payload?.error || err.message;
      alert(msg);
      await refresh();
      throw err;
    } finally {
      setApproving(false);
    }
  };

  const handleReject = async (id) => {
    const reason = window.prompt('Rejection reason (optional)') || 'Rejected by admin';
    await api.rejectCandidate(id, reason);
    await refresh();
  };

  const handleExport = async () => {
    setExportStatus('Generating EOD ledger…');
    try {
      const result = await api.exportDailySummary();
      setExportStatus(
        `Exported ${result.recordCount} records → ${result.paths.xlsx} | ${result.paths.pdf}`
      );
    } catch (err) {
      setExportStatus(`Export failed: ${err.message}`);
    }
  };

  return (
    <AdminCockpit
      candidates={candidates}
      selected={selected}
      onSelect={handleSelect}
      onRefresh={refresh}
      onApprove={handleApprove}
      onReject={handleReject}
      onExport={handleExport}
      onLogout={logout}
      seatMatrixOpen={seatMatrixOpen}
      onOpenSeatMatrix={handleOpenSeatMatrix}
      onCloseSeatMatrix={() => setSeatMatrixOpen(false)}
      seatMatrixData={seatMatrixData}
      auditOpen={auditOpen}
      onCloseAudit={() => setAuditOpen(false)}
      documentModalOpen={documentModalOpen}
      onCloseDocumentModal={() => setDocumentModalOpen(false)}
      onDocumentUpdated={(updated) => {
        setSelected(updated);
        refresh();
      }}
      approving={approving}
      exportStatus={exportStatus}
    />
  );
}
