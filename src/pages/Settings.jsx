import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { getProfile, updateProfile, changePassword } from '../api';
import FormField from '../components/FormField';
import Modal from '../components/Modal';
import { User, Lock, Loader2, Save } from 'lucide-react';

const Settings = () => {
  const [activeTab, setActiveTab] = useState('profile');
  const [profileForm, setProfileForm] = useState({ fullName: '', email: '', phone: '', avatar: '' });
  const [passwordForm, setPasswordForm] = useState({ currentPassword: '', newPassword: '', confirmPassword: '' });
  const [passwordErrors, setPasswordErrors] = useState({});
  const [showPasswordModal, setShowPasswordModal] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);

  const queryClient = useQueryClient();

  const { data: profileData, isLoading } = useQuery({
    queryKey: ['profile'],
    queryFn: getProfile,
    onSuccess: (res) => {
      const user = res?.data?.data;
      if (user) {
        setProfileForm({ fullName: user.fullName || '', email: user.email || '', phone: user.phone || '', avatar: user.avatar || '' });
      }
    },
  });

  const updateProfileMutation = useMutation({
    mutationFn: updateProfile,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['profile'] });
      setSaveSuccess(true);
      setTimeout(() => setSaveSuccess(false), 3000);
    },
  });

  const changePasswordMutation = useMutation({
    mutationFn: changePassword,
    onSuccess: () => {
      setShowPasswordModal(false);
      setPasswordForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
      setPasswordErrors({});
    },
  });

  const handleProfileChange = (e) => setProfileForm({ ...profileForm, [e.target.name]: e.target.value });
  const handlePasswordChange = (e) => {
    setPasswordForm({ ...passwordForm, [e.target.name]: e.target.value });
    if (passwordErrors[e.target.name]) setPasswordErrors({ ...passwordErrors, [e.target.name]: null });
  };

  const handleProfileSubmit = (e) => {
    e.preventDefault();
    updateProfileMutation.mutate(profileForm);
  };

  const validatePassword = () => {
    const errors = {};
    if (!passwordForm.currentPassword) errors.currentPassword = 'Current password is required';
    if (!passwordForm.newPassword) errors.newPassword = 'New password is required';
    else if (passwordForm.newPassword.length < 6) errors.newPassword = 'Password must be at least 6 characters';
    if (passwordForm.newPassword !== passwordForm.confirmPassword) errors.confirmPassword = 'Passwords do not match';
    setPasswordErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handlePasswordSubmit = (e) => {
    e.preventDefault();
    if (!validatePassword()) return;
    changePasswordMutation.mutate({ currentPassword: passwordForm.currentPassword, newPassword: passwordForm.newPassword });
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-800">Settings</h1>
        <p className="text-gray-500">Manage your account and preferences</p>
      </div>

      <div className="flex gap-4 border-b border-gray-200">
        <button onClick={() => setActiveTab('profile')} className={`pb-3 px-1 font-medium flex items-center gap-2 ${activeTab === 'profile' ? 'text-blue-600 border-b-2 border-blue-600' : 'text-gray-500'}`}>
          <User size={16} /> Profile
        </button>
        <button onClick={() => setActiveTab('security')} className={`pb-3 px-1 font-medium flex items-center gap-2 ${activeTab === 'security' ? 'text-blue-600 border-b-2 border-blue-600' : 'text-gray-500'}`}>
          <Lock size={16} /> Security
        </button>
      </div>

      {activeTab === 'profile' && (
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6 max-w-2xl">
          {isLoading ? (
            <div className="text-center py-8 text-gray-400">Loading...</div>
          ) : (
            <form onSubmit={handleProfileSubmit} className="space-y-6">
              <div className="flex items-center gap-4 pb-6 border-b border-gray-100">
                <div className="w-20 h-20 rounded-full bg-blue-500 flex items-center justify-center text-white text-2xl font-bold">
                  {profileForm.fullName?.charAt(0) || 'U'}
                </div>
                <div>
                  <h3 className="font-semibold text-gray-800">{profileForm.fullName}</h3>
                  <p className="text-sm text-gray-400">{profileForm.email}</p>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <FormField label="Full Name" name="fullName" value={profileForm.fullName} onChange={handleProfileChange} placeholder="John Doe" />
                <FormField label="Email" name="email" type="email" value={profileForm.email} onChange={handleProfileChange} placeholder="john@example.com" />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <FormField label="Phone" name="phone" value={profileForm.phone} onChange={handlePasswordChange} placeholder="+1 234 567 890" />
              </div>
              {updateProfileMutation.error && (
                <div className="bg-red-50 text-red-600 p-3 rounded-lg text-sm">
                  {updateProfileMutation.error?.response?.data?.message || 'Failed to update profile'}
                </div>
              )}
              {saveSuccess && (
                <div className="bg-green-50 text-green-600 p-3 rounded-lg text-sm">Profile updated successfully!</div>
              )}
              <div className="flex justify-end">
                <button type="submit" disabled={updateProfileMutation.isPending} className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 text-sm font-medium disabled:opacity-50 flex items-center gap-2">
                  {updateProfileMutation.isPending && <Loader2 size={16} className="animate-spin" />}
                  <Save size={16} /> Save Changes
                </button>
              </div>
            </form>
          )}
        </div>
      )}

      {activeTab === 'security' && (
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6 max-w-2xl space-y-6">
          <div>
            <h3 className="font-semibold text-gray-800 mb-1">Change Password</h3>
            <p className="text-sm text-gray-500">Update your password to keep your account secure</p>
          </div>
          <button onClick={() => setShowPasswordModal(true)} className="px-4 py-2 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50 text-sm font-medium flex items-center gap-2">
            <Lock size={16} /> Change Password
          </button>

          <div className="pt-6 border-t border-gray-100">
            <h3 className="font-semibold text-gray-800 mb-1">Active Sessions</h3>
            <p className="text-sm text-gray-500 mb-3">Manage your active sessions</p>
            <div className="p-4 bg-gray-50 rounded-lg">
              <div className="flex items-center gap-3">
                <div className="w-2 h-2 rounded-full bg-green-500" />
                <div>
                  <p className="text-sm font-medium text-gray-700">Current Session</p>
                  <p className="text-xs text-gray-400">Active now</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Change Password Modal */}
      <Modal isOpen={showPasswordModal} onClose={() => { setShowPasswordModal(false); setPasswordForm({ currentPassword: '', newPassword: '', confirmPassword: '' }); setPasswordErrors({}); }} title="Change Password" size="md">
        <form onSubmit={handlePasswordSubmit} className="space-y-4">
          <FormField label="Current Password" name="currentPassword" type="password" value={passwordForm.currentPassword} onChange={handlePasswordChange} placeholder="Enter current password" required error={passwordErrors.currentPassword} />
          <FormField label="New Password" name="newPassword" type="password" value={passwordForm.newPassword} onChange={handlePasswordChange} placeholder="Enter new password" required error={passwordErrors.newPassword} />
          <FormField label="Confirm New Password" name="confirmPassword" type="password" value={passwordForm.confirmPassword} onChange={handlePasswordChange} placeholder="Confirm new password" required error={passwordErrors.confirmPassword} />
          {changePasswordMutation.error && (
            <div className="bg-red-50 text-red-600 p-3 rounded-lg text-sm">
              {changePasswordMutation.error?.response?.data?.message || 'Failed to change password'}
            </div>
          )}
          <div className="flex justify-end gap-3 pt-4 border-t border-gray-100">
            <button type="button" onClick={() => setShowPasswordModal(false)} className="px-4 py-2 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50 text-sm font-medium">Cancel</button>
            <button type="submit" disabled={changePasswordMutation.isPending} className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 text-sm font-medium disabled:opacity-50 flex items-center gap-2">
              {changePasswordMutation.isPending && <Loader2 size={16} className="animate-spin" />} Update Password
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

export default Settings;
