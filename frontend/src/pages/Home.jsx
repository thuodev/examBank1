// Home page
import React from 'react';
import { Link } from 'react-router-dom';
import { statsApi } from '../api/stats';
import { departmentsApi } from '../api/departments';
import { useToast } from '../components/Toast';
import { SkeletonCard } from '../components/Skeleton';

export function Home() {
  const { toast } = useToast();
  const [stats, setStats] = React.useState(null);
  const [departments, setDepartments] = React.useState([]);
  const [loading, setLoading] = React.useState(true);

  React.useEffect(() => {
    const loadData = async () => {
      try {
        const [statsRes, deptsRes] = await Promise.all([
          statsApi.getGlobal(),
          departmentsApi.getAll(),
        ]);
        setStats(statsRes.data.stats);
        setDepartments(deptsRes.data.departments);
      } catch (err) {
        toast.error('Failed to load homepage data');
      } finally {
        setLoading(false);
      }
    };
    loadData();
  }, [toast]);

  const formatNumber = (num) => {
    if (num >= 1000000) return (num / 1000000).toFixed(1) + 'M';
    if (num >= 1000) return (num / 1000).toFixed(1) + 'K';
    return num.toLocaleString();
  };

  if (loading) {
    return (
      <main className="main-content">
        <div className="container">
          <div className="grid grid-4" style={{ marginTop: '1.5rem' }} role="status" aria-label="Loading homepage">
            {[...Array(4)].map((_, i) => (
              <div key={i} className="card" style={{ padding: '1.5rem' }}>
                <div className="skeleton" style={{ height: '2rem', width: '50%', margin: '0 auto 0.5rem' }} />
                <div className="skeleton" style={{ height: '0.875rem', width: '70%', margin: '0 auto' }} />
              </div>
            ))}
          </div>
          <div className="grid grid-4" style={{ marginTop: '2rem' }}>
            {[...Array(4)].map((_, i) => (
              <SkeletonCard key={i} />
            ))}
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="main-content">
      {/* Hero Section */}
      <section className="container" style={{ paddingTop: '3rem', paddingBottom: '3rem', textAlign: 'center' }}>
        <h1 style={{ marginBottom: '1rem' }}>Find Past Exam Papers</h1>
        <p className="text-lg text-gray-600 max-w-2xl mx-auto mb-8">
          Access a growing collection of past exam papers from your courses.
          Upload, search, and download papers instantly. Built by students, for students.
        </p>
        <div className="flex flex-wrap items-center justify-center gap-4">
          <Link to="/browse" className="btn btn-primary btn-lg">
            Browse Papers
          </Link>
          <Link to="/upload" className="btn btn-secondary btn-lg">
            Upload Paper
          </Link>
        </div>
      </section>

      {/* Stats */}
      {stats && (
        <section className="container" style={{ paddingBottom: '3rem' }}>
          <div className="grid grid-4 mb-8">
            <div className="card p-6 text-center">
              <p className="text-3xl font-heading font-bold text-ink">{formatNumber(stats.total_papers)}</p>
              <p className="text-gray-600 mt-1">Papers Available</p>
            </div>
            <div className="card p-6 text-center">
              <p className="text-3xl font-heading font-bold text-ink">{formatNumber(stats.total_downloads)}</p>
              <p className="text-gray-600 mt-1">Total Downloads</p>
            </div>
            <div className="card p-6 text-center">
              <p className="text-3xl font-heading font-bold text-ink">{formatNumber(stats.total_students)}</p>
              <p className="text-gray-600 mt-1">Students</p>
            </div>
            <div className="card p-6 text-center">
              <p className="text-3xl font-heading font-bold text-ink">{formatNumber(stats.total_courses)}</p>
              <p className="text-gray-600 mt-1">Courses</p>
            </div>
          </div>
        </section>
      )}

      {/* Departments */}
      <section className="container" style={{ paddingBottom: '3rem' }}>
        <div className="flex items-center justify-between mb-6">
          <h2>Explore by Department</h2>
          <Link to="/browse" className="btn btn-ghost btn-sm">View All</Link>
        </div>
        <div className="grid grid-4">
          {departments.map((dept) => (
            <Link
              key={dept.id}
              to={`/browse?departmentId=${dept.id}`}
              className="card p-6 text-center hover:shadow-lg transition-shadow"
            >
              <div className="text-4xl font-heading font-bold text-ink mb-2">{dept.code}</div>
              <div className="text-gray-600">{dept.name}</div>
            </Link>
          ))}
        </div>
      </section>

      {/* Features */}
      <section className="container" style={{ paddingBottom: '3rem' }}>
        <h2 className="text-center mb-8">Why ExamBank?</h2>
        <div className="grid grid-3">
          <div className="card p-6">
            <div style={{ width: 48, height: 48, borderRadius: 'var(--radius-md)', background: 'rgba(184, 134, 47, 0.14)', color: 'var(--amber)', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', marginBottom: '1rem' }}>
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <circle cx="11" cy="11" r="8" />
                <line x1="21" y1="21" x2="16.65" y2="16.65" />
              </svg>
            </div>
            <h3 className="mb-2">Instant Search</h3>
            <p className="text-gray-600">Filter by course, year, exam type, and solutions. Shareable URLs for your study group.</p>
          </div>
          <div className="card p-6">
            <div style={{ width: 48, height: 48, borderRadius: 'var(--radius-md)', background: 'rgba(184, 134, 47, 0.14)', color: 'var(--amber)', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', marginBottom: '1rem' }}>
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                <polyline points="17 8 12 3 7 8" />
                <line x1="12" y1="3" x2="12" y2="15" />
              </svg>
            </div>
            <h3 className="mb-2">Easy Upload</h3>
            <p className="text-gray-600">Merge photos into PDF or upload directly. Duplicate detection keeps the library clean.</p>
          </div>
          <div className="card p-6">
            <div style={{ width: 48, height: 48, borderRadius: 'var(--radius-md)', background: 'rgba(184, 134, 47, 0.14)', color: 'var(--amber)', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', marginBottom: '1rem' }}>
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
                <circle cx="9" cy="7" r="4" />
                <path d="M23 21v-2a4 4 0 0 0-3-3.87" />
                <path d="M16 3.13a4 4 0 0 1 0 7.75" />
              </svg>
            </div>
            <h3 className="mb-2">Community Driven</h3>
            <p className="text-gray-600">Upvote useful papers, request missing ones, report issues. Earn recognition on the leaderboard.</p>
          </div>
        </div>
      </section>

      {/* CTA */}
      <section style={{ background: 'var(--ink)', padding: '4rem 0' }}>
        <div className="container text-center">
          <h2 className="text-white mb-4">Ready to contribute?</h2>
          <p className="text-amber-lighter mb-6 max-w-xl mx-auto">
            Share your past papers and help fellow students prepare better. Every upload counts.
          </p>
          <Link to="/register" className="btn btn-secondary btn-lg">
            Create Free Account
          </Link>
        </div>
      </section>
    </main>
  );
}