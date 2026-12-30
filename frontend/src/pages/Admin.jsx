// Admin page
import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { adminApi } from '../api/admin';
import { papersApi } from '../api/papers';
import { useToast } from '../components/Toast';
import { useAuth } from '../context/AuthContext';
import { Modal, ConfirmModal } from '../components/Modal';
import { format } from 'date-fns';

export function Admin() {
  const { toast } = useToast();
  const { isModerator } = useAuth();

  if (!isModerator) {
    return (
      <main className="main-content">
        <div className="container text-center py-12">
          <h2 className="text-xl font-heading mb-2">Access Denied</h2>
          <p className="text-gray-600 mb-4">You don't have permission to access this page.</p>
          <Link to="/" className="btn btn-primary">Go Home</Link>
        </div>
      </main>
    );
  }

  const [flaggedPapers, setFlaggedPapers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [pagination, setPagination] = useState({ page: 1, limit: 20, total: 0, totalPages: 0 });
  const [actionLoading, setActionLoading] = useState(null);
  const [showReportsModal, setShowReportsModal] = useState(false);
  const [selectedPaper, setSelectedPaper] = useState(null);
  const [paperReports, setPaperReports] = useState([]);

  useEffect(() => {
    loadFlaggedPapers();
  }, [pagination.page]);

  const loadFlaggedPapers = async () => {
    setLoading(true);
    try {
      const res = await adminApi.getFlagged({ page: pagination.page, limit: pagination.limit });
      setFlaggedPapers(res.data.data);
      setPagination(res.data.pagination);
    } catch (err) {
      toast.error('Failed to load flagged papers');
    } finally {
      setLoading(false);
    }
  };

  const handleModerate = async (paperId, action) => {
    setActionLoading(paperId);
    try {
      await adminApi.moderatePaper(paperId, action);
      toast.success(`Paper ${action}d successfully`);
      loadFlaggedPapers();
    } catch (err) {
      toast.error(err.response?.data?.message || `Failed to ${action} paper`);
    } finally {
      setActionLoading(null);
    }
  };

  const handleViewReports = async (paper) => {
    setSelectedPaper(paper);
    setShowReportsModal(true);
    try {
      const res = await papersApi.getById(paper.id);
      // The paper details include reports in the full response
      // For now, we'll show basic info
      setPaperReports([]);
    } catch (err) {
      toast.error('Failed to load reports');
    }
  };

  const statusBadges = {
    published: 'badge-green',
    flagged: 'badge-amber',
    removed: 'badge-red',
  };

  return (
    <main className="main-content">
      <div className="container">
        {/* Header */}
        <div className="mb-8">
          <h1>Admin Panel</h1>
          <p className="text-gray-600">Moderate flagged papers and manage reports</p>
        </div>

        {/* Flagged Papers */}
        <div className="card">
          <div className="p-4 border-b border-gray-200">
            <h2 className="text-lg font-heading">Flagged Papers ({pagination.total})</h2>
          </div>

          {loading ? (
            <div className="p-4 space-y-4">
              {[...Array(5)].map((_, i) => (
                <div key={i} className="animate-pulse flex items-center gap-4 p-4">
                  <div className="w-12 h-12 bg-gray-200 rounded" />
                  <div className="flex-1">
                    <div className="h-4 bg-gray-200 rounded w-1/3 mb-2" />
                    <div className="h-3 bg-gray-200 rounded w-1/4" />
                  </div>
                </div>
              ))}
            </div>
          ) : flaggedPapers.length === 0 ? (
            <div className="p-12 text-center">
              <svg width="64" height="64" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" className="mx-auto text-gray-300 mb-4">
                <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
                <path d="M9 12l2 2 4-4" />
              </svg>
              <h3 className="text-lg font-medium text-ink mb-2">No flagged papers</h3>
              <p className="text-gray-600">All papers are clean!</p>
            </div>
          ) : (
            <div className="divide-y divide-gray-200">
              {flaggedPapers.map(paper => (
                <div key={paper.id} className="p-4 hover:bg-gray-50">
                  <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
                    <div className="flex items-center gap-4 flex-1 min-w-0">
                      <div className="w-12 h-12 rounded bg-gray-100 flex items-center justify-center flex-shrink-0">
                        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" className="text-gray-400">
                          <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                          <polyline points="14 2 14 8 20 8" />
                          <line x1="16" y1="13" x2="8" y2="13" />
                          <line x1="16" y1="17" x2="8" y2="17" />
                        </svg>
                      </div>
                      <div className="min-w-0">
                        <Link to={`/papers/${paper.id}`} className="font-medium text-ink hover:text-amber truncate block">
                          {paper.course_code} - {paper.course_title}
                        </Link>
                        <div className="flex flex-wrap items-center gap-2 mt-1 text-sm text-gray-600">
                          <span>{paper.year} • {paper.exam_type}</span>
                          <span>•</span>
                          <span>by {paper.uploader_name}</span>
                          <span>•</span>
                          <span>{format(new Date(paper.created_at), 'MMM d, yyyy')}</span>
                          <span className={`badge ${statusBadges[paper.status]}`}>
                            {paper.status}
                          </span>
                          {paper.unresolved_reports > 0 && (
                            <span className="badge badge-red">{paper.unresolved_reports} reports</span>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 flex-wrap">
                      <button
                        onClick={() => handleViewReports(paper)}
                        className="btn btn-outline btn-sm"
                      >
                        View Reports
                      </button>
                      {paper.status === 'flagged' && (
                        <>
                          <button
                            onClick={() => handleModerate(paper.id, 'unflag')}
                            disabled={actionLoading === paper.id}
                            className="btn btn-primary btn-sm"
                          >
                            Unflag
                          </button>
                          <button
                            onClick={() => handleModerate(paper.id, 'remove')}
                            disabled={actionLoading === paper.id}
                            className="btn btn-outline btn-danger btn-sm"
                          >
                            Remove
                          </button>
                        </>
                      )}
                      {paper.status === 'removed' && (
                        <button
                          onClick={() => handleModerate(paper.id, 'publish')}
                          disabled={actionLoading === paper.id}
                          className="btn btn-primary btn-sm"
                        >
                          Restore
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Pagination */}
          {pagination.totalPages > 1 && (
            <div className="p-4 border-t border-gray-200">
              <nav className="flex items-center justify-center gap-2" aria-label="Pagination">
                <button
                  onClick={() => setPagination(p => ({ ...p, page: p.page - 1 }))}
                  disabled={pagination.page === 1}
                  className="btn btn-outline btn-sm"
                >
                  Previous
                </button>
                {Array.from({ length: Math.min(5, pagination.totalPages) }, (_, i) => {
                  let pageNum;
                  if (pagination.totalPages <= 5) pageNum = i + 1;
                  else if (pagination.page <= 3) pageNum = i + 1;
                  else if (pagination.page >= pagination.totalPages - 2) pageNum = pagination.totalPages - 4 + i;
                  else pageNum = pagination.page - 2 + i;
                  return (
                    <button
                      key={pageNum}
                      onClick={() => setPagination(p => ({ ...p, page: pageNum }))}
                      className={`btn btn-sm ${pagination.page === pageNum ? 'btn-primary' : 'btn-outline'}`}
                    >
                      {pageNum}
                    </button>
                  );
                })}
                <button
                  onClick={() => setPagination(p => ({ ...p, page: p.page + 1 }))}
                  disabled={pagination.page === pagination.totalPages}
                  className="btn btn-outline btn-sm"
                >
                  Next
                </button>
              </nav>
            </div>
          )}
        </div>
      </div>

      {/* Reports Modal */}
      <Modal
        isOpen={showReportsModal}
        onClose={() => { setShowReportsModal(false); setSelectedPaper(null); }}
        title={selectedPaper ? `Reports for ${selectedPaper.course_code} ${selectedPaper.year} ${selectedPaper.exam_type}` : 'Reports'}
        size="lg"
      >
        <div>
          {paperReports.length === 0 ? (
            <div className="text-center py-8">
              <p className="text-gray-600">Loading reports...</p>
            </div>
          ) : paperReports.length === 0 ? (
            <div className="text-center py-8">
              <p className="text-gray-600">No reports found</p>
            </div>
          ) : (
            <div className="space-y-4">
              {paperReports.map(report => (
                <div key={report.id} className="card p-4">
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-1">
                        <span className="font-medium">{report.reporter_name}</span>
                        <span className={`badge ${report.resolved ? 'badge-green' : 'badge-amber'}`}>
                          {report.resolved ? 'Resolved' : 'Pending'}
                        </span>
                      </div>
                      <p className="text-gray-600">{report.reason}</p>
                      <p className="text-xs text-gray-500 mt-1">{format(new Date(report.created_at), 'MMM d, yyyy HH:mm')}</p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </Modal>
    </main>
  );
}