import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  getTeamMembers, getTeamPerformance, getUserPerformance,
  getDailyBreakdown, getWeeklyBreakdown, getMonthlyBreakdown,
} from '../api';
import {
  Users, TrendingUp, Clock, Target, ChevronRight,
  Calendar, BarChart3, PieChart, ArrowUpRight, ArrowDownRight,
} from 'lucide-react';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  Legend, LineChart, Line, PieChart as RPieChart, Pie, Cell,
} from 'recharts';

const COLORS = ['#3b82f6', '#8b5cf6', '#10b981', '#f59e0b', '#ef4444', '#ec4899', '#06b6d4'];

const PERIOD_OPTIONS = [
  { label: 'Last 7 Days', value: 7 },
  { label: 'Last 30 Days', value: 30 },
  { label: 'Last 90 Days', value: 90 },
  { label: 'Last 12 Months', value: 365 },
];

const Performance = () => {
  const [selectedUserId, setSelectedUserId] = useState(null);
  const [periodDays, setPeriodDays] = useState(30);
  const [viewMode, setViewMode] = useState('team'); // 'team' | 'individual'
  const [breakdownType, setBreakdownType] = useState('daily'); // 'daily' | 'weekly' | 'monthly'

  const endDate = new Date();
  const startDate = new Date(Date.now() - periodDays * 24 * 60 * 60 * 1000);
  const dateParams = { startDate: startDate.toISOString(), endDate: endDate.toISOString() };

  // Queries
  const { data: teamMembersData } = useQuery({ queryKey: ['team-members'], queryFn: getTeamMembers });
  const { data: teamPerfData } = useQuery({ queryKey: ['team-performance', periodDays], queryFn: () => getTeamPerformance(dateParams) });
  const { data: userPerfData } = useQuery({
    queryKey: ['user-performance', selectedUserId, periodDays],
    queryFn: () => getUserPerformance(selectedUserId, dateParams),
    enabled: !!selectedUserId,
  });
  const { data: breakdownData } = useQuery({
    queryKey: ['breakdown', selectedUserId, breakdownType, periodDays],
    queryFn: () => {
      if (breakdownType === 'daily') return getDailyBreakdown(selectedUserId, dateParams);
      if (breakdownType === 'weekly') return getWeeklyBreakdown(selectedUserId, dateParams);
      return getMonthlyBreakdown(selectedUserId, dateParams);
    },
    enabled: !!selectedUserId,
  });

  const teamMembers = teamMembersData?.data?.data || [];
  const teamPerf = teamPerfData?.data?.data;
  const userPerf = userPerfData?.data?.data;
  const breakdown = breakdownData?.data?.data || [];

  const selectedUser = teamMembers.find(m => m.id === selectedUserId);

  // Pie chart data for selected user
  const userPieData = userPerf ? [
    { name: 'Completed', value: userPerf.summary.completedTasks, color: '#10b981' },
    { name: 'Remaining', value: userPerf.summary.totalTasks - userPerf.summary.completedTasks, color: '#e5e7eb' },
  ] : [];

  // Efficiency comparison data for team
  const teamEfficiencyData = (teamPerf?.members || []).map(m => ({
    name: m.user.fullName?.split(' ')[0] || m.user.fullName,
    estimated: m.totalEstimatedHours,
    actual: m.totalActualHours,
    efficiency: m.totalEstimatedHours > 0 ? ((m.totalEstimatedHours / (m.totalActualHours || 1)) * 100).toFixed(0) : 0,
  }));

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-800">Performance Dashboard</h1>
          <p className="text-gray-500">Track estimated vs actual hours for your team</p>
        </div>
        <div className="flex items-center gap-3">
          {/* Period Selector */}
          <select
            value={periodDays}
            onChange={(e) => setPeriodDays(Number(e.target.value))}
            className="px-3 py-2 border border-gray-200 rounded-lg text-sm bg-white"
          >
            {PERIOD_OPTIONS.map(opt => (
              <option key={opt.value} value={opt.value}>{opt.label}</option>
            ))}
          </select>
          {/* View Mode Toggle */}
          <div className="flex bg-gray-100 rounded-lg p-0.5">
            <button
              onClick={() => { setViewMode('team'); setSelectedUserId(null); }}
              className={`px-3 py-1.5 rounded-md text-sm font-medium transition-colors ${viewMode === 'team' ? 'bg-white shadow text-gray-800' : 'text-gray-500'}`}
            >
              <Users size={14} className="inline mr-1" /> Team
            </button>
            <button
              onClick={() => setViewMode('individual')}
              className={`px-3 py-1.5 rounded-md text-sm font-medium transition-colors ${viewMode === 'individual' ? 'bg-white shadow text-gray-800' : 'text-gray-500'}`}
            >
              <BarChart3 size={14} className="inline mr-1" /> Individual
            </button>
          </div>
        </div>
      </div>

      {/* Team View */}
      {viewMode === 'team' && (
        <>
          {/* Team Summary Cards */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div className="bg-white rounded-xl p-5 shadow-sm border border-gray-100">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-500">Team Size</p>
                  <p className="text-2xl font-bold text-gray-800 mt-1">{teamMembers.length}</p>
                </div>
                <div className="p-3 rounded-xl bg-blue-500"><Users size={20} className="text-white" /></div>
              </div>
            </div>
            <div className="bg-white rounded-xl p-5 shadow-sm border border-gray-100">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-500">Total Tasks</p>
                  <p className="text-2xl font-bold text-gray-800 mt-1">{teamPerf?.teamTotals?.totalTasks || 0}</p>
                </div>
                <div className="p-3 rounded-xl bg-purple-500"><Target size={20} className="text-white" /></div>
              </div>
            </div>
            <div className="bg-white rounded-xl p-5 shadow-sm border border-gray-100">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-500">Est. Hours</p>
                  <p className="text-2xl font-bold text-gray-800 mt-1">{(teamPerf?.teamTotals?.totalEstimatedHours || 0).toFixed(1)}</p>
                </div>
                <div className="p-3 rounded-xl bg-amber-500"><Clock size={20} className="text-white" /></div>
              </div>
            </div>
            <div className="bg-white rounded-xl p-5 shadow-sm border border-gray-100">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-500">Actual Hours</p>
                  <p className="text-2xl font-bold text-gray-800 mt-1">{(teamPerf?.teamTotals?.totalActualHours || 0).toFixed(1)}</p>
                </div>
                <div className="p-3 rounded-xl bg-green-500"><TrendingUp size={20} className="text-white" /></div>
              </div>
            </div>
          </div>

          {/* Team Efficiency Chart + Member List */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Chart */}
            <div className="lg:col-span-2 bg-white rounded-xl shadow-sm border border-gray-100 p-6">
              <h2 className="text-sm font-semibold text-gray-700 mb-4">Team Efficiency — Estimated vs Actual Hours</h2>
              {teamEfficiencyData.length > 0 ? (
                <ResponsiveContainer width="100%" height={280}>
                  <BarChart data={teamEfficiencyData} barSize={28}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                    <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                    <YAxis tick={{ fontSize: 11 }} />
                    <Tooltip contentStyle={{ borderRadius: '8px', border: '1px solid #e5e7eb', fontSize: '12px' }} />
                    <Legend iconType="circle" iconSize={8} wrapperStyle={{ fontSize: '11px' }} />
                    <Bar dataKey="estimated" name="Estimated" fill="#3b82f6" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="actual" name="Actual" fill="#10b981" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              ) : (
                <div className="flex items-center justify-center h-[280px] text-gray-400 text-sm">No performance data yet</div>
              )}
            </div>

            {/* Member List */}
            <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
              <h2 className="text-sm font-semibold text-gray-700 mb-4">Team Members</h2>
              <div className="space-y-2 max-h-[340px] overflow-y-auto">
                {teamMembers.length === 0 ? (
                  <p className="text-gray-400 text-sm text-center py-8">No team members found</p>
                ) : (
                  teamMembers.map((member) => {
                    const perf = teamPerf?.members?.find(m => m.user.id === member.id);
                    return (
                      <button
                        key={member.id}
                        onClick={() => { setSelectedUserId(member.id); setViewMode('individual'); }}
                        className="w-full flex items-center gap-3 p-3 rounded-lg hover:bg-gray-50 text-left transition-colors group"
                      >
                        <div className="w-9 h-9 rounded-full bg-blue-100 flex items-center justify-center text-blue-600 text-xs font-medium shrink-0">
                          {member.fullName?.charAt(0) || 'U'}
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium text-gray-700 truncate">{member.fullName}</p>
                          <p className="text-xs text-gray-400 truncate">{member.jobTitle || member.role?.name || '—'}</p>
                        </div>
                        <div className="text-right shrink-0">
                          <p className="text-xs font-medium text-gray-600">{perf?.totalTasks || 0} tasks</p>
                          <p className="text-[10px] text-gray-400">{perf?.completionRate || 0}% done</p>
                        </div>
                        <ChevronRight size={14} className="text-gray-300 group-hover:text-gray-500 shrink-0" />
                      </button>
                    );
                  })
                )}
              </div>
            </div>
          </div>
        </>
      )}

      {/* Individual View */}
      {viewMode === 'individual' && (
        <>
          {/* User Selector */}
          <div className="flex items-center gap-3">
            <select
              value={selectedUserId || ''}
              onChange={(e) => setSelectedUserId(e.target.value || null)}
              className="px-4 py-2 border border-gray-200 rounded-lg text-sm bg-white min-w-[250px]"
            >
              <option value="">Select a team member...</option>
              {teamMembers.map(m => (
                <option key={m.id} value={m.id}>{m.fullName} — {m.jobTitle || m.role?.name}</option>
              ))}
            </select>
            {selectedUser && (
              <button
                onClick={() => { setViewMode('team'); setSelectedUserId(null); }}
                className="text-sm text-blue-600 hover:text-blue-800"
              >
                ← Back to Team View
              </button>
            )}
          </div>

          {selectedUserId && userPerf && (
            <>
              {/* User Summary Cards */}
              <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
                <div className="bg-white rounded-xl p-4 shadow-sm border border-gray-100">
                  <p className="text-xs text-gray-500">Total Tasks</p>
                  <p className="text-xl font-bold text-gray-800 mt-1">{userPerf.summary.totalTasks}</p>
                </div>
                <div className="bg-white rounded-xl p-4 shadow-sm border border-gray-100">
                  <p className="text-xs text-gray-500">Completed</p>
                  <p className="text-xl font-bold text-green-600 mt-1">{userPerf.summary.completedTasks}</p>
                </div>
                <div className="bg-white rounded-xl p-4 shadow-sm border border-gray-100">
                  <p className="text-xs text-gray-500">Est. Hours</p>
                  <p className="text-xl font-bold text-blue-600 mt-1">{userPerf.summary.totalEstimatedHours.toFixed(1)}</p>
                </div>
                <div className="bg-white rounded-xl p-4 shadow-sm border border-gray-100">
                  <p className="text-xs text-gray-500">Actual Hours</p>
                  <p className="text-xl font-bold text-amber-600 mt-1">{userPerf.summary.totalActualHours.toFixed(1)}</p>
                </div>
                <div className="bg-white rounded-xl p-4 shadow-sm border border-gray-100">
                  <p className="text-xs text-gray-500">Efficiency</p>
                  <div className="flex items-center gap-1 mt-1">
                    <p className={`text-xl font-bold ${(userPerf.summary.efficiency || 0) >= 100 ? 'text-green-600' : 'text-red-500'}`}>
                      {userPerf.summary.efficiency || 0}%
                    </p>
                    {(userPerf.summary.efficiency || 0) >= 100
                      ? <ArrowUpRight size={16} className="text-green-600" />
                      : <ArrowDownRight size={16} className="text-red-500" />}
                  </div>
                </div>
              </div>

              {/* Charts */}
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                {/* Breakdown Chart */}
                <div className="lg:col-span-2 bg-white rounded-xl shadow-sm border border-gray-100 p-6">
                  <div className="flex items-center justify-between mb-4">
                    <h2 className="text-sm font-semibold text-gray-700">Hours Breakdown</h2>
                    <div className="flex bg-gray-100 rounded-lg p-0.5">
                      {['daily', 'weekly', 'monthly'].map(t => (
                        <button
                          key={t}
                          onClick={() => setBreakdownType(t)}
                          className={`px-2.5 py-1 rounded-md text-xs font-medium transition-colors ${breakdownType === t ? 'bg-white shadow text-gray-800' : 'text-gray-500'}`}
                        >
                          {t.charAt(0).toUpperCase() + t.slice(1)}
                        </button>
                      ))}
                    </div>
                  </div>
                  {breakdown.length > 0 ? (
                    <ResponsiveContainer width="100%" height={280}>
                      <BarChart data={breakdown} barSize={24}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                        <XAxis dataKey={breakdownType === 'daily' ? 'date' : breakdownType === 'weekly' ? 'week' : 'month'} tick={{ fontSize: 10 }} />
                        <YAxis tick={{ fontSize: 11 }} />
                        <Tooltip contentStyle={{ borderRadius: '8px', border: '1px solid #e5e7eb', fontSize: '12px' }} />
                        <Legend iconType="circle" iconSize={8} wrapperStyle={{ fontSize: '11px' }} />
                        <Bar dataKey="estimated" name="Estimated" fill="#3b82f6" radius={[4, 4, 0, 0]} />
                        <Bar dataKey="actual" name="Actual" fill="#10b981" radius={[4, 4, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  ) : (
                    <div className="flex items-center justify-center h-[280px] text-gray-400 text-sm">No breakdown data</div>
                  )}
                </div>

                {/* Completion Pie */}
                <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
                  <h2 className="text-sm font-semibold text-gray-700 mb-4">Task Completion</h2>
                  {userPerf.summary.totalTasks > 0 ? (
                    <ResponsiveContainer width="100%" height={200}>
                      <RPieChart>
                        <Pie data={userPieData} cx="50%" cy="50%" innerRadius={50} outerRadius={75} paddingAngle={3} dataKey="value">
                          {userPieData.map((entry, i) => (
                            <Cell key={i} fill={entry.color} />
                          ))}
                        </Pie>
                        <Tooltip contentStyle={{ borderRadius: '8px', border: '1px solid #e5e7eb', fontSize: '12px' }} />
                      </RPieChart>
                    </ResponsiveContainer>
                  ) : (
                    <div className="flex items-center justify-center h-[200px] text-gray-400 text-sm">No tasks</div>
                  )}
                  <div className="text-center mt-2">
                    <p className="text-2xl font-bold text-gray-800">{userPerf.summary.completionRate}%</p>
                    <p className="text-xs text-gray-400">Completion Rate</p>
                  </div>
                </div>
              </div>

              {/* Task List */}
              <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
                <h2 className="text-sm font-semibold text-gray-700 mb-4">Tasks</h2>
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b border-gray-100">
                        <th className="text-left py-2 px-3 text-gray-500 font-medium">Task</th>
                        <th className="text-left py-2 px-3 text-gray-500 font-medium">Status</th>
                        <th className="text-left py-2 px-3 text-gray-500 font-medium">Priority</th>
                        <th className="text-right py-2 px-3 text-gray-500 font-medium">Est. Hours</th>
                        <th className="text-right py-2 px-3 text-gray-500 font-medium">Actual Hours</th>
                        <th className="text-right py-2 px-3 text-gray-500 font-medium">Variance</th>
                      </tr>
                    </thead>
                    <tbody>
                      {userPerf.tasks.map(task => (
                        <tr key={task.id} className="border-b border-gray-50 hover:bg-gray-50">
                          <td className="py-2.5 px-3 text-gray-700">{task.title}</td>
                          <td className="py-2.5 px-3">
                            <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${
                              task.status === 'DONE' ? 'bg-green-100 text-green-700' :
                              task.status === 'IN_PROGRESS' ? 'bg-blue-100 text-blue-700' :
                              task.status === 'REVIEW' ? 'bg-amber-100 text-amber-700' :
                              'bg-gray-100 text-gray-600'
                            }`}>{task.status}</span>
                          </td>
                          <td className="py-2.5 px-3">
                            <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${
                              task.priority === 'URGENT' ? 'bg-red-100 text-red-700' :
                              task.priority === 'HIGH' ? 'bg-amber-100 text-amber-700' :
                              task.priority === 'MEDIUM' ? 'bg-blue-100 text-blue-700' :
                              'bg-gray-100 text-gray-600'
                            }`}>{task.priority}</span>
                          </td>
                          <td className="py-2.5 px-3 text-right text-gray-600">{task.estimatedHours || '—'}</td>
                          <td className="py-2.5 px-3 text-right text-gray-600">{task.actualHours || '—'}</td>
                          <td className="py-2.5 px-3 text-right">
                            {task.estimatedHours && task.actualHours ? (
                              <span className={task.actualHours <= task.estimatedHours ? 'text-green-600' : 'text-red-500'}>
                                {(task.estimatedHours - task.actualHours).toFixed(1)}h
                              </span>
                            ) : '—'}
                          </td>
                        </tr>
                      ))}
                      {userPerf.tasks.length === 0 && (
                        <tr><td colSpan={6} className="py-8 text-center text-gray-400">No tasks in this period</td></tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </>
          )}

          {selectedUserId && !userPerf && (
            <div className="flex items-center justify-center h-40 text-gray-400">Loading...</div>
          )}

          {!selectedUserId && (
            <div className="flex items-center justify-center h-40 bg-white rounded-xl border border-gray-100 text-gray-400">
              Select a team member to view their performance
            </div>
          )}
        </>
      )}
    </div>
  );
};

export default Performance;
