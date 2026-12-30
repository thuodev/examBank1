// PaperCard component
import React from 'react';
import { Link } from 'react-router-dom';
import { format } from 'date-fns';

export function PaperCard({ paper, onVote, onReport, hasVoted, hasReported, isOwner, onDelete }) {
  const examTypeColors = {
    CAT: 'badge-amber',
    Main: 'badge-ink',
    Supplementary: 'badge-green',
    Other: 'badge-gray',
  };

  const statusBadges = {
    published: 'badge-green',
    flagged: 'badge-amber',
    removed: 'badge-red',
  };

  return (
    <article className="card flex flex-col" style={{ minHeight: '100%' }}>
      <div className="p-4 flex-1 flex flex-col">
        {/* Header: Course & Year */}
        <div className="flex items-start justify-between gap-2 mb-2">
          <Link to={`/courses/${paper.course_code_normalized}`} className="flex-1 min-w-0">
            <p className="text-xs font-medium text-amber uppercase tracking-wide mb-1">
              {paper.department_code} • {paper.course_code}
            </p>
            <h3 className="text-lg font-heading text-ink line-clamp-1">{paper.course_title}</h3>
          </Link>
          <span className={`badge ${examTypeColors[paper.exam_type] || 'badge-gray'} flex-shrink-0`}>
            {paper.exam_type}
          </span>
        </div>

        {/* Meta: Year, Uploader, Date */}
        <div className="flex flex-wrap items-center gap-3 text-sm text-gray mb-3">
          <span className="flex items-center gap-1">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
              <line x1="16" y1="2" x2="16" y2="6" />
              <line x1="8" y1="2" x2="8" y2="6" />
              <line x1="3" y1="10" x2="21" y2="10" />
            </svg>
            {paper.year}
          </span>
          <span className="flex items-center gap-1">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
              <circle cx="12" cy="7" r="4" />
            </svg>
            {paper.uploader_name}
          </span>
          <span className="flex items-center gap-1">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <circle cx="12" cy="12" r="10" />
              <polyline points="12 6 12 12 16 14" />
            </svg>
            {format(new Date(paper.created_at), 'MMM d, yyyy')}
          </span>
          {paper.has_solutions && (
            <span className="badge badge-green flex items-center gap-1">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <polyline points="20 6 9 17 4 12" />
              </svg>
              Solutions
            </span>
          )}
          {paper.status !== 'published' && (
            <span className={`badge ${statusBadges[paper.status]}`}>
              {paper.status.charAt(0).toUpperCase() + paper.status.slice(1)}
            </span>
          )}
        </div>

        {/* Stats */}
        <div className="flex items-center gap-4 text-sm text-gray mb-4">
          <span className="flex items-center gap-1">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
              <polyline points="17 8 12 3 7 8" />
              <line x1="12" y1="3" x2="12" y2="15" />
            </svg>
            {paper.download_count.toLocaleString()}
          </span>
          <span className="flex items-center gap-1">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
            </svg>
            {paper.upvote_count.toLocaleString()}
          </span>
        </div>
      </div>

      {/* Actions */}
      <div className="p-4 border-t border-gray-100 flex flex-wrap items-center gap-2">
        <Link
          to={`/papers/${paper.id}`}
          className="btn btn-primary flex-1 sm:flex-initial"
        >
          View
        </Link>

        {paper.status === 'published' && (
          <>
            <button
              onClick={onVote}
              disabled={hasVoted}
              className={`btn btn-sm flex-1 sm:flex-initial ${hasVoted ? 'btn-secondary' : 'btn-outline'}`}
              aria-pressed={hasVoted}
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill={hasVoted ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="2">
                <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
              </svg>
              <span>{paper.upvote_count.toLocaleString()}</span>
            </button>

            <button
              onClick={onReport}
              disabled={hasReported}
              className="btn btn-outline btn-sm flex-1 sm:flex-initial"
              aria-pressed={hasReported}
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <circle cx="12" cy="12" r="10" />
                <line x1="12" y1="8" x2="12" y2="12" />
                <line x1="12" y1="16" x2="12.01" y2="16" />
              </svg>
              Report
            </button>
          </>
        )}

        {isOwner && paper.status === 'published' && (
          <button
            onClick={onDelete}
            className="btn btn-outline btn-danger btn-sm flex-1 sm:flex-initial"
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <polyline points="3 6 5 6 21 6" />
              <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
            </svg>
            Delete
          </button>
        )}
      </div>
    </article>
  );
}