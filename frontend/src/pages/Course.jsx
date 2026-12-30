// Course page
import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { coursesApi } from '../api/courses';
import { papersApi } from '../api/papers';
import { statsApi } from '../api/stats';
import { useToast } from '../components/Toast';
import { PaperCard } from '../components/PaperCard';
import { SkeletonPaperGrid } from '../components/Skeleton';
import { format } from 'date-fns';

export function Course() {
  const { code } = useParams();
  const { toast } = useToast();

  const [course, setCourse] = useState(null);
  const [papers, setPapers] = useState([]);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [papersLoading, setPapersLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('papers');
  const [pagination, setPagination] = useState({ page: 1, limit: 20, total: 0, totalPages: 0 });
  const [filters, setFilters] = useState({
    year: '',
    examType: '',
    hasSolutions: false,
    sort: 'newest',
  });

  useEffect(() => {
    const loadData = async () => {
      try {
        const [courseRes, statsRes] = await Promise.all([
          coursesApi.getByCode(code),
          statsApi.getCourse(code), // We'll need to get course ID first
        ]);
        setCourse(courseRes.data.course);
        // Stats will be loaded after we have course ID
      } catch (err) {
        if (err.response?.status === 404) {
          toast.error('Course not found');
        } else {
          toast.error('Failed to load course');
        }
      } finally {
        setLoading(false);
      }
    };
    loadData();
  }, [code, toast]);

  // Load papers when course is available
  useEffect(() => {
    if (!course) return;
    const loadPapers = async () => {
      setPapersLoading(true);
      try {
        const params = {
          courseId: course.id,
          ...filters,
          page: pagination.page,
          limit: pagination.limit,
        };
        Object.keys(params).forEach(key => params[key] === '' && delete params[key]);
        const res = await papersApi.getAll(params);
        setPapers(res.data.data);
        setPagination(res.data.pagination);
      } catch (err) {
        toast.error('Failed to load papers');
      } finally {
        setPapersLoading(false);
      }
    };
    loadPapers();
  }, [course, filters, pagination.page, pagination.limit, toast]);

  const handleFilterChange = (key, value) => {
    setFilters(prev => ({ ...prev, [key]: value, page: 1 }));
    setPagination(prev => ({ ...prev, page: 1 }));
  };

  const handlePageChange = (page) => {
    setPagination(prev => ({ ...prev, page }));
  };

  if (loading) {
    return (
      <main className="main-content">
        <div className="container">
          <div className="skeleton" style={{ height: '1.25rem', width: '40%', marginBottom: '1rem' }} />
          <div className="skeleton" style={{ height: '2rem', width: '65%', marginBottom: '1.5rem' }} />
          <SkeletonPaperGrid count={4} />
        </div>
      </main>
    );
  }

  if (!course) return null;

  const examTypeColors = {
    CAT: 'badge-amber',
    Main: 'badge-ink',
    Supplementary: 'badge-green',
    Other: 'badge-gray',
  };

  return (
    <main className="main-content">
      <div className="container">
        {/* Header */}
        <nav className="mb-6" aria-label="Breadcrumb">
          <ol className="flex items-center gap-2 text-sm text-gray-600">
            <li><Link to="/" className="hover:text-ink">Home</Link></li>
            <li>/</li>
            <li><Link to="/browse" className="hover:text-ink">Browse</Link></li>
            <li>/</li>
            <li className="text-ink truncate max-w-xs" aria-current="page">
              {course.department_code} • {course.code}
            </li>
          </ol>
        </nav>

        <div className="mb-8">
          <div className="flex items-start justify-between gap-4 flex-wrap">
            <div>
              <p className="text-sm font-medium text-amber uppercase tracking-wide mb-1">
                {course.department_name} ({course.department_code})
              </p>
              <h1 className="text-3xl font-heading">{course.code} - {course.title}</h1>
              <p className="text-gray-600 mt-2">
                {course.paperCounts?.published_count || 0} papers available
              </p>
            </div>
            <Link to="/upload" className="btn btn-primary">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                <polyline points="17 8 12 3 7 8" />
                <line x1="12" y1="3" x2="12" y2="15" />
              </svg>
              Upload Paper
            </Link>
          </div>
        </div>

        {/* Tabs */}
        <div className="card">
          <div className="border-b border-gray-200">
            <nav className="flex gap-1 p-1" role="tablist">
              <button
                role="tab"
                aria-selected={activeTab === 'papers'}
                onClick={() => setActiveTab('papers')}
                className={`flex-1 py-2 px-4 rounded-md text-sm font-medium transition-colors ${
                  activeTab === 'papers' ? 'bg-ink text-paper' : 'text-gray-600 hover:bg-gray-100'
                }`}
              >
                Papers
              </button>
              <button
                role="tab"
                aria-selected={activeTab === 'stats'}
                onClick={() => setActiveTab('stats')}
                className={`flex-1 py-2 px-4 rounded-md text-sm font-medium transition-colors ${
                  activeTab === 'stats' ? 'bg-ink text-paper' : 'text-gray-600 hover:bg-gray-100'
                }`}
              >
                Statistics
              </button>
              <button
                role="tab"
                aria-selected={activeTab === 'requests'}
                onClick={() => setActiveTab('requests')}
                className={`flex-1 py-2 px-4 rounded-md text-sm font-medium transition-colors ${
                  activeTab === 'requests' ? 'bg-ink text-paper' : 'text-gray-600 hover:bg-gray-100'
                }`}
              >
                Requests
              </button>
            </nav>
          </div>

          <div className="p-4">
            {/* Papers Tab */}
            {activeTab === 'papers' && (
              <>
                {/* Filters */}
                <div className="grid grid-2 md:grid-5 gap-4 mb-6 p-4 bg-gray-50 rounded-lg">
                  <div>
                    <label htmlFor="course-year" className="form-label">Year</label>
                    <select
                      id="course-year"
                      value={filters.year}
                      onChange={(e) => handleFilterChange('year', e.target.value)}
                      className="form-input"
                    >
                      <option value="">All Years</option>
                      {Array.from({ length: new Date().getFullYear() - 2000 + 2 }, (_, i) => 2000 + i).reverse().map(y => (
                        <option key={y} value={y}>{y}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label htmlFor="course-examType" className="form-label">Exam Type</label>
                    <select
                      id="course-examType"
                      value={filters.examType}
                      onChange={(e) => handleFilterChange('examType', e.target.value)}
                      className="form-input"
                    >
                      <option value="">All Types</option>
                      <option value="CAT">CAT</option>
                      <option value="Main">Main</option>
                      <option value="Supplementary">Supplementary</option>
                      <option value="Other">Other</option>
                    </select>
                  </div>
                  <div>
                    <label htmlFor="course-sort" className="form-label">Sort By</label>
                    <select
                      id="course-sort"
                      value={filters.sort}
                      onChange={(e) => handleFilterChange('sort', e.target.value)}
                      className="form-input"
                    >
                      <option value="newest">Newest First</option>
                      <option value="oldest">Oldest First</option>
                      <option value="most_downloaded">Most Downloaded</option>
                      <option value="most_upvoted">Most Upvoted</option>
                    </select>
                  </div>
                  <div className="flex items-end">
                    <label className="flex items-center gap-2 cursor-pointer w-full">
                      <input
                        type="checkbox"
                        checked={filters.hasSolutions}
                        onChange={(e) => handleFilterChange('hasSolutions', e.target.checked)}
                        className="w-4 h-4 text-amber border-gray-300 rounded focus:ring-amber"
                      />
                      <span className="text-sm">Has Solutions</span>
                    </label>
                  </div>
                </div>

                {/* Papers Grid */}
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
                    <p className="text-gray-600 mb-4">No papers found for this course</p>
                    <Link to="/upload" className="btn btn-primary">Be the first to upload!</Link>
                  </div>
                ) : (
                  <>
                    <div className="grid grid-2 md:grid-3 gap-4 mb-4">
                      {papers.map(paper => (
                        <PaperCard
                          key={paper.id}
                          paper={paper}
                          onVote={() => {}}
                          onReport={() => {}}
                          hasVoted={false}
                          hasReported={false}
                          isOwner={false}
                          onDelete={() => {}}
                        />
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
                          Next
                        </button>
                      </nav>
                    )}
                  </>
                )}
              </>
            )}

            {/* Stats Tab */}
            {activeTab === 'stats' && (
              <div className="space-y-6">
                <div className="grid grid-2 md:grid-4 gap-4">
                  <div className="card p-6 text-center">
                    <p className="text-3xl font-heading font-bold text-ink">{course.paperCounts?.published_count || 0}</p>
                    <p className="text-gray-600">Published Papers</p>
                  </div>
                  <div className="card p-6 text-center">
                    <p className="text-3xl font-heading font-bold text-amber">{course.paperCounts?.flagged_count || 0}</p>
                    <p className="text-gray-600">Flagged</p>
                  </div>
                  <div className="card p-6 text-center">
                    <p className="text-3xl font-heading font-bold text-red">{course.paperCounts?.removed_count || 0}</p>
                    <p className="text-gray-600">Removed</p>
                  </div>
                  <div className="card p-6 text-center">
                    <p className="text-3xl font-heading font-bold text-ink">
                      {((course.paperCounts?.published_count || 0) + (course.paperCounts?.flagged_count || 0) + (course.paperCounts?.removed_count || 0))}
                    </p>
                    <p className="text-gray-600">Total</p>
                  </div>
                </div>

                {/* Year distribution */}
                <div className="card p-6">
                  <h3 className="text-lg font-heading mb-4">Papers by Year</h3>
                  <div className="flex flex-wrap gap-2">
                    {Array.from({ length: new Date().getFullYear() - 2000 + 2 }, (_, i) => 2000 + i).reverse().map(year => (
                      <Link
                        key={year}
                        to={`/courses/${course.code_normalized}?year=${year}`}
                        className={`px-3 py-1 rounded-md text-sm font-medium transition-colors ${
                          filters.year === year.toString() ? 'bg-ink text-paper' : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                        }`}
                      >
                        {year}
                      </Link>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* Requests Tab */}
            {activeTab === 'requests' && (
              <div>
                <p className="text-gray-600 mb-4">
                  Looking for a specific paper? <Link to="/requests" className="text-amber hover:underline">Create a request</Link> and the community will help find it.
                </p>
                <div className="text-center py-8">
                  <svg width="64" height="64" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" className="mx-auto text-gray-300 mb-4">
                    <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                    <polyline points="14 2 14 8 20 8" />
                    <line x1="16" y1="13" x2="8" y2="13" />
                    <line x1="16" y1="17" x2="8" y2="17" />
                  </svg>
                  <h3 className="text-lg font-medium text-ink mb-2">No requests for this course yet</h3>
                  <p className="text-gray-600 mb-4">Be the first to request a paper!</p>
                  <Link to="/requests" className="btn btn-primary">Create Request</Link>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </main>
  );
}