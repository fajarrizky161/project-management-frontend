import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { globalSearch } from '../api';
import {
  Search, X, FolderGit2, CheckSquare, Workflow, User, MessageSquare,
  Loader2, ArrowRight,
} from 'lucide-react';

const ENTITY_CONFIG = {
  projects: { icon: FolderGit2, label: 'Projects', color: 'text-blue-500', path: (id) => `/projects/${id}` },
  tasks: { icon: CheckSquare, label: 'Tasks', color: 'text-amber-500', path: (id) => `/tasks` },
  workflows: { icon: Workflow, label: 'Workflows', color: 'text-purple-500', path: (id) => `/workflows` },
  users: { icon: User, label: 'Users', color: 'text-green-500', path: (id) => `/users` },
  comments: { icon: MessageSquare, label: 'Comments', color: 'text-pink-500', path: (id) => `/workflows` },
};

const GlobalSearch = ({ isOpen, onClose }) => {
  const [query, setQuery] = useState('');
  const [debouncedQuery, setDebouncedQuery] = useState('');
  const inputRef = useRef(null);
  const navigate = useNavigate();

  useEffect(() => {
    if (isOpen) {
      setTimeout(() => inputRef.current?.focus(), 100);
    } else {
      setQuery('');
      setDebouncedQuery('');
    }
  }, [isOpen]);

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedQuery(query), 300);
    return () => clearTimeout(timer);
  }, [query]);

  const { data, isLoading } = useQuery({
    queryKey: ['global-search', debouncedQuery],
    queryFn: () => globalSearch(debouncedQuery),
    enabled: debouncedQuery.length >= 2,
  });

  const results = data?.data?.data || {};
  const hasResults = Object.values(results).some(arr => arr.length > 0);
  const totalResults = Object.values(results).reduce((sum, arr) => sum + arr.length, 0);

  const handleSelect = useCallback((entity, id) => {
    const config = ENTITY_CONFIG[entity];
    if (config) {
      navigate(config.path(id));
      onClose();
    }
  }, [navigate, onClose]);

  // Keyboard shortcut: Ctrl+K or Cmd+K
  useEffect(() => {
    const handleKeyDown = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
        e.preventDefault();
        if (!isOpen) onClose(); // parent will toggle
      }
      if (e.key === 'Escape' && isOpen) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center pt-[15vh]">
      {/* Backdrop */}
      <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={onClose} />

      {/* Search Modal */}
      <div className="relative w-full max-w-xl bg-white rounded-2xl shadow-2xl border border-gray-200 overflow-hidden">
        {/* Search Input */}
        <div className="flex items-center gap-3 px-5 py-4 border-b border-gray-100">
          <Search size={20} className="text-gray-400 shrink-0" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search projects, tasks, workflows, users..."
            className="flex-1 text-sm text-gray-800 placeholder-gray-400 outline-none bg-transparent"
          />
          {isLoading && <Loader2 size={16} className="text-gray-400 animate-spin" />}
          {query && (
            <button onClick={() => setQuery('')} className="p-1 rounded hover:bg-gray-100 text-gray-400">
              <X size={14} />
            </button>
          )}
          <kbd className="hidden sm:inline-flex items-center gap-0.5 px-2 py-0.5 bg-gray-100 rounded text-[10px] text-gray-400 font-mono">
            ESC
          </kbd>
        </div>

        {/* Results */}
        <div className="max-h-[400px] overflow-y-auto">
          {debouncedQuery.length < 2 ? (
            <div className="py-12 text-center">
              <Search size={32} className="mx-auto text-gray-200 mb-3" />
              <p className="text-sm text-gray-400">Type at least 2 characters to search</p>
              <p className="text-xs text-gray-300 mt-1">Press <kbd className="px-1.5 py-0.5 bg-gray-100 rounded text-[10px] font-mono">Ctrl+K</kbd> to search</p>
            </div>
          ) : isLoading ? (
            <div className="py-12 text-center">
              <Loader2 size={24} className="mx-auto text-gray-300 animate-spin mb-2" />
              <p className="text-sm text-gray-400">Searching...</p>
            </div>
          ) : !hasResults ? (
            <div className="py-12 text-center">
              <Search size={32} className="mx-auto text-gray-200 mb-3" />
              <p className="text-sm text-gray-400">No results for "{debouncedQuery}"</p>
            </div>
          ) : (
            <div className="py-2">
              {Object.entries(ENTITY_CONFIG).map(([key, config]) => {
                const items = results[key] || [];
                if (items.length === 0) return null;
                const Icon = config.icon;

                return (
                  <div key={key}>
                    <div className="px-5 py-2 flex items-center gap-2">
                      <Icon size={14} className={config.color} />
                      <span className="text-xs font-semibold text-gray-500 uppercase tracking-wider">
                        {config.label} ({items.length})
                      </span>
                    </div>
                    {items.map((item) => (
                      <button
                        key={item.id}
                        onClick={() => handleSelect(key, item.id)}
                        className="w-full flex items-center gap-3 px-5 py-2.5 hover:bg-gray-50 text-left transition-colors group"
                      >
                        <Icon size={16} className={`${config.color} shrink-0`} />
                        <div className="flex-1 min-w-0">
                          <p className="text-sm text-gray-700 truncate">
                            {item.name || item.title || item.fullName || item.content?.slice(0, 60)}
                          </p>
                          <p className="text-xs text-gray-400 truncate">
                            {item.code || item.status || item.email || item.description || ''}
                          </p>
                        </div>
                        <ArrowRight size={14} className="text-gray-300 group-hover:text-gray-500 shrink-0" />
                      </button>
                    ))}
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-5 py-2.5 border-t border-gray-100 flex items-center justify-between">
          <span className="text-[10px] text-gray-400">
            {totalResults > 0 && `${totalResults} result${totalResults !== 1 ? 's' : ''} found`}
          </span>
          <div className="flex items-center gap-3 text-[10px] text-gray-400">
            <span className="flex items-center gap-1"><kbd className="px-1 py-0.5 bg-gray-100 rounded font-mono">↑↓</kbd> Navigate</span>
            <span className="flex items-center gap-1"><kbd className="px-1 py-0.5 bg-gray-100 rounded font-mono">↵</kbd> Select</span>
            <span className="flex items-center gap-1"><kbd className="px-1 py-0.5 bg-gray-100 rounded font-mono">Esc</kbd> Close</span>
          </div>
        </div>
      </div>
    </div>
  );
};

export default GlobalSearch;
