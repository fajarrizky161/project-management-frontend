import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { getDashboardStats, getRecentActivity, getProjects, getTasks } from '../api';
import {
  FolderGit2, Workflow, CheckSquare, Users, Clock, CheckCircle2,
  TrendingUp, AlertTriangle, ArrowUpRight, ArrowDownRight,
} from 'lucide-react';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, Legend,
} from 'recharts';

const COLORS = ['#3b82f6', '#8b5cf6', '#10b981', '#f59e0b', '#ef4444', '#ec4899', '#06b6d4'];

const StatCard = ({ icon: Icon, label, value, color, trend, trendValue }) => (
  <div className="bg-white rounded-xl p-5 shadow-sm border border-gray-100 hover:shadow-md transition-shadow">
    <div className="flex items-start justify-between">
      <div>
        <p className="text-sm text-gray-500">{label}</p>
        <p className="text-2xl font-bold text-gray-800 mt-1">{value}</p>
        {trendValue !== undefined && (
          <div className={`flex items-center gap-1 mt-1 text-xs ${trend === 'up' ? 'text-green-600' : 'text-red-500'}`}>
            {trend === 'up' ? <ArrowUpRight size={12} /> : <ArrowDownRight size={12} />}
            <span>{trendValue}</span>
          </div>
        )}
      </div>
      <div className={`p-3 rounded-xl ${color}`}>
        <Icon size={22} className="text-white" />
      </div>
    </div>
  </div>
);

const Dashboard = () => {
  const { data: statsData } = useQuery({ queryKey: ['dashboard-stats'], queryFn: getDashboardStats });
  const { data: activityData } = useQuery({ queryKey: ['recent-activity'], queryFn: getRecentActivity });
  const { data: projectsData } = useQuery({ queryKey: ['projects'], queryFn: getProjects });
  const { data: tasksData } = useQuery({ queryKey: ['tasks'], queryFn: getTasks });

  const stats = statsData?.data?.data || {};
  const activities = activityData?.data?.data || [];
  const projects = projectsData?.data?.data || [];
  const tasks = tasksData?.data?.data || [];

  const projectStatusData = [
    { name: 'Active', value: projects.filter(p => p.status === 'ACTIVE').length, color: '#3b82f6' },
    { name: 'Draft', value: projects.filter(p => p.status === 'DRAFT').length, color: '#6b7280' },
    { name: 'Completed', value: projects.filter(p => p.status === 'COMPLETED').length, color: '#10b981' },
    { name: 'On Hold', value: projects.filter(p => p.status === 'ON_HOLD').length, color: '#f59e0b' },
    { name: 'Cancelled', value: projects.filter(p => p.status === 'CANCELLED').length, color: '#ef4444' },
  ].filter(d => d.value > 0);

  const taskStatusData = [
    { name: 'To Do', value: tasks.filter(t => t.status === 'TODO').length },
    { name: 'In Progress', value: tasks.filter(t => t.status === 'IN_PROGRESS').length },
    { name: 'Review', value: tasks.filter(t => t.status === 'REVIEW').length },
    { name: 'Done', value: tasks.filter(t => t.status === 'DONE').length },
  ];

  const taskPriorityData = [
    { name: 'Low', value: tasks.filter(t => t.priority === 'LOW').length, color: '#6b7280' },
    { name: 'Medium', value: tasks.filter(t => t.priority === 'MEDIUM').length, color: '#3b82f6' },
    { name: 'High', value: tasks.filter(t => t.priority === 'HIGH').length, color: '#f59e0b' },
    { name: 'Urgent', value: tasks.filter(t => t.priority === 'URGENT').length, color: '#ef4444' },
  ].filter(d => d.value > 0);

  const workflowStatusData = [
    { name: 'Created', value: stats.createdInstances || 0 },
    { name: 'In Progress', value: stats.runningInstances || 0 },
    { name: 'Waiting', value: stats.pendingApprovals || 0 },
    { name: 'Completed', value: stats.completedInstances || 0 },
    { name: 'Rejected', value: stats.rejectedInstances || 0 },
  ];

  const teamPerformance = projects.reduce((acc, p) => {
    const teamName = p.team?.name || 'No Team';
    if (!acc[teamName]) acc[teamName] = { name: teamName, projects: 0, completed: 0 };
    acc[teamName].projects++;
    if (p.status === 'COMPLETED') acc[teamName].completed++;
    return acc;
  }, {});
  const teamData = Object.values(teamPerformance);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-800">Dashboard</h1>
          <p className="text-gray-500">Welcome back! Here's an overview of your projects.</p>
        </div>
        <div className="flex items-center gap-2 text-sm text-gray-400">
          <TrendingUp size={16} />
          <span>Last updated: {new Date().toLocaleString()}</span>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard icon={FolderGit2} label="Total Projects" value={stats.totalProjects || 0} color="bg-blue-500" trend="up" trendValue={`${projects.filter(p => p.status === 'ACTIVE').length} active`} />
        <StatCard icon={Workflow} label="Active Workflows" value={stats.totalInstances || 0} color="bg-purple-500" trend="up" trendValue={`${stats.runningInstances || 0} running`} />
        <StatCard icon={CheckSquare} label="Active Tasks" value={stats.activeTasks || 0} color="bg-amber-500" trend="down" trendValue={`${tasks.filter(t => t.status === 'DONE').length} done`} />
        <StatCard icon={Users} label="Team Members" value={stats.totalUsers || 0} color="bg-green-500" />
      </div>

      {/* Charts Row 1 */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
          <h2 className="text-sm font-semibold text-gray-700 mb-4">Tasks by Status</h2>
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={taskStatusData} barSize={32}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
              <XAxis dataKey="name" tick={{ fontSize: 11 }} />
              <YAxis tick={{ fontSize: 11 }} allowDecimals={false} />
              <Tooltip contentStyle={{ borderRadius: '8px', border: '1px solid #e5e7eb', fontSize: '12px' }} />
              <Bar dataKey="value" radius={[6, 6, 0, 0]}>
                {taskStatusData.map((entry, index) => (
                  <Cell key={index} fill={COLORS[index % COLORS.length]} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>

        <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
          <h2 className="text-sm font-semibold text-gray-700 mb-4">Projects by Status</h2>
          {projectStatusData.length > 0 ? (
            <ResponsiveContainer width="100%" height={220}>
              <PieChart>
                <Pie data={projectStatusData} cx="50%" cy="50%" innerRadius={50} outerRadius={80} paddingAngle={3} dataKey="value">
                  {projectStatusData.map((entry, index) => (
                    <Cell key={index} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip contentStyle={{ borderRadius: '8px', border: '1px solid #e5e7eb', fontSize: '12px' }} />
                <Legend iconType="circle" iconSize={8} wrapperStyle={{ fontSize: '11px' }} />
              </PieChart>
            </ResponsiveContainer>
          ) : (
            <div className="flex items-center justify-center h-[220px] text-gray-400 text-sm">No project data</div>
          )}
        </div>

        <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
          <h2 className="text-sm font-semibold text-gray-700 mb-4">Tasks by Priority</h2>
          {taskPriorityData.length > 0 ? (
            <ResponsiveContainer width="100%" height={220}>
              <PieChart>
                <Pie data={taskPriorityData} cx="50%" cy="50%" innerRadius={50} outerRadius={80} paddingAngle={3} dataKey="value">
                  {taskPriorityData.map((entry, index) => (
                    <Cell key={index} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip contentStyle={{ borderRadius: '8px', border: '1px solid #e5e7eb', fontSize: '12px' }} />
                <Legend iconType="circle" iconSize={8} wrapperStyle={{ fontSize: '11px' }} />
              </PieChart>
            </ResponsiveContainer>
          ) : (
            <div className="flex items-center justify-center h-[220px] text-gray-400 text-sm">No task data</div>
          )}
        </div>
      </div>

      {/* Charts Row 2 */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
          <h2 className="text-sm font-semibold text-gray-700 mb-4">Workflow Instances</h2>
          <ResponsiveContainer width="100%" height={250}>
            <BarChart data={workflowStatusData} barSize={40}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
              <XAxis dataKey="name" tick={{ fontSize: 11 }} />
              <YAxis tick={{ fontSize: 11 }} allowDecimals={false} />
              <Tooltip contentStyle={{ borderRadius: '8px', border: '1px solid #e5e7eb', fontSize: '12px' }} />
              <Bar dataKey="value" fill="#8b5cf6" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>

        <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
          <h2 className="text-sm font-semibold text-gray-700 mb-4">Team Performance</h2>
          {teamData.length > 0 ? (
            <ResponsiveContainer width="100%" height={250}>
              <BarChart data={teamData} barSize={32}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                <XAxis dataKey="name" tick={{ fontSize: 10 }} />
                <YAxis tick={{ fontSize: 11 }} allowDecimals={false} />
                <Tooltip contentStyle={{ borderRadius: '8px', border: '1px solid #e5e7eb', fontSize: '12px' }} />
                <Legend iconType="circle" iconSize={8} wrapperStyle={{ fontSize: '11px' }} />
                <Bar dataKey="projects" name="Total" fill="#3b82f6" radius={[4, 4, 0, 0]} />
                <Bar dataKey="completed" name="Done" fill="#10b981" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <div className="flex items-center justify-center h-[250px] text-gray-400 text-sm">No team data</div>
          )}
        </div>
      </div>

      {/* Bottom Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-white rounded-xl shadow-sm border border-gray-100 p-6">
          <h2 className="text-sm font-semibold text-gray-700 mb-4">Recent Activity</h2>
          <div className="space-y-3 max-h-[300px] overflow-y-auto">
            {activities.length === 0 ? (
              <p className="text-gray-400 text-sm">No recent activity</p>
            ) : (
              activities.slice(0, 10).map((activity) => (
                <div key={activity.id} className="flex items-start gap-3 p-2 rounded-lg hover:bg-gray-50">
                  <div className="w-8 h-8 rounded-full bg-blue-100 flex items-center justify-center text-blue-600 text-xs font-medium shrink-0">
                    {activity.user?.fullName?.charAt(0) || 'U'}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm text-gray-700">
                      <span className="font-medium">{activity.user?.fullName}</span>{' '}
                      {activity.action} {activity.entity}
                    </p>
                    <p className="text-xs text-gray-400">{new Date(activity.createdAt).toLocaleString()}</p>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
          <h2 className="text-sm font-semibold text-gray-700 mb-4">Quick Stats</h2>
          <div className="space-y-3">
            <div className="flex items-center justify-between p-3 bg-green-50 rounded-lg">
              <div className="flex items-center gap-2">
                <CheckCircle2 size={16} className="text-green-600" />
                <span className="text-sm text-gray-700">Completed Workflows</span>
              </div>
              <span className="font-bold text-green-600">{stats.completedInstances || 0}</span>
            </div>
            <div className="flex items-center justify-between p-3 bg-amber-50 rounded-lg">
              <div className="flex items-center gap-2">
                <Clock size={16} className="text-amber-600" />
                <span className="text-sm text-gray-700">Pending Approvals</span>
              </div>
              <span className="font-bold text-amber-600">{stats.pendingApprovals || 0}</span>
            </div>
            <div className="flex items-center justify-between p-3 bg-blue-50 rounded-lg">
              <div className="flex items-center gap-2">
                <CheckSquare size={16} className="text-blue-600" />
                <span className="text-sm text-gray-700">Completed Tasks</span>
              </div>
              <span className="font-bold text-blue-600">{stats.completedTasks || 0}</span>
            </div>
            <div className="flex items-center justify-between p-3 bg-red-50 rounded-lg">
              <div className="flex items-center gap-2">
                <AlertTriangle size={16} className="text-red-500" />
                <span className="text-sm text-gray-700">Overdue Tasks</span>
              </div>
              <span className="font-bold text-red-500">
                {tasks.filter(t => t.dueDate && new Date(t.dueDate) < new Date() && t.status !== 'DONE').length}
              </span>
            </div>
            <div className="flex items-center justify-between p-3 bg-purple-50 rounded-lg">
              <div className="flex items-center gap-2">
                <FolderGit2 size={16} className="text-purple-600" />
                <span className="text-sm text-gray-700">Active Projects</span>
              </div>
              <span className="font-bold text-purple-600">{projects.filter(p => p.status === 'ACTIVE').length}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
