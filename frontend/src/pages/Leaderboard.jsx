// Leaderboard page
import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { statsApi } from '../api/stats';
import { useToast } from '../components/Toast';
import { SkeletonTable } from '../components/Skeleton';
import { format } from 'date-fns';

export function Leaderboard() {
  const { toast } = useToast();
  const [leaderboard, setLeaderboard] = useState([]);
  const [loading, setLoading] = useState(true);
  const [period, setPeriod] = useState('all'); // all, month, week

  useEffect(() => {
    const loadLeaderboard = async () => {
      try {
        const res = await statsApi.getLeaderboard({ limit: 50 });
        setLeaderboard(res.data.leaderboard);
      } catch (err) {
        toast.error('Failed to load leaderboard');
      } finally {
        setLoading(false);
      }
    };
    loadLeaderboard();
  }, [toast]);

  return (
    <main className="main-content">
      <div className="container">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-8">
          <div>
            <h1>Leaderboard</h1>
            <p className="text-gray-600">Top contributors ranked by upvotes, downloads, and uploads</p>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-sm text-gray-600">Period:</span>
            <select
              value={period}
              onChange={(e) => setPeriod(e.target.value)}
              className="form-input w-auto"
            >
              <option value="all">All Time</option>
              <option value="month">This Month</option>
              <option value="week">This Week</option>
            </select>
          </div>
        </div>

        {/* Podium */}
        {leaderboard.length >= 3 && (
          <div className="leaderboard-podium flex justify-center gap-4 mb-8" style={{ transform: 'translateY(20px)' }}>
            {/* 2nd Place */}
            <div className="flex flex-col items-center" style={{ width: '200px' }}>
              <div className="relative mb-2">
                <div className="w-24 h-24 rounded-full bg-gray-200 flex items-end justify-center p-2">
                  <div className="w-full h-3/4 bg-gray-400 rounded-t" />
                </div>
                <span className="absolute -bottom-2 left-1/2 -translate-x-1/2 badge badge-gray text-xs">#2</span>
              </div>
              <Link to={`/profile/${leaderboard[1].id}`} className="text-center w-full">
                <p className="font-semibold text-ink truncate">{leaderboard[1].display_name}</p>
                <p className="text-xs text-gray-500">{leaderboard[1].department_name}</p>
                <p className="text-sm text-amber font-medium mt-1">{leaderboard[1].total_upvotes} upvotes</p>
              </Link>
            </div>

            {/* 1st Place */}
            <div className="flex flex-col items-center" style={{ width: '240px' }}>
              <div className="relative mb-2">
                <div className="w-32 h-32 rounded-full bg-gradient-to-br from-amber to-amber-light flex items-end justify-center p-3 shadow-lg">
                  <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="#14213D" strokeWidth="2">
                    <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
                  </svg>
                </div>
                <span className="absolute -bottom-2 left-1/2 -translate-x-1/2 badge badge-amber text-xs font-bold">#1</span>
              </div>
              <Link to={`/profile/${leaderboard[0].id}`} className="text-center w-full">
                <p className="font-heading text-xl text-ink truncate">{leaderboard[0].display_name}</p>
                <p className="text-sm text-gray-500">{leaderboard[0].department_name}</p>
                <div className="flex items-center justify-center gap-2 mt-2 text-amber font-medium">
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
                  </svg>
                  <span>{leaderboard[0].total_upvotes}</span>
                  <span className="text-gray-400">|</span>
                  <span>{leaderboard[0].uploads} papers</span>
                </div>
              </Link>
            </div>

            {/* 3rd Place */}
            <div className="flex flex-col items-center" style={{ width: '200px' }}>
              <div className="relative mb-2">
                <div className="w-24 h-24 rounded-full bg-gray-200 flex items-end justify-center p-2">
                  <div className="w-full h-1/2 bg-gray-400 rounded-t" />
                </div>
                <span className="absolute -bottom-2 left-1/2 -translate-x-1/2 badge badge-gray text-xs">#3</span>
              </div>
              <Link to={`/profile/${leaderboard[2].id}`} className="text-center w-full">
                <p className="font-semibold text-ink truncate">{leaderboard[2].display_name}</p>
                <p className="text-xs text-gray-500">{leaderboard[2].department_name}</p>
                <p className="text-sm text-amber font-medium mt-1">{leaderboard[2].total_upvotes} upvotes</p>
              </Link>
            </div>
          </div>
        )}

        {/* Full Leaderboard Table */}
        {loading ? (
          <SkeletonTable columns={6} rows={8} />
        ) : (
          <div className="card">
            <div className="table-container">
              <table>
              <thead>
                <tr>
                  <th style={{ width: '60px' }}>Rank</th>
                  <th>Contributor</th>
                  <th style={{ width: '150px' }}>Department</th>
                  <th style={{ width: '100px' }}>Uploads</th>
                  <th style={{ width: '120px' }}>Total Upvotes</th>
                  <th style={{ width: '120px' }}>Total Downloads</th>
                </tr>
              </thead>
              <tbody>
                {leaderboard.map((user, index) => (
                  <tr key={user.id}>
                    <td data-label="Rank" className="font-bold text-ink">
                      {index < 3 ? (
                        <span className={`badge ${index === 0 ? 'badge-amber' : 'badge-gray'}`}>
                          #{index + 1}
                        </span>
                      ) : (
                        `#${index + 1}`
                      )}
                    </td>
                    <td data-label="Contributor">
                      <Link to={`/profile/${user.id}`} className="font-medium text-ink hover:text-amber">
                        {user.display_name}
                      </Link>
                    </td>
                    <td data-label="School">
                      <span className="text-sm text-gray-600">{user.department_name}</span>
                    </td>
                    <td data-label="Uploads" className="font-medium">{user.uploads}</td>
                    <td data-label="Upvotes" className="font-medium text-amber">{user.total_upvotes.toLocaleString()}</td>
                    <td data-label="Downloads" className="font-medium">{user.total_downloads.toLocaleString()}</td>
                  </tr>
                ))}
                {leaderboard.length === 0 && (
                  <tr>
                    <td colSpan={6} className="text-center py-8 text-gray-500">
                      No contributors yet. Be the first to upload a paper!
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
        )}

        {/* Stats Summary */}
        <div className="grid grid-3 mt-8 gap-4">
          <div className="card p-6 text-center">
            <p className="text-3xl font-heading font-bold text-ink">{leaderboard.length}</p>
            <p className="text-gray-600">Active Contributors</p>
          </div>
          <div className="card p-6 text-center">
            <p className="text-3xl font-heading font-bold text-ink">
              {leaderboard.reduce((sum, u) => sum + u.uploads, 0)}
            </p>
            <p className="text-gray-600">Total Papers Shared</p>
          </div>
          <div className="card p-6 text-center">
            <p className="text-3xl font-heading font-bold text-amber">
              {leaderboard.reduce((sum, u) => sum + u.total_upvotes, 0).toLocaleString()}
            </p>
            <p className="text-gray-600">Total Community Upvotes</p>
          </div>
        </div>
      </div>
    </main>
  );
}