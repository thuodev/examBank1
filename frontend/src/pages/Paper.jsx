// Paper detail page
import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { papersApi } from '../api/papers';
import { useToast } from '../components/Toast';
import { useAuth } from '../context/AuthContext';
import { format } from 'date-fns';
import { Modal, ConfirmModal } from '../components/Modal';
import { SkeletonDetail } from '../components/Skeleton';

export function Paper() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { toast } = useToast();
  const { user, isAuthenticated, isModerator } = useAuth();

  const [paper, setPaper] = useState(null);
  const [loading, setLoading] = useState(true);
  const [viewUrl, setViewUrl] = useState(null);
  const [downloading, setDownloading] = useState(false);
  const [voting, setVoting] = useState(false);
  const [reporting, setReporting] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [showReportModal, setShowReportModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [reportReason, setReportReason] = useState('');

  const isOwner = user?.id === paper?.uploader_id;
  const canModerate = isModerator || isOwner;

  useEffect(() => {
    const loadPaper = async () => {
      try {
        const res = await papersApi.getById(id);
        setPaper(res.data.paper);
      } catch (err) {
        if (err.response?.status === 404) {
          toast.error('Paper not found');
          navigate('/browse');
        } else {
          toast.error('Failed to load paper');
        }
      } finally {
        setLoading(false);
      }
    };
    loadPaper();
  }, [id, navigate, toast]);

  const loadViewUrl = async () => {
    if (!paper) return;
    try {
      const res = await papersApi.view(paper.id);
      setViewUrl(res.data.viewUrl);
    } catch (err) {
      toast.error('Failed to load preview');
    }
  };

  const handleDownload = async () => {
    if (!paper) return;
    setDownloading(true);
    try {
      const res = await papersApi.download(paper.id);
      // Create a temporary link to trigger download
      const link = document.createElement('a');
      link.href = res.data.downloadUrl;
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      toast.success('Download started');
    } catch (err) {
      toast.error('Download failed');
    } finally {
      setDownloading(false);
    }
  };

  const handleVote = async () => {
    if (!isAuthenticated) {
      toast.error('Please login to vote');
      navigate('/login', { state: { from: `/papers/${id}` } });
      return;
    }
    if (!paper) return;
    setVoting(true);
    try {
      if (paper.hasVoted) {
        await papersApi.unvote(paper.id);
        setPaper(prev => ({ ...prev, upvote_count: prev.upvote_count - 1, hasVoted: false }));
        toast.success('Vote removed');
      } else {
        await papersApi.vote(paper.id);
        setPaper(prev => ({ ...prev, upvote_count: prev.upvote_count + 1, hasVoted: true }));
        toast.success('Thanks for voting!');
      }
    } catch (err) {
      toast.error('Failed to vote');
    } finally {
      setVoting(false);
    }
  };

  const handleReport = async () => {
    if (!reportReason.trim()) {
      toast.error('Please provide a reason');
      return;
    }
    setReporting(true);
    try {
      await papersApi.report(paper.id, { reason: reportReason });
      setPaper(prev => ({ ...prev, hasReported: true }));
      setShowReportModal(false);
      setReportReason('');
      toast.success('Report submitted. Moderators will review it.');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to report');
    } finally {
      setReporting(false);
    }
  };

  const handleDelete = async () => {
    setDeleting(true);
    try {
      await papersApi.delete(paper.id);
      toast.success('Paper deleted');
      navigate('/browse');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to delete');
    } finally {
      setDeleting(false);
      setShowDeleteModal(false);
    }
  };

  if (loading) {
    return (
      <main className="main-content">
        <div className="container">
          <SkeletonDetail />
        </div>
      </main>
    );
  }

  if (!paper) return null;

  const examTypeColors = {
    CAT: 'badge-amber',
    Main: 'badge-ink',
    Supplementary: 'badge-green',
    Other: 'badge-gray',
  };

  return (
    <main className="main-content">
      <div className="container">
        {/* Breadcrumb */}
        <nav className="mb-6" aria-label="Breadcrumb">
          <ol className="flex items-center gap-2 text-sm text-gray-600">
            <li><Link to="/" className="hover:text-ink">Home</Link></li>
            <li>/</li>
            <li><Link to="/browse" className="hover:text-ink">Browse</Link></li>
            <li>/</li>
            <li>
              <Link to={`/courses/${paper.course_code_normalized}`} className="hover:text-ink">
                {paper.course_code} - {paper.course_title}
              </Link>
            </li>
            <li>/</li>
            <li className="text-ink truncate max-w-xs" aria-current="page">
              {paper.year} {paper.exam_type}
            </li>
          </ol>
        </nav>

        <div className="grid lg:grid-3 gap-6">
          {/* Main Content */}
          <div className="lg:col-span-2">
            {/* PDF Preview */}
            <div className="card mb-6">
              <div className="p-4 border-b border-gray-200 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h1 className="text-xl font-heading">{paper.course_code} - {paper.course_title}</h1>
                  <p className="text-gray-600 mt-1">{paper.year} • {paper.exam_type} {paper.has_solutions ? '• With Solutions' : ''}</p>
                </div>
                <div className="flex items-center gap-2">
                  <span className={`badge ${examTypeColors[paper.exam_type] || 'badge-gray'}`}>
                    {paper.exam_type}
                  </span>
                  {paper.status !== 'published' && (
                    <span className="badge badge-amber">
                      {paper.status.charAt(0).toUpperCase() + paper.status.slice(1)}
                    </span>
                  )}
                </div>
              </div>

              <div style={{ height: viewUrl ? '75vh' : 'auto', minHeight: '400px', background: '#f5f5f5', position: 'relative' }}>
                {viewUrl ? (
                  <iframe
                    src={viewUrl}
                    title={`${paper.course_code} ${paper.year} ${paper.exam_type} paper`}
                    style={{ width: '100%', height: '100%', border: 'none', display: 'block' }}
                  />
                ) : (
                  <div className="flex flex-col items-center justify-center h-full text-center p-4">
                    <svg width="64" height="64" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" className="text-gray-300 mb-4">
                      <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                      <polyline points="14 2 14 8 20 8" />
                      <line x1="16" y1="13" x2="8" y2="13" />
                      <line x1="16" y1="17" x2="8" y2="17" />
                      <polyline points="10 9 9 9 8 9" />
                    </svg>
                    <p className="text-gray-600 mb-4">PDF Preview</p>
                    <button onClick={loadViewUrl} className="btn btn-primary" disabled={viewUrl !== null}>
                      Load Preview
                    </button>
                    <p className="text-xs text-gray-500 mt-2">Click to generate a secure view link (expires in 1 hour)</p>
                  </div>
                )}
              </div>
            </div>

            {/* Details */}
            <div className="card">
              <div className="p-6">
                <h2 className="text-lg font-heading mb-4">Details</h2>
                <dl className="grid grid-2 gap-4">
                  <div>
                    <dt className="text-sm text-gray-500">Department</dt>
                    <dd className="font-medium">
                      <Link to={`/browse?departmentId=${paper.department_id}`} className="hover:text-amber">
                        {paper.department_name} ({paper.department_code})
                      </Link>
                    </dd>
                  </div>
                  <div>
                    <dt className="text-sm text-gray-500">Course</dt>
                    <dd className="font-medium">
                      <Link to={`/courses/${paper.course_code_normalized}`} className="hover:text-amber">
                        {paper.course_code} - {paper.course_title}
                      </Link>
                    </dd>
                  </div>
                  <div>
                    <dt className="text-sm text-gray-500">Year</dt>
                    <dd className="font-medium">{paper.year}</dd>
                  </div>
                  <div>
                    <dt className="text-sm text-gray-500">Exam Type</dt>
                    <dd className="font-medium">{paper.exam_type}</dd>
                  </div>
                  <div>
                    <dt className="text-sm text-gray-500">Solutions</dt>
                    <dd className="font-medium">{paper.has_solutions ? 'Yes' : 'No'}</dd>
                  </div>
                  <div>
                    <dt className="text-sm text-gray-500">Status</dt>
                    <dd className="font-medium">
                      <span className={`badge ${paper.status === 'published' ? 'badge-green' : paper.status === 'flagged' ? 'badge-amber' : 'badge-red'}`}>
                        {paper.status.charAt(0).toUpperCase() + paper.status.slice(1)}
                      </span>
                    </dd>
                  </div>
                  <div>
                    <dt className="text-sm text-gray-500">Uploaded by</dt>
                    <dd className="font-medium">{paper.uploader_name}</dd>
                  </div>
                  <div>
                    <dt className="text-sm text-gray-500">Uploaded on</dt>
                    <dd className="font-medium">{format(new Date(paper.created_at), 'MMMM d, yyyy')}</dd>
                  </div>
                  <div>
                    <dt className="text-sm text-gray-500">Downloads</dt>
                    <dd className="font-medium">{paper.download_count.toLocaleString()}</dd>
                  </div>
                  <div>
                    <dt className="text-sm text-gray-500">Upvotes</dt>
                    <dd className="font-medium">{paper.upvote_count.toLocaleString()}</dd>
                  </div>
                </dl>
              </div>
            </div>
          </div>

          {/* Sidebar Actions */}
          <div>
            <div className="card p-4 sticky top-24" style={{ top: 'calc(var(--header-height) + 1.5rem)' }}>
              <div className="space-y-3">
                <button
                  onClick={handleDownload}
                  disabled={downloading}
                  className="btn btn-primary btn-block btn-lg"
                >
                  {downloading ? (
                    <>
                      <div className="spinner" style={{ width: 20, height: 20 }} />
                      Preparing...
                    </>
                  ) : (
                    <>
                      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                        <polyline points="7 10 12 15 17 10" />
                        <line x1="12" y1="15" x2="12" y2="3" />
                      </svg>
                      Download PDF
                    </>
                  )}
                </button>

                <button
                  onClick={loadViewUrl}
                  disabled={viewUrl !== null}
                  className="btn btn-outline btn-block"
                >
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
                    <circle cx="12" cy="12" r="3" />
                  </svg>
                  {viewUrl ? 'Preview Loaded' : 'Open Preview'}
                </button>

                {isAuthenticated && paper.status === 'published' && (
                  <>
                    <div className="divider" />
                    <button
                      onClick={handleVote}
                      disabled={voting}
                      className={`btn btn-block ${paper.hasVoted ? 'btn-secondary' : 'btn-outline'}`}
                    >
                      <svg width="20" height="20" viewBox="0 0 24 24" fill={paper.hasVoted ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="2">
                        <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
                      </svg>
                      <span>{paper.hasVoted ? 'Upvoted' : 'Upvote'} ({paper.upvote_count})</span>
                    </button>

                    <button
                      onClick={() => setShowReportModal(true)}
                      disabled={reporting || paper.hasReported}
                      className="btn btn-outline btn-block"
                    >
                      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <circle cx="12" cy="12" r="10" />
                        <line x1="12" y1="8" x2="12" y2="12" />
                        <line x1="12" y1="16" x2="12.01" y2="16" />
                      </svg>
                      {paper.hasReported ? 'Reported' : 'Report Paper'}
                    </button>
                  </>
                )}

                {canModerate && paper.status === 'published' && (
                  <>
                    <div className="divider" />
                    <button
                      onClick={() => setShowDeleteModal(true)}
                      disabled={deleting}
                      className="btn btn-outline btn-danger btn-block"
                    >
                      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <polyline points="3 6 5 6 21 6" />
                        <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
                      </svg>
                      Delete Paper
                    </button>
                  </>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Report Modal */}
        <Modal
          isOpen={showReportModal}
          onClose={() => setShowReportModal(false)}
          title="Report Paper"
          size="sm"
        >
          <div className="space-y-4">
            <p className="text-gray-600">
              Help us keep ExamBank clean. Reports are reviewed by moderators.
              Papers with 3+ unresolved reports are automatically flagged.
            </p>
            <div>
              <label htmlFor="report-reason" className="form-label">Reason</label>
              <textarea
                id="report-reason"
                value={reportReason}
                onChange={(e) => setReportReason(e.target.value)}
                placeholder="Explain why this paper should be reviewed (e.g., wrong exam, copyright violation, inappropriate content)..."
                rows={4}
                className="form-input"
                maxLength={500}
              />
              <p className="text-xs text-gray-500 mt-1">{reportReason.length}/500 characters</p>
            </div>
            <div className="modal-footer">
              <button onClick={() => setShowReportModal(false)} className="btn btn-outline" disabled={reporting}>
                Cancel
              </button>
              <button onClick={handleReport} className="btn btn-primary" disabled={reporting || !reportReason.trim()}>
                {reporting ? 'Submitting...' : 'Submit Report'}
              </button>
            </div>
          </div>
        </Modal>

        {/* Delete Confirm Modal */}
        <ConfirmModal
          isOpen={showDeleteModal}
          onClose={() => setShowDeleteModal(false)}
          onConfirm={handleDelete}
          title="Delete Paper"
          message="Are you sure you want to delete this paper? This action cannot be undone. The file will be permanently removed from storage."
          confirmText="Delete Permanently"
          variant="danger"
          loading={deleting}
        />
      </div>
    </main>
  );
}