// Skeleton loading components
import React from 'react';

export function SkeletonCard() {
  return (
    <article className="card skeleton-card">
      <div className="skeleton skeleton-image" />
      <div className="skeleton-content">
        <div className="skeleton skeleton-line" style={{ width: '40%' }} />
        <div className="skeleton skeleton-line short" />
        <div className="skeleton skeleton-line short" />
        <div className="skeleton skeleton-line medium" style={{ marginTop: '1rem' }} />
        <div className="skeleton skeleton-line short" style={{ marginTop: '1rem', width: '60%' }} />
      </div>
    </article>
  );
}

export function SkeletonPaperGrid({ count = 6 }) {
  return (
    <div className="grid grid-2" role="status" aria-label="Loading papers">
      {[...Array(count)].map((_, i) => (
        <SkeletonCard key={i} />
      ))}
    </div>
  );
}

export function SkeletonList({ count = 5 }) {
  return (
    <div className="space-y-4" role="status" aria-label="Loading">
      {[...Array(count)].map((_, i) => (
        <div key={i} className="card p-4">
          <div className="flex items-center gap-4">
            <div className="skeleton w-12 h-12 rounded" />
            <div className="flex-1">
              <div className="skeleton skeleton-line" style={{ width: '40%' }} />
              <div className="skeleton skeleton-line short" />
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

export function SkeletonTable({ columns = 4, rows = 5 }) {
  return (
    <div className="table-container" role="status" aria-label="Loading table">
      <table>
        <thead>
          <tr>
            {[...Array(columns)].map((_, i) => (
              <th key={i}>
                <div className="skeleton skeleton-line" style={{ width: '80%' }} />
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {[...Array(rows)].map((_, rowIdx) => (
            <tr key={rowIdx}>
              {[...Array(columns)].map((_, colIdx) => (
                <td key={colIdx}>
                  <div className="skeleton skeleton-line" style={{ width: '60%' }} />
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function SkeletonDetail() {
  return (
    <div className="space-y-4" role="status" aria-label="Loading paper details">
      <div className="skeleton w-full h-96 rounded-lg" />
      <div className="skeleton skeleton-line" style={{ width: '50%' }} />
      <div className="skeleton skeleton-line medium" />
      <div className="skeleton skeleton-line short" />
      <div className="skeleton skeleton-line short" />
      <div className="skeleton skeleton-line medium" style={{ marginTop: '1rem' }} />
      <div className="skeleton skeleton-line short" style={{ marginTop: '1rem', width: '60%' }} />
    </div>
  );
}