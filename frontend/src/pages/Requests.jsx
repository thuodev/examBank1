// Requests page (Wanted Papers)
import React, { useState, useEffect, useCallback } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { requestsApi } from '../api/requests';
import { coursesApi } from '../api/courses';
import { departmentsApi } from '../api/departments';
import { useToast } from '../components/Toast';
import { useAuth } from '../context/AuthContext';
import { Modal, ConfirmModal } from '../components/Modal';
import { SkeletonList } from '../components/Skeleton';
import { format } from 'date-fns';

export function Requests() {
  const [searchParams, setSearchParams] = useSearchParams();
  const { toast } = useToast();
  const { user, isAuthenticated } = useAuth();

  const [requests, setRequests] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, limit: 20, total: 0, totalPages: 0 });
  const [loading, setLoading] = useState(true);
  const [courses, setCourses] = useState([]);
  const [loadingCourses, setLoadingCourses] = useState(false);
  const [departments, setDepartments] = useState([]);
  const [filters, setFilters] = useState({
    courseId: '',
    status: 'open',
    sort: 'newest',
  });
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [creating, setCreating] = useState(false);
  const [voting, setVoting] = useState(new Set());
  const [formData, setFormData] = useState({
    departmentId: '',
    courseId: '',
    year: new Date().getFullYear(),
    examType: 'Main',
  });

  // Load departments
  useEffect(() => {
    departmentsApi.getAll().then(res => setDepartments(res.data.departments)).catch(() => {});
  }, []);

  // Load courses when department changes
  useEffect(() => {
    if (!formData.departmentId) {
      setCourses([]);
      setFormData(prev => ({ ...prev, courseId: '' }));
      return;
    }
    let active = true;
    setLoadingCourses(true);
    coursesApi.getAll({ departmentId: formData.departmentId, limit: 200 })
      .then(res => {
        if (active) setCourses(res.data.data);
      })
      .catch(() => {
        if (active) toast.error('Failed to load courses');
      })
      .finally(() => {
        if (active) setLoadingCourses(false);
      });
    return () => { active = false; };
  }, [formData.departmentId, toast]);

  // Load requests
  const loadRequests = useCallback(async () => {
    setLoading(true);
    try {
      const params = { ...filters, page: pagination.page, limit: pagination.limit };
      Object.keys(params).forEach(key => params[key] === '' && delete params[key]);
      const res = await requestsApi.getAll(params);
      setRequests(res.data.data);
      setPagination(res.data.pagination);
    } catch (err) {
      toast.error('Failed to load requests');
    } finally {
      setLoading(false);
    }
  }, [filters, pagination.page, pagination.limit, toast]);

  useEffect(() => {
    loadRequests();
  }, [loadRequests]);

  // Handle filter changes
  const handleFilterChange = (key, value) => {
    const newFilters = { ...filters, [key]: value, page: 1 };
    setFilters(newFilters);
    setPagination(prev => ({ ...prev, page: 1 }));
    const params = new URLSearchParams(searchParams);
    if (value) params.set(key, value);
    else params.delete(key);
    params.delete('page');
    setSearchParams(params, { replace: true });
  };

  const handleDepartmentChange = (departmentId) => {
    setFormData(prev => ({ ...prev, departmentId, courseId: '' }));
  };

  const handleCourseChange = (courseId) => {
    handleFilterChange('courseId', courseId);
  };

  const handleCreateRequest = async (e) => {
    e.preventDefault();
    if (!formData.courseId) {
      toast.error('Please select a course');
      return;
    }
    setCreating(true);
    try {
      await requestsApi.create({
        courseId: formData.courseId,
        year: formData.year,
        examType: formData.examType,
      });
      toast.success('Request created!');
      setShowCreateModal(false);
      setFormData({ departmentId: '', courseId: '', year: new Date().getFullYear(), examType: 'Main' });
      loadRequests();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to create request');
    } finally {
      setCreating(false);
    }
  };

  const handleVote = async (requestId) => {
    if (!isAuthenticated) {
      toast.error('Please login to vote');
      return;
    }
    if (voting.has(requestId)) return;
    setVoting(prev => new Set(prev).add(requestId));
    try {
      const request = requests.find(r => r.id === requestId);
      if (request?.hasVoted) {
        await requestsApi.unvote(requestId);
        setRequests(prev => prev.map(r => r.id === requestId ? { ...r, upvote_count: r.upvote_count - 1, hasVoted: false } : r));
        toast.success('Vote removed');
      } else {
        await requestsApi.vote(requestId);
        setRequests(prev => prev.map(r => r.id === requestId ? { ...r, upvote_count: r.upvote_count + 1, hasVoted: true } : r));
        toast.success('Thanks for voting!');
      }
    } catch (err) {
      toast.error('Failed to vote');
    } finally {
      setVoting(prev => { const n = new Set(prev); n.delete(requestId); return n; });
    }
  };

  const handlePageChange = (page) => {
    setPagination(prev => ({ ...prev, page }));
    const params = new URLSearchParams(searchParams);
    params.set('page', page);
    setSearchParams(params, { replace: true });
  };

  const statusBadges = {
    open: 'badge-green',
    fulfilled: 'badge-amber',
    closed: 'badge-gray',
  };

  const activeFilterCount = [formData.departmentId, filters.courseId, filters.status !== 'open' ? filters.status : '', filters.sort !== 'newest' ? filters.sort : ''].filter(Boolean).length;

  const filterFields = (
    <div className="grid grid-2 md:grid-4 gap-4">
      <div>
        <label htmlFor="req-department" className="form-label">Department</label>
        <select
          id="req-department"
          value={formData.departmentId || ''}
          onChange={(e) => handleDepartmentChange(e.target.value)}
          className="form-input"
        >
          <option value="">All Departments</option>
          {departments.map(d => (
            <option key={d.id} value={d.id}>{d.name} ({d.code})</option>
          ))}
        </select>
      </div>

      <div>
        <label htmlFor="req-course" className="form-label">Course</label>
        <select
          id="req-course"
          value={filters.courseId || ''}
          onChange={(e) => handleCourseChange(e.target.value)}
          className="form-input"
          disabled={courses.length === 0 && !filters.courseId}
        >
          <option value="">All Courses</option>
          {courses.map(c => (
            <option key={c.id} value={c.id}>{c.code} - {c.title}</option>
          ))}
          {filters.courseId && courses.length === 0 && (
            <option value={filters.courseId}>Loading...</option>
          )}
        </select>
      </div>

      <div>
        <label htmlFor="req-status" className="form-label">Status</label>
        <select
          id="req-status"
          value={filters.status}
          onChange={(e) => handleFilterChange('status', e.target.value)}
          className="form-input"
        >
          <option value="open">Open</option>
          <option value="fulfilled">Fulfilled</option>
          <option value="closed">Closed</option>
        </select>
      </div>

      <div>
        <label htmlFor="req-sort" className="form-label">Sort By</label>
        <select
          id="req-sort"
          value={filters.sort}
          onChange={(e) => handleFilterChange('sort', e.target.value)}
          className="form-input"
        >
          <option value="newest">Newest First</option>
          <option value="oldest">Oldest First</option>
          <option value="most_upvoted">Most Upvoted</option>
        </select>
      </div>
    </div>
  );

  return (
    <main className="main-content">
      <div className="container">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
          <div>
            <h1>Wanted Papers</h1>
            <p className="text-gray-600">
              {pagination.total} request{pagination.total !== 1 ? 's' : ''} • Help fulfill them!
            </p>
          </div>
          {isAuthenticated && (
            <button onClick={() => setShowCreateModal(true)} className="btn btn-primary">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <line x1="12" y1="5" x2="12" y2="19" />
                <line x1="5" y1="12" x2="19" y2="12" />
              </svg>
              Request Paper
            </button>
          )}
        </div>

        {/* Mobile Filter Bottom Sheet Trigger */}
        <div className="mobile-only" style={{ marginBottom: '1rem' }}>
          <button
            type="button"
            onClick={() => setFiltersOpen(true)}
            className="btn btn-outline btn-block"
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
              <line x1="4" y1="6" x2="20" y2="6" />
              <line x1="7" y1="12" x2="17" y2="12" />
              <line x1="10" y1="18" x2="14" y2="18" />
            </svg>
            Filters{activeFilterCount > 0 ? ` (${activeFilterCount})` : ''}
          </button>
        </div>

        {/* Mobile Filter Bottom Sheet */}
        <Modal
          isOpen={filtersOpen}
          onClose={() => setFiltersOpen(false)}
          title="Filter Requests"
          size="md"
        >
          {filterFields}
          <div className="modal-footer" style={{ padding: '1rem 0 0', marginTop: '1.25rem' }}>
            <button
              type="button"
              onClick={() => setFiltersOpen(false)}
              className="btn btn-primary"
            >
              Show Results
            </button>
          </div>
        </Modal>

        {/* Desktop Inline Filters */}
        <div className="card p-4 mb-6 desktop-only">
          {filterFields}
        </div>

        {/* Results */}
        {loading ? (
          <SkeletonList count={5} />
        ) : requests.length === 0 ? (
          <div className="card p-12 text-center">
            <svg width="64" height="64" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" className="mx-auto text-gray-300 mb-4">
              <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
              <polyline points="14 2 14 8 20 8" />
              <line x1="16" y1="13" x2="8" y2="13" />
              <line x1="16" y1="17" x2="8" y2="17" />
            </svg>
            <h3 className="text-lg font-medium text-ink mb-2">No requests found</h3>
            <p className="text-gray-600 mb-4">Be the first to request a paper for this course!</p>
            {isAuthenticated && (
              <button onClick={() => setShowCreateModal(true)} className="btn btn-primary">
                Create Request
              </button>
            )}
          </div>
        ) : (
          <>
            <div className="space-y-4 mb-6">
              {requests.map((request) => (
                <article key={request.id} className="card p-4">
                  <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap mb-2">
                        <Link to={`/courses/${request.course_code_normalized}`} className="text-sm font-medium text-amber hover:text-ink">
                          {request.department_code} • {request.course_code}
                        </Link>
                        <span className="text-sm text-gray-600">{request.course_title}</span>
                        <span className={`badge ${statusBadges[request.status] || 'badge-gray'}`}>
                          {request.status.charAt(0).toUpperCase() + request.status.slice(1)}
                        </span>
                      </div>
                      <p className="text-gray-600">
                        {request.year} • {request.exam_type} • Requested by {request.requester_name}
                        {request.fulfilled_paper_id && (
                          <>
                            {' • '}
                            <Link to={`/papers/${request.fulfilled_paper_id}`} className="text-amber hover:underline">
                              Fulfilled
                            </Link>
                          </>
                        )}
                      </p>
                      <p className="text-xs text-gray-500 mt-1">
                        {format(new Date(request.created_at), 'MMM d, yyyy')} • {request.upvote_count} upvotes
                      </p>
                    </div>

                    <div className="flex items-center gap-3">
                      <button
                        onClick={() => handleVote(request.id)}
                        disabled={voting.has(request.id)}
                        className={`btn btn-sm ${request.hasVoted ? 'btn-secondary' : 'btn-outline'}`}
                      >
                        <svg width="16" height="16" viewBox="0 0 24 24" fill={request.hasVoted ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="2">
                          <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
                        </svg>
                        <span>{request.upvote_count}</span>
                      </button>

                      {request.status === 'open' && (
                        <Link to="/upload" className="btn btn-primary btn-sm">
                          Fulfill
                        </Link>
                      )}
                    </div>
                  </div>
                </article>
              ))}
            </div>

            {/* Pagination */}
            {pagination.totalPages > 1 && (
              <nav className="flex items-center justify-center gap-2" aria-label="Pagination">
                <button
                  onClick={() => handlePageChange(pagination.page - 1)}
                  disabled={pagination.page === 1}
                  className="btn btn-outline btn-sm"
                >
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <polyline points="15 18 9 12 15 6" />
                  </svg>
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
                      onClick={() => handlePageChange(pageNum)}
                      className={`btn btn-sm ${pagination.page === pageNum ? 'btn-primary' : 'btn-outline'}`}
                    >
                      {pageNum}
                    </button>
                  );
                })}
                <button
                  onClick={() => handlePageChange(pagination.page + 1)}
                  disabled={pagination.page === pagination.totalPages}
                  className="btn btn-outline btn-sm"
                >
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <polyline points="9 18 15 12 9 6" />
                  </svg>
                </button>
              </nav>
            )}
          </>
        )}

        {/* Create Request Modal */}
        <Modal
          isOpen={showCreateModal}
          onClose={() => setShowCreateModal(false)}
          title="Request a Paper"
          size="md"
        >
          <form onSubmit={handleCreateRequest}>
            <div className="space-y-4">
              <p className="text-gray-600">
                Can't find a paper? Request it and the community will help fulfill it.
              </p>

              <div>
                <label htmlFor="req-dept-modal" className="form-label">Department</label>
                <select
                  id="req-dept-modal"
                  value={formData.departmentId || ''}
                  onChange={(e) => handleDepartmentChange(e.target.value)}
                  className="form-input"
                >
                  <option value="">Select Department</option>
                  {departments.map(d => (
                    <option key={d.id} value={d.id}>{d.name} ({d.code})</option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="req-course-modal" className="form-label">Course *</label>
                <select
                  id="req-course-modal"
                  value={formData.courseId || ''}
                  onChange={(e) => setFormData(prev => ({ ...prev, courseId: e.target.value }))}
                  className="form-input"
                  disabled={loadingCourses || courses.length === 0}
                  required
                >
                  <option value="">Select Course</option>
                  {courses.map(c => (
                    <option key={c.id} value={c.id}>{c.code} - {c.title}</option>
                  ))}
                  {loadingCourses && <option value="" disabled>Loading...</option>}
                </select>
                <p className="help-text">Select department first to load courses</p>
              </div>

              <div className="grid md:grid-2 gap-4">
                <div>
                  <label htmlFor="req-year-modal" className="form-label">Year *</label>
                  <input
                    id="req-year-modal"
                    type="number"
                    value={formData.year}
                    onChange={(e) => setFormData(prev => ({ ...prev, year: parseInt(e.target.value) || 0 }))}
                    min={2000}
                    max={new Date().getFullYear() + 1}
                    className="form-input"
                    required
                  />
                </div>
                <div>
                  <label htmlFor="req-type-modal" className="form-label">Exam Type *</label>
                  <select
                    id="req-type-modal"
                    value={formData.examType}
                    onChange={(e) => setFormData(prev => ({ ...prev, examType: e.target.value }))}
                    className="form-input"
                    required
                  >
                    <option value="CAT">CAT</option>
                    <option value="Main">Main</option>
                    <option value="Supplementary">Supplementary</option>
                    <option value="Other">Other</option>
                  </select>
                </div>
              </div>

              <div className="modal-footer">
                <button type="button" onClick={() => setShowCreateModal(false)} className="btn btn-outline" disabled={creating}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary" disabled={creating}>
                  {creating ? 'Creating...' : 'Create Request'}
                </button>
              </div>
            </div>
          </form>
        </Modal>
      </div>
    </main>
  );
}