// Browse page
import React, { useState, useEffect, useCallback } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { papersApi } from '../api/papers';
import { coursesApi } from '../api/courses';
import { departmentsApi } from '../api/departments';
import { PaperCard } from '../components/PaperCard';
import { SkeletonPaperGrid } from '../components/Skeleton';
import { Modal } from '../components/Modal';
import { useToast } from '../components/Toast';
import { useAuth } from '../context/AuthContext';
import { format } from 'date-fns';

export function Browse() {
  const [searchParams, setSearchParams] = useSearchParams();
  const { toast } = useToast();
  const { user, isModerator } = useAuth();

  // State
  const [papers, setPapers] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, limit: 20, total: 0, totalPages: 0 });
  const [loading, setLoading] = useState(true);
  const [courses, setCourses] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [years, setYears] = useState([]);
  const [examTypes, setExamTypes] = useState([]);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [filters, setFilters] = useState({
    departmentId: '',
    courseId: '',
    year: '',
    examType: '',
    hasSolutions: false,
    search: '',
    sort: 'newest',
  });

  // Initialize filters from URL
  useEffect(() => {
    const params = {
      departmentId: searchParams.get('departmentId') || searchParams.get('department') || '',
      courseId: searchParams.get('courseId') || '',
      year: searchParams.get('year') || '',
      examType: searchParams.get('examType') || '',
      hasSolutions: searchParams.get('hasSolutions') === 'true',
      search: searchParams.get('search') || '',
      sort: searchParams.get('sort') || 'newest',
    };
    setFilters(params);
  }, [searchParams]);

  // Load metadata
  useEffect(() => {
    const loadMeta = async () => {
      try {
        const [deptsRes, yearsRes, typesRes] = await Promise.all([
          departmentsApi.getAll(),
          papersApi.getYears(),
          papersApi.getExamTypes(),
        ]);
        setDepartments(deptsRes.data.departments);
        setYears(yearsRes.data.years);
        setExamTypes(typesRes.data.examTypes);
      } catch (err) {
        console.error('Failed to load metadata:', err);
      }
    };
    loadMeta();
  }, []);

  // Load courses when department changes
  useEffect(() => {
    if (!filters.departmentId) {
      setCourses([]);
      return;
    }
    let active = true;
    coursesApi.getAll({ departmentId: filters.departmentId, limit: 200 })
      .then((res) => {
        if (active) setCourses(res.data.data);
      })
      .catch(() => {
        if (active) toast.error('Failed to load courses');
      });
    return () => { active = false; };
  }, [filters.departmentId, toast]);

  // Load papers
  const loadPapers = useCallback(async () => {
    setLoading(true);
    try {
      const params = {
        ...filters,
        page: pagination.page,
        limit: pagination.limit,
        status: isModerator ? undefined : 'published',
      };
      // Remove empty params
      Object.keys(params).forEach(key => params[key] === '' && delete params[key]);

      const res = await papersApi.getAll(params);
      setPapers(res.data.data);
      setPagination(res.data.pagination);
    } catch (err) {
      toast.error('Failed to load papers');
    } finally {
      setLoading(false);
    }
  }, [filters, pagination.page, pagination.limit, isModerator, papersApi, toast]);

  useEffect(() => {
    loadPapers();
  }, [loadPapers]);

  // Handle filter changes
  const handleFilterChange = (key, value) => {
    const newFilters = { ...filters, [key]: value, page: 1 };
    setFilters(newFilters);
    setPagination(prev => ({ ...prev, page: 1 }));

    // Update URL
    const params = new URLSearchParams(searchParams);
    if (value) params.set(key, value);
    else params.delete(key);
    params.delete('page');
    setSearchParams(params, { replace: true });
  };

  const handleDepartmentChange = (departmentId) => {
    const newFilters = { ...filters, departmentId, courseId: '' };
    setFilters(newFilters);
    setPagination(prev => ({ ...prev, page: 1 }));

    const params = new URLSearchParams(searchParams);
    params.delete('department');
    if (departmentId) params.set('departmentId', departmentId);
    else params.delete('departmentId');
    params.delete('courseId');
    params.delete('page');
    setSearchParams(params, { replace: true });
  };

  const handleCourseChange = (courseId) => {
    handleFilterChange('courseId', courseId);
  };

  const handleSearch = (e) => {
    const value = e.target.value;
    // Debounce search
    clearTimeout(window.searchTimeout);
    window.searchTimeout = setTimeout(() => {
      handleFilterChange('search', value);
    }, 300);
  };

  const handleSortChange = (sort) => {
    handleFilterChange('sort', sort);
  };

  const handlePageChange = (page) => {
    setPagination(prev => ({ ...prev, page }));
    const params = new URLSearchParams(searchParams);
    params.set('page', page);
    setSearchParams(params, { replace: true });
  };

  const clearFilters = () => {
    setFilters({
      courseId: '',
      year: '',
      examType: '',
      hasSolutions: false,
      search: '',
      sort: 'newest',
      departmentId: '',
    });
    setCourses([]);
    setSearchParams({}, { replace: true });
  };

  const hasActiveFilters = filters.courseId || filters.year || filters.examType || filters.hasSolutions || filters.search || filters.departmentId;
  const activeFilterCount = [filters.departmentId, filters.courseId, filters.year, filters.examType, filters.hasSolutions].filter(Boolean).length;

  const filterFields = (
    <div className="grid grid-2 md:grid-4 lg:grid-6 gap-4">
      {/* Department */}
      <div>
        <label htmlFor="department" className="form-label">Department</label>
        <select
          id="department"
          value={filters.departmentId || ''}
          onChange={(e) => handleDepartmentChange(e.target.value)}
          className="form-input"
        >
          <option value="">All Departments</option>
          {departments.map((d) => (
            <option key={d.id} value={d.id}>{d.name} ({d.code})</option>
          ))}
        </select>
      </div>

      {/* Course */}
      <div>
        <label htmlFor="course" className="form-label">Course</label>
        <select
          id="course"
          value={filters.courseId || ''}
          onChange={(e) => handleCourseChange(e.target.value)}
          className="form-input"
          disabled={courses.length === 0 && !filters.courseId}
        >
          <option value="">All Courses</option>
          {courses.map((c) => (
            <option key={c.id} value={c.id}>{c.code} - {c.title}</option>
          ))}
          {filters.courseId && courses.length === 0 && (
            <option value={filters.courseId}>Loading...</option>
          )}
        </select>
      </div>

      {/* Year */}
      <div>
        <label htmlFor="year" className="form-label">Year</label>
        <select
          id="year"
          value={filters.year || ''}
          onChange={(e) => handleFilterChange('year', e.target.value)}
          className="form-input"
        >
          <option value="">All Years</option>
          {years.map((y) => (
            <option key={y} value={y}>{y}</option>
          ))}
        </select>
      </div>

      {/* Exam Type */}
      <div>
        <label htmlFor="examType" className="form-label">Exam Type</label>
        <select
          id="examType"
          value={filters.examType || ''}
          onChange={(e) => handleFilterChange('examType', e.target.value)}
          className="form-input"
        >
          <option value="">All Types</option>
          {examTypes.map((t) => (
            <option key={t} value={t}>{t}</option>
          ))}
        </select>
      </div>

      {/* Solutions */}
      <div className="flex items-end">
        <label className="flex items-center gap-2 cursor-pointer" style={{ minHeight: '48px', marginBottom: 0 }}>
          <input
            type="checkbox"
            checked={filters.hasSolutions}
            onChange={(e) => handleFilterChange('hasSolutions', e.target.checked)}
            style={{ width: '20px', height: '20px', minHeight: '20px', padding: 0 }}
          />
          <span className="text-sm">Has Solutions</span>
        </label>
      </div>

      {/* Sort */}
      <div>
        <label htmlFor="sort" className="form-label">Sort By</label>
        <select
          id="sort"
          value={filters.sort}
          onChange={(e) => handleSortChange(e.target.value)}
          className="form-input"
        >
          <option value="newest">Newest First</option>
          <option value="oldest">Oldest First</option>
          <option value="most_downloaded">Most Downloaded</option>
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
            <h1>Browse Papers</h1>
            <p className="text-gray-600">
              {pagination.total} paper{pagination.total !== 1 ? 's' : ''} found
            </p>
          </div>
          {hasActiveFilters && (
            <button onClick={clearFilters} className="btn btn-ghost btn-sm desktop-only">
              Clear filters
            </button>
          )}
        </div>

        {/* Mobile Search + Filter Bottom Sheet Trigger */}
        <div className="mobile-only mobile-filter-bar">
          <div style={{ flex: 1 }}>
            <label htmlFor="search-mobile" className="visually-hidden">Search papers</label>
            <input
              id="search-mobile"
              type="search"
              placeholder="Search course, title, school..."
              value={filters.search}
              onChange={handleSearch}
            />
          </div>
          <button
            type="button"
            onClick={() => setFiltersOpen(true)}
            className="btn btn-outline"
            style={{ flexShrink: 0 }}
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
          title="Filter Papers"
          size="md"
        >
          {filterFields}
          <div className="modal-footer" style={{ padding: '1rem 0 0', marginTop: '1.25rem' }}>
            {hasActiveFilters && (
              <button
                type="button"
                onClick={() => { clearFilters(); setFiltersOpen(false); }}
                className="btn btn-outline"
              >
                Clear All
              </button>
            )}
            <button
              type="button"
              onClick={() => setFiltersOpen(false)}
              className="btn btn-primary"
            >
              Show {pagination.total} Result{pagination.total !== 1 ? 's' : ''}
            </button>
          </div>
        </Modal>

        {/* Desktop Inline Filters */}
        <div className="card p-4 mb-6 desktop-only">
          {filterFields}

          {/* Search */}
          <div className="mt-4">
            <label htmlFor="search" className="visually-hidden">Search papers</label>
            <input
              id="search"
              type="search"
              placeholder="Search by course code, title, or department..."
              value={filters.search}
              onChange={handleSearch}
              className="form-input"
            />
          </div>
        </div>

        {/* Results */}
        {loading ? (
          <SkeletonPaperGrid count={8} />
        ) : papers.length === 0 ? (
          <div className="card p-12 text-center">
            <svg width="64" height="64" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" className="mx-auto text-gray-300 mb-4">
              <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
              <polyline points="17 8 12 3 7 8" />
              <line x1="12" y1="3" x2="12" y2="15" />
            </svg>
            <h3 className="text-lg font-medium text-ink mb-2">No papers found</h3>
            <p className="text-gray-600 mb-4">Try adjusting your filters or search terms.</p>
            <button onClick={clearFilters} className="btn btn-primary">Clear All Filters</button>
          </div>
        ) : (
          <>
            <div className="grid grid-2 md:grid-3 lg:grid-4 gap-4 mb-6">
              {papers.map((paper) => (
                <PaperCard
                  key={paper.id}
                  paper={paper}
                  onVote={() => {}}
                  onReport={() => {}}
                  hasVoted={false}
                  hasReported={false}
                  isOwner={user?.id === paper.uploader_id}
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
                  aria-label="Previous page"
                >
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <polyline points="15 18 9 12 15 6" />
                  </svg>
                </button>
                {Array.from({ length: Math.min(5, pagination.totalPages) }, (_, i) => {
                  let pageNum;
                  if (pagination.totalPages <= 5) {
                    pageNum = i + 1;
                  } else if (pagination.page <= 3) {
                    pageNum = i + 1;
                  } else if (pagination.page >= pagination.totalPages - 2) {
                    pageNum = pagination.totalPages - 4 + i;
                  } else {
                    pageNum = pagination.page - 2 + i;
                  }
                  return (
                    <button
                      key={pageNum}
                      onClick={() => handlePageChange(pageNum)}
                      className={`btn btn-sm ${pagination.page === pageNum ? 'btn-primary' : 'btn-outline'}`}
                      aria-current={pagination.page === pageNum ? 'page' : undefined}
                    >
                      {pageNum}
                    </button>
                  );
                })}
                <button
                  onClick={() => handlePageChange(pagination.page + 1)}
                  disabled={pagination.page === pagination.totalPages}
                  className="btn btn-outline btn-sm"
                  aria-label="Next page"
                >
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <polyline points="9 18 15 12 9 6" />
                  </svg>
                </button>
              </nav>
            )}
          </>
        )}
      </div>
    </main>
  );
}