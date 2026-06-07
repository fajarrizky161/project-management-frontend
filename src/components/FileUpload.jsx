import React, { useState, useRef } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { uploadFiles } from '../api';
import { Paperclip, Upload, X, FileText, Image, File, Trash2, Loader2 } from 'lucide-react';

const FileIcon = ({ mimetype }) => {
  if (mimetype?.startsWith('image/')) return <Image size={16} className="text-blue-500" />;
  if (mimetype === 'application/pdf') return <FileText size={16} className="text-red-500" />;
  return <File size={16} className="text-gray-400" />;
};

const formatSize = (bytes) => {
  if (!bytes) return '';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
};

const FileUpload = ({ instanceId, commentId, onUploaded, existingAttachments = [] }) => {
  const [dragOver, setDragOver] = useState(false);
  const [selectedFiles, setSelectedFiles] = useState([]);
  const fileInputRef = useRef(null);
  const queryClient = useQueryClient();

  const uploadMutation = useMutation({
    mutationFn: (formData) => uploadFiles(formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
      onUploadProgress: (progressEvent) => {
        const percent = Math.round((progressEvent.loaded * 100) / progressEvent.total);
        // Could add progress state here
      },
    }),
    onSuccess: (response) => {
      setSelectedFiles([]);
      queryClient.invalidateQueries({ queryKey: ['attachments'] });
      onUploaded?.(response.data?.data);
    },
  });

  const handleFiles = (files) => {
    const newFiles = Array.from(files).map(file => ({
      file,
      id: `local-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      preview: file.type.startsWith('image/') ? URL.createObjectURL(file) : null,
    }));
    setSelectedFiles(prev => [...prev, ...newFiles]);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setDragOver(false);
    if (e.dataTransfer.files.length > 0) {
      handleFiles(e.dataTransfer.files);
    }
  };

  const removeSelected = (id) => {
    setSelectedFiles(prev => {
      const item = prev.find(f => f.id === id);
      if (item?.preview) URL.revokeObjectURL(item.preview);
      return prev.filter(f => f.id !== id);
    });
  };

  const handleUpload = () => {
    if (selectedFiles.length === 0) return;
    const formData = new FormData();
    selectedFiles.forEach(f => formData.append('files', f.file));
    if (instanceId) formData.append('instanceId', instanceId);
    if (commentId) formData.append('commentId', commentId);
    uploadMutation.mutate(formData);
  };

  return (
    <div className="space-y-3">
      {/* Drop Zone */}
      <div
        className={`border-2 border-dashed rounded-xl p-6 text-center transition-all cursor-pointer ${
          dragOver
            ? 'border-purple-400 bg-purple-50'
            : 'border-gray-200 hover:border-gray-300 hover:bg-gray-50'
        }`}
        onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
        onDragLeave={() => setDragOver(false)}
        onDrop={handleDrop}
        onClick={() => fileInputRef.current?.click()}
      >
        <input
          ref={fileInputRef}
          type="file"
          multiple
          className="hidden"
          onChange={(e) => e.target.files?.length && handleFiles(e.target.files)}
        />
        <Upload size={24} className={`mx-auto mb-2 ${dragOver ? 'text-purple-500' : 'text-gray-300'}`} />
        <p className="text-sm text-gray-500">
          <span className="text-purple-600 font-medium">Click to upload</span> or drag and drop
        </p>
        <p className="text-xs text-gray-400 mt-1">PDF, DOC, XLS, Images, ZIP — Max 10MB each</p>
      </div>

      {/* Selected Files Preview */}
      {selectedFiles.length > 0 && (
        <div className="space-y-2">
          {selectedFiles.map((f) => (
            <div key={f.id} className="flex items-center gap-3 p-2 bg-gray-50 rounded-lg">
              {f.preview ? (
                <img src={f.preview} alt="" className="w-10 h-10 rounded object-cover" />
              ) : (
                <div className="w-10 h-10 rounded bg-gray-100 flex items-center justify-center">
                  <FileIcon mimetype={f.file.type} />
                </div>
              )}
              <div className="flex-1 min-w-0">
                <p className="text-sm text-gray-700 truncate">{f.file.name}</p>
                <p className="text-xs text-gray-400">{formatSize(f.file.size)}</p>
              </div>
              <button
                onClick={(e) => { e.stopPropagation(); removeSelected(f.id); }}
                className="p-1 rounded hover:bg-gray-200 text-gray-400 hover:text-red-500"
              >
                <X size={14} />
              </button>
            </div>
          ))}
          <button
            onClick={(e) => { e.stopPropagation(); handleUpload(); }}
            disabled={uploadMutation.isPending}
            className="w-full py-2 bg-purple-600 text-white rounded-lg text-sm font-medium hover:bg-purple-700 disabled:opacity-50 flex items-center justify-center gap-2"
          >
            {uploadMutation.isPending ? (
              <><Loader2 size={14} className="animate-spin" /> Uploading...</>
            ) : (
              <><Upload size={14} /> Upload {selectedFiles.length} file{selectedFiles.length !== 1 ? 's' : ''}</>
            )}
          </button>
        </div>
      )}

      {/* Existing Attachments */}
      {existingAttachments.length > 0 && (
        <div className="space-y-1.5">
          <p className="text-xs font-medium text-gray-500 flex items-center gap-1">
            <Paperclip size={12} /> Attachments ({existingAttachments.length})
          </p>
          {existingAttachments.map((att) => (
            <div key={att.id} className="flex items-center gap-2 p-2 bg-gray-50 rounded-lg group">
              <FileIcon mimetype={att.mimetype} />
              <div className="flex-1 min-w-0">
                <p className="text-xs text-gray-700 truncate">{att.filename}</p>
                <p className="text-[10px] text-gray-400">{formatSize(att.size)}</p>
              </div>
              <a
                href={`http://localhost:3000${att.path}`}
                target="_blank"
                rel="noopener noreferrer"
                className="text-xs text-blue-500 hover:text-blue-700"
                onClick={(e) => e.stopPropagation()}
              >
                View
              </a>
            </div>
          ))}
        </div>
      )}

      {uploadMutation.error && (
        <p className="text-xs text-red-500">
          {uploadMutation.error?.response?.data?.message || 'Upload failed'}
        </p>
      )}
    </div>
  );
};

export default FileUpload;
