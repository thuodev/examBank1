// Profile page
import React, { useState, useEffect } from 'react';
import { Link, useParams } from 'react-router-dom';
import { profileApi } from '../api/profile';
import { userModel } from '../api/user';
import { departmentsApi } from '../api/departments';
import { useToast } from '../components/Toast';
import { useAuth } from '../context/AuthContext';
import { Modal, ConfirmModal } from '../components/Modal';
import { SkeletonDetail } from '../components/Skeleton';
import { PasswordInput } from '../components/PasswordInput';
import { format } from 'date-fns';

export function Profile() {
  const { id } = useParams();
  const { toast } = useToast();
  const { user: currentUser, updateUser, isAuthenticated } = useAuth();

  const isOwnProfile = !id || (currentUser && currentUser.id === id);
  const [profileUser, setProfileUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('papers');
  const [papers, setPapers] = useState([]);
  const [requests, setRequests] = useState([]);
  const [reports, setReports] = useState([]);
  const [papersLoading, setPapersLoading] = useState(false);
  const [requestsLoading, setRequestsLoading] = useState(false);
  const [reportsLoading, setReportsLoading] = useState(false);
  const [pagination, setPagination] = useState({ papers: { page: 1 }, requests: { page: 1 } });

  // Edit profile state
  const [editing, setEditing] = useState(false);
  const [editForm, setEditForm] = useState({
    displayName: '',
    departmentId: '',
    currentPassword: '',
    newPassword: '',
  });
  const [departments, setDepartments] = useState([]);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const loadData = async () => {
      try {
        if (isOwnProfile) {
          // Load current user's profile
          const res = await profileApi.get();
          setProfileUser(res.data.user);
          setEditForm(prev => ({
            ...prev,
            displayName: res.data.user.displayName,
            departmentId: res.data.user.departmentId || '',
          }));
        } else {
          // Load other user's profile
          const res = await userModel.getById(id);
          if (res) setProfileUser(res);
        }
      } catch (err) {
        toast.error('Failed to load profile');
      } finally {
        setLoading(false);
      }
    };
    loadData();
  }, [id, isOwnProfile, toast]);

  useEffect(() => {
    departmentsApi.getAll().then(res => setDepartments(res.data.departments)).catch(() => {});
  }, []);

  const loadPapers = async () => {
    setPapersLoading(true);
    try {
      const userId = profileUser?.id || currentUser?.id;
      const res = await profileApi.getMyPapers({ page: pagination.papers.page, limit: 10 });
      setPapers(res.data.data);
      setPagination(prev => ({ ...prev, papers: res.data.pagination }));
    } catch (err) {
      toast.error('Failed to load papers');
    } finally {
      setPapersLoading(false);
    }
  };

  const loadRequests = async () => {
    setRequestsLoading(true);
    try {
      const res = await profileApi.getMyRequests({ page: pagination.requests.page, limit: 10 });
      setRequests(res.data.data);
      setPagination(prev => ({ ...prev, requests: res.data.pagination }));
    } catch (err) {
      toast.error('Failed to load requests');
    } finally {
      setRequestsLoading(false);
    }
  };

  const loadReports = async () => {
    setReportsLoading(true);
    try {
      const res = await profileApi.getMyReports();
      setReports(res.data.reports);
    } catch (err) {
      toast.error('Failed to load reports');
    } finally {
      setReportsLoading(false);
    }
  };

  useEffect(() => {
    if (activeTab === 'papers') loadPapers();
    else if (activeTab === 'requests') loadRequests();
    else if (activeTab === 'reports') loadReports();
  }, [activeTab, pagination.papers.page, pagination.requests.page]);

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const data = {
        displayName: editForm.displayName.trim(),
        departmentId: editForm.departmentId || undefined,
      };
      if (editForm.currentPassword && editForm.newPassword) {
        data.currentPassword = editForm.currentPassword;
        data.newPassword = editForm.newPassword;
      }
      const res = await profileApi.update(data);
      updateUser(res.data.user);
      setProfileUser(prev => prev ? { ...prev, ...res.data.user } : null);
      setEditing(false);
      setEditForm(prev => ({ ...prev, currentPassword: '', newPassword: '' }));
      toast.success('Profile updated');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update profile');
    } finally {
      setSaving(false);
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

  if (!profileUser) {
    return (
      <main className="main-content">
        <div className="container text-center py-12">
          <h2 className="text-xl font-heading mb-2">User not found</h2>
          <Link to="/" className="btn btn-primary">Go Home</Link>
        </div>
      </main>
    );
  }

  const tabs = [
    { id: 'papers', label: 'Papers', count: profileUser.uploads || 0 },
    { id: 'requests', label: 'Requests', count: 0 },
    { id: 'reports', label: 'Reports', count: 0 },
  ];

  return (
    <main className="main-content">
      <div className="container">
        {/* Profile Header */}
        <div className="card mb-6">
          <div className="p-6">
            <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-6">
              <div className="flex items-center gap-4">
                <div className="w-20 h-20 rounded-full bg-amber-lighter flex items-center justify-center">
                  <span className="text-2xl font-heading font-bold text-ink">
                    {profileUser.displayName.charAt(0).toUpperCase()}
                  </span>
                </div>
                <div>
                  <h1 className="text-2xl font-heading">{profileUser.displayName}</h1>
                  <div className="flex items-center gap-3 mt-1 text-gray-600">
                    {profileUser.departmentId && (
                      <>
                        <span>@</span>
                        <span className="font-medium">{profileUser.department_code || 'Unknown'}</span>
                      </>
                    )}
                    <span>•</span>
                    <span>Joined {format(new Date(profileUser.createdAt), 'MMMM yyyy')}</span>
                    {profileUser.role !== 'student' && (
                      <span className="badge badge-ink">{profileUser.role}</span>
                    )}
                  </div>
                </div>
              </div>

              {isOwnProfile && (
                <div className="flex items-center gap-3">
                  {editing ? (
                    <>
                      <button onClick={() => { setEditing(false); setEditForm(prev => ({ ...prev, displayName: profileUser.displayName, departmentId: profileUser.departmentId || '', currentPassword: '', newPassword: '' })) }} className="btn btn-outline">Cancel</button>
                      <button onClick={() => setEditing(true)} className="btn btn-primary">Edit</button>
                    </>
                  ) : (
                    <button onClick={() => setEditing(true)} className="btn btn-primary">Edit Profile</button>
                  )}
                </div>
              )}
            </div>

            {/* Stats */}
            <div className="grid grid-3 mt-6 pt-6 border-t border-gray-200">
              <div className="text-center">
                <p className="text-2xl font-heading font-bold text-ink">{profileUser.uploads || 0}</p>
                <p className="text-sm text-gray-600">Papers</p>
              </div>
              <div className="text-center border-x border-gray-200">
                <p className="text-2xl font-heading font-bold text-amber">{profileUser.totalUpvotes || 0}</p>
                <p className="text-sm text-gray-600">Upvotes</p>
              </div>
              <div className="text-center">
                <p className="text-2xl font-heading font-bold text-ink">{profileUser.totalDownloads || 0}</p>
                <p className="text-sm text-gray-600">Downloads</p>
              </div>
            </div>
          </div>
        </div>

        {/* Edit Profile Modal */}
        {editing && (
          <Modal
            isOpen={editing}
            onClose={() => { setEditing(false); setEditForm(prev => ({ ...prev, displayName: profileUser.displayName, departmentId: profileUser.departmentId || '', currentPassword: '', newPassword: '' })) }}
            title="Edit Profile"
            size="md"
          >
            <form onSubmit={handleSaveProfile}>
              <div className="space-y-4">
                <div>
                  <label htmlFor="edit-displayName" className="form-label">Display Name</label>
                  <input
                    id="edit-displayName"
                    type="text"
                    value={editForm.displayName}
                    onChange={(e) => setEditForm(prev => ({ ...prev, displayName: e.target.value }))}
                    className="form-input"
                    required
                  />
                </div>

                <div>
                  <label htmlFor="edit-departmentId" className="form-label">Department</label>
                  <select
                    id="edit-departmentId"
                    value={editForm.departmentId}
                    onChange={(e) => setEditForm(prev => ({ ...prev, departmentId: e.target.value }))}
                    className="form-input"
                  >
                    <option value="">Select Department</option>
                    {departments.map(d => (
                      <option key={d.id} value={d.id}>{d.name} ({d.code})</option>
                    ))}
                  </select>
                </div>

                <div className="divider" />

                <div>
                  <label htmlFor="edit-currentPassword" className="form-label">Current Password (leave blank to keep)</label>
                  <PasswordInput
                    id="edit-currentPassword"
                    value={editForm.currentPassword}
                    onChange={(e) => setEditForm(prev => ({ ...prev, currentPassword: e.target.value }))}
                    className="form-input"
                    autoComplete="current-password"
                  />
                </div>

                <div>
                  <label htmlFor="edit-newPassword" className="form-label">New Password</label>
                  <PasswordInput
                    id="edit-newPassword"
                    value={editForm.newPassword}
                    onChange={(e) => setEditForm(prev => ({ ...prev, newPassword: e.target.value }))}
                    className="form-input"
                    autoComplete="new-password"
                    minLength={8}
                  />
                  <p className="help-text">Min 8 chars, with uppercase, lowercase, and number</p>
                </div>

                <div className="modal-footer">
                  <button type="button" onClick={() => { setEditing(false); setEditForm(prev => ({ ...prev, displayName: profileUser.displayName, departmentId: profileUser.departmentId || '', currentPassword: '', newPassword: '' })) }} className="btn btn-outline" disabled={saving}>
                    Cancel
                  </button>
                  <button type="submit" className="btn btn-primary" disabled={saving}>
                    {saving ? 'Saving...' : 'Save Changes'}
                  </button>
                </div>
              </div>
            </form>
          </Modal>
        )}

        {/* Tabs */}
        <div className="card">
          <div className="border-b border-gray-200">
            <nav className="flex gap-1 p-1" role="tablist">
              {tabs.map(tab => (
                <button
                  key={tab.id}
                  role="tab"
                  aria-selected={activeTab === tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`flex-1 py-2 px-4 rounded-md text-sm font-medium transition-colors ${
                    activeTab === tab.id
                      ? 'bg-ink text-paper'
                      : 'text-gray-600 hover:bg-gray-100'
                  }`}
                >
                  {tab.label} {tab.count > 0 && <span className="ml-1 text-xs opacity-80">({tab.count})</span>}
                </button>
              ))}
            </nav>
          </div>

          <div className="p-4">
            {/* Papers Tab */}
            {activeTab === 'papers' && (
              <div>
                {papersLoading ? (
                  <div className="grid grid-2 md:grid-3 gap-4">
                    {[...Array(6)].map((_, i) => (
                      <div key={i} className="card p-4 animate-pulse">
                        <div className="h-4 bg-gray-200 rounded w-3/4 mb-2" />
                        <div className="h-3 bg-gray-200 rounded w-1/2" />
                      </div>
                    ))}
                  </div>
                ) : papers.length === 0 ? (
                  <div className="text-center py-12">
                    <p className="text-gray-600 mb-4">No papers uploaded yet</p>
                    {isOwnProfile && <Link to="/upload" className="btn btn-primary">Upload Your First Paper</Link>}
                  </div>
                ) : (
                  <>
                    <div className="grid grid-2 md:grid-3 gap-4 mb-4">
                      {papers.map(paper => (
                        <article key={paper.id} className="card p-3">
                          <Link to={`/papers/${paper.id}`} className="block">
                            <p className="text-xs font-medium text-amber mb-1">{paper.course_code} • {paper.year}</p>
                            <h4 className="font-medium text-ink line-clamp-1 mb-1">{paper.course_title}</h4>
                            <p className="text-xs text-gray-500">{paper.exam_type} • {paper.upvote_count} upvotes</p>
                          </Link>
                        </article>
                      ))}
                    </div>
                    {pagination.papers.totalPages > 1 && (
                      <nav className="flex justify-center gap-2">
                        <button
                          onClick={() => setPagination(p => ({ ...p, papers: { ...p.papers, page: p.papers.page - 1 } }))}
                          disabled={pagination.papers.page === 1}
                          className="btn btn-outline btn-sm"
                        >
                          Previous
                        </button>
                        <span className="flex items-center text-sm text-gray-600">
                          Page {pagination.papers.page} of {pagination.papers.totalPages}
                        </span>
                        <button
                          onClick={() => setPagination(p => ({ ...p, papers: { ...p.papers, page: p.papers.page + 1 } }))}
                          disabled={pagination.papers.page === pagination.papers.totalPages}
                          className="btn btn-outline btn-sm"
                        >
                          Next
                        </button>
                      </nav>
                    )}
                  </>
                )}
              </div>
            )}

            {/* Requests Tab */}
            {activeTab === 'requests' && (
              <div>
                {requestsLoading ? (
                  <div className="space-y-3">
                    {[...Array(5)].map((_, i) => (
                      <div key={i} className="card p-3 animate-pulse">
                        <div className="h-4 bg-gray-200 rounded w-1/3" />
                      </div>
                    ))}
                  </div>
                ) : requests.length === 0 ? (
                  <div className="text-center py-12">
                    <p className="text-gray-600 mb-4">No requests made yet</p>
                    {isOwnProfile && <Link to="/requests" className="btn btn-primary">Browse Wanted Papers</Link>}
                  </div>
                ) : (
                  <>
                    <div className="space-y-3 mb-4">
                      {requests.map(request => (
                        <article key={request.id} className="card p-3">
                          <Link to={`/requests/${request.id}`} className="block">
                            <div className="flex items-center justify-between">
                              <div>
                                <p className="font-medium text-ink">{request.course_code} - {request.course_title}</p>
                                <p className="text-sm text-gray-600">{request.year} • {request.exam_type}</p>
                              </div>
                              <span className="badge badge-green">{request.upvote_count} votes</span>
                            </div>
                          </Link>
                        </article>
                      ))}
                    </div>
                    {pagination.requests.totalPages > 1 && (
                      <nav className="flex justify-center gap-2">
                        <button
                          onClick={() => setPagination(p => ({ ...p, requests: { ...p.requests, page: p.requests.page - 1 } }))}
                          disabled={pagination.requests.page === 1}
                          className="btn btn-outline btn-sm"
                        >
                          Previous
                        </button>
                        <span className="flex items-center text-sm text-gray-600">
                          Page {pagination.requests.page} of {pagination.requests.totalPages}
                        </span>
                        <button
                          onClick={() => setPagination(p => ({ ...p, requests: { ...p.requests, page: p.requests.page + 1 } }))}
                          disabled={pagination.requests.page === pagination.requests.totalPages}
                          className="btn btn-outline btn-sm"
                        >
                          Next
                        </button>
                      </nav>
                    )}
                  </>
                )}
              </div>
            )}

            {/* Reports Tab */}
            {activeTab === 'reports' && (
              <div>
                {reportsLoading ? (
                  <div className="space-y-3">
                    {[...Array(5)].map((_, i) => (
                      <div key={i} className="card p-3 animate-pulse">
                        <div className="h-4 bg-gray-200 rounded w-1/2" />
                      </div>
                    ))}
                  </div>
                ) : reports.length === 0 ? (
                  <div className="text-center py-12">
                    <p className="text-gray-600">No reports submitted</p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {reports.map(report => (
                      <article key={report.id} className="card p-4">
                        <div className="flex items-start justify-between gap-4">
                          <div className="flex-1">
                            <div className="flex items-center gap-2 mb-1">
                              <Link to={`/papers/${report.paper_id}`} className="font-medium text-ink hover:text-amber">
                                {report.course_code} {report.year} {report.exam_type}
                              </Link>
                              <span className={`badge ${report.resolved ? 'badge-green' : 'badge-amber'}`}>
                                {report.resolved ? 'Resolved' : 'Pending'}
                              </span>
                            </div>
                            <p className="text-gray-600 text-sm">{report.reason}</p>
                            <p className="text-xs text-gray-500 mt-1">{format(new Date(report.created_at), 'MMM d, yyyy')}</p>
                          </div>
                        </div>
                      </article>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </main>
  );
}