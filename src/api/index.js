import api from './axios';

// Auth
export const login = (data) => api.post('/auth/login', data);
export const register = (data) => api.post('/auth/register', data);
export const getProfile = () => api.get('/auth/profile');
export const updateProfile = (data) => api.put('/auth/profile', data);
export const changePassword = (data) => api.put('/auth/change-password', data);
export const refreshToken = (token) => api.post('/auth/refresh-token', { refreshToken: token });

// Organizations
export const getOrganizations = () => api.get('/organizations');
export const createOrganization = (data) => api.post('/organizations', data);

// Users
export const getUsers = (params) => api.get('/users', { params });
export const getUser = (id) => api.get(`/users/${id}`);
export const createUser = (data) => api.post('/users', data);
export const updateUser = (id, data) => api.put(`/users/${id}`, data);
export const deactivateUser = (id) => api.patch(`/users/${id}/deactivate`);
export const deleteUser = (id) => api.delete(`/users/${id}`);

// Roles
export const getRoles = () => api.get('/roles');
export const getPermissions = () => api.get('/roles/permissions');
export const createRole = (data) => api.post('/roles', data);
export const updateRole = (id, data) => api.put(`/roles/${id}`, data);
export const deleteRole = (id) => api.delete(`/roles/${id}`);

// Projects
export const getProjects = (params) => api.get('/projects', { params });
export const getProject = (id) => api.get(`/projects/${id}`);
export const createProject = (data) => api.post('/projects', data);
export const updateProject = (id, data) => api.put(`/projects/${id}`, data);
export const deleteProject = (id) => api.delete(`/projects/${id}`);

// Workflows
export const getWorkflows = () => api.get('/workflows');
export const getWorkflow = (id) => api.get(`/workflows/${id}`);
export const createWorkflow = (data) => api.post('/workflows', data);
export const updateWorkflow = (id, data) => api.put(`/workflows/${id}`, data);
export const deleteWorkflow = (id) => api.delete(`/workflows/${id}`);
export const createWorkflowInstance = (id, data) => api.post(`/workflows/${id}/instances`, data);
export const getWorkflowInstances = (params) => api.get('/workflows/instances', { params });
export const getWorkflowInstance = (id) => api.get(`/workflows/instances/${id}`);
export const advanceStep = (instanceId, stepId, data) => api.post(`/workflows/instances/${instanceId}/steps/${stepId}/advance`, data);
export const rejectStep = (instanceId, stepId) => api.post(`/workflows/instances/${instanceId}/steps/${stepId}/reject`);

// Workflow Stepper (project wizard)
export const getStepperCurrentStep = (projectId) => api.get(`/workflows/stepper/project/${projectId}`);
export const submitStepperStep = (instanceId, stepId, formData) => api.post(`/workflows/stepper/instances/${instanceId}/steps/${stepId}/submit`, { formData });

// Tasks
export const getTasks = (params) => api.get('/tasks', { params });
export const getTask = (id) => api.get(`/tasks/${id}`);
export const createTask = (data) => api.post('/tasks', data);
export const updateTask = (id, data) => api.put(`/tasks/${id}`, data);
export const deleteTask = (id) => api.delete(`/tasks/${id}`);

// Comments
export const getComments = (instanceId) => api.get(`/comments/instance/${instanceId}`);
export const createComment = (data) => api.post('/comments', data);
export const updateComment = (id, data) => api.put(`/comments/${id}`, data);
export const deleteComment = (id) => api.delete(`/comments/${id}`);

// Notifications
export const getNotifications = () => api.get('/notifications');
export const getUnreadCount = () => api.get('/notifications/unread-count');
export const markAsRead = (id) => api.patch(`/notifications/${id}/read`);
export const markAllAsRead = () => api.patch('/notifications/read-all');

// Dashboard
export const getDashboardStats = () => api.get('/dashboard/stats');
export const getRecentActivity = () => api.get('/dashboard/activity');
export const getProjectProgress = () => api.get('/dashboard/projects');

// Attachments
export const uploadFiles = (formData, config) => api.post('/attachments', formData, config);
export const getAttachmentsByInstance = (instanceId) => api.get(`/attachments/instance/${instanceId}`);
export const getAttachmentsByComment = (commentId) => api.get(`/attachments/comment/${commentId}`);
export const deleteAttachment = (id) => api.delete(`/attachments/${id}`);

// Search
export const globalSearch = (query, limit) => api.get('/search', { params: { q: query, limit } });

// Performance
export const getTeamMembers = () => api.get('/performance/team');
export const getTeamPerformance = (params) => api.get('/performance/team/overview', { params });
export const getUserPerformance = (userId, params) => api.get(`/performance/user/${userId}`, { params });
export const getDailyBreakdown = (userId, params) => api.get(`/performance/user/${userId}/daily`, { params });
export const getWeeklyBreakdown = (userId, params) => api.get(`/performance/user/${userId}/weekly`, { params });
export const getMonthlyBreakdown = (userId, params) => api.get(`/performance/user/${userId}/monthly`, { params });
