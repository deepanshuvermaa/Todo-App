import React, { useState } from 'react';
import { motion } from 'framer-motion';
import useAppStore from '@/store/useAppStore';
import { fetchLinkPreview, normalizeUrl } from '@/services/linkPreviewService';
import {
  Link2, Star, Trash2, ExternalLink, Copy, Check,
  Download, Upload, Globe, Search, Plus, Loader2
} from 'lucide-react';

const LinkManager = () => {
  const { links, addLink, updateLink, deleteLink } = useAppStore();

  const [urlInput, setUrlInput] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [newCategory, setNewCategory] = useState('');
  const [copiedId, setCopiedId] = useState(null);
  const [errorMsg, setErrorMsg] = useState('');

  const categories = ['all', 'work', 'personal', 'resources', 'social', 'news', 'entertainment'];

  const handleAddLink = async (e) => {
    if (e) e.preventDefault();
    if (!urlInput.trim() || isProcessing) return;

    const normalized = normalizeUrl(urlInput);
    try {
      new URL(normalized);
    } catch {
      setErrorMsg('Please enter a valid URL');
      return;
    }

    if (links.some((link) => normalizeUrl(link.url) === normalized)) {
      setErrorMsg('This link is already saved');
      return;
    }

    setErrorMsg('');
    setIsProcessing(true);

    try {
      const metadata = await fetchLinkPreview(normalized);
      await addLink({
        ...metadata,
        category: newCategory || 'personal',
        isBookmarked: false,
        visitCount: 0,
        lastVisited: null,
        addedAt: new Date().toISOString()
      });
      setUrlInput('');
      setNewCategory('');
    } catch (error) {
      setErrorMsg(error.message || 'Failed to save link');
    } finally {
      setIsProcessing(false);
    }
  };

  const toggleBookmark = async (id) => {
    const link = links.find((l) => l.id === id);
    if (!link) return;
    await updateLink(id, { isBookmarked: !link.isBookmarked });
  };

  const visitLink = async (id, url) => {
    const link = links.find((l) => l.id === id);
    if (link) {
      await updateLink(id, {
        visitCount: (link.visitCount || 0) + 1,
        lastVisited: new Date().toISOString()
      });
    }
  };

  const handleCopy = (id, url) => {
    navigator.clipboard.writeText(url);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 1500);
  };

  const filteredLinks = links.filter((link) => {
    const matchesSearch =
      !searchTerm ||
      (link.title || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
      (link.description || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
      (link.domain || '').toLowerCase().includes(searchTerm.toLowerCase());
    const matchesCategory = selectedCategory === 'all' || link.category === selectedCategory;
    return matchesSearch && matchesCategory;
  });

  const exportLinks = () => {
    const dataStr = JSON.stringify(links, null, 2);
    const dataBlob = new Blob([dataStr], { type: 'application/json' });
    const url = URL.createObjectURL(dataBlob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `life-links-${new Date().toISOString().split('T')[0]}.json`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const importLinks = (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async (e) => {
      try {
        const imported = JSON.parse(e.target.result);
        if (Array.isArray(imported)) {
          for (const item of imported) {
            if (item?.url) await addLink(item);
          }
        }
      } catch {
        setErrorMsg('Invalid JSON file');
      }
    };
    reader.readAsText(file);
  };

  return (
    <div className="link-manager max-w-[1440px] mx-auto space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight text-gray-900 dark:text-white">
          Link Manager
        </h1>
        <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
          Save clickable bookmarks with automatic edge previews, favicons, and categories
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-8 space-y-6">
          {/* Add New Link Form */}
          <form onSubmit={handleAddLink} className="life-panel p-5 space-y-3">
            <h2 className="text-base font-semibold text-gray-900 dark:text-white">Save New Link</h2>
            <div className="flex flex-col sm:flex-row gap-2.5">
              <input
                type="text"
                value={urlInput}
                onChange={(e) => {
                  setUrlInput(e.target.value);
                  if (errorMsg) setErrorMsg('');
                }}
                placeholder="Paste any URL (e.g. https://linear.app/homepage/taskmanagement)"
                className="input-field flex-1"
              />

              <select
                value={newCategory}
                onChange={(e) => setNewCategory(e.target.value)}
                className="px-3.5 py-2.5 text-sm border border-gray-200 dark:border-white/[0.1] rounded-xl bg-white dark:bg-[#1A1A1D] text-gray-800 dark:text-gray-200 sm:w-40"
              >
                <option value="">Category</option>
                {categories.slice(1).map((cat) => (
                  <option key={cat} value={cat}>
                    {cat.charAt(0).toUpperCase() + cat.slice(1)}
                  </option>
                ))}
              </select>

              <button
                type="submit"
                disabled={isProcessing || !urlInput.trim()}
                className="btn-primary inline-flex items-center justify-center gap-2 shrink-0 disabled:opacity-50"
              >
                {isProcessing ? <Loader2 size={16} className="animate-spin" /> : <Plus size={16} />}
                <span>{isProcessing ? 'Fetching Preview...' : 'Save Link'}</span>
              </button>
            </div>
            {errorMsg && <p className="text-xs text-rose-500 font-medium">{errorMsg}</p>}
          </form>

          {/* Search & Category Filter */}
          <div className="life-panel p-4 flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search saved links..."
                className="w-full pl-9 pr-3.5 py-2 text-sm border border-gray-200 dark:border-white/[0.1] rounded-xl bg-white dark:bg-[#1A1A1D] text-gray-900 dark:text-white focus:outline-none focus:border-indigo-500"
              />
            </div>

            <select
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              className="px-3.5 py-2 text-sm border border-gray-200 dark:border-white/[0.1] rounded-xl bg-white dark:bg-[#1A1A1D] text-gray-800 dark:text-gray-200"
            >
              {categories.map((cat) => (
                <option key={cat} value={cat}>
                  {cat === 'all' ? 'All Categories' : cat.charAt(0).toUpperCase() + cat.slice(1)}
                </option>
              ))}
            </select>
          </div>

          {/* Rich Clickable Preview Feed */}
          <div className="space-y-4">
            {filteredLinks.length === 0 ? (
              <div className="life-panel p-12 text-center space-y-2">
                <Link2 size={32} className="mx-auto text-gray-400" />
                <h3 className="text-base font-semibold text-gray-900 dark:text-white">No links saved yet</h3>
                <p className="text-sm text-gray-500 dark:text-gray-400">
                  Paste any URL above to automatically fetch a clickable preview card.
                </p>
              </div>
            ) : (
              filteredLinks.map((link) => {
                const href = normalizeUrl(link.url);
                const faviconUrl =
                  link.favicon && link.favicon.startsWith('http')
                    ? link.favicon
                    : `https://www.google.com/s2/favicons?domain=${encodeURIComponent(link.domain || '')}&sz=64`;

                return (
                  <motion.div
                    key={link.id}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="life-panel overflow-hidden hover:border-indigo-400/70 transition group"
                  >
                    <div className="flex flex-col sm:flex-row">
                      {/* Clickable OG Image Preview */}
                      {link.image && (
                        <a
                          href={href}
                          target="_blank"
                          rel="noopener noreferrer"
                          onClick={() => visitLink(link.id, href)}
                          className="sm:w-52 h-40 sm:h-auto shrink-0 bg-gray-100 dark:bg-[#1A1A1D] overflow-hidden block"
                        >
                          <img
                            src={link.image}
                            alt={link.title || link.domain}
                            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                            onError={(e) => {
                              e.currentTarget.parentElement.style.display = 'none';
                            }}
                          />
                        </a>
                      )}

                      <div className="flex-1 p-4 sm:p-5 flex flex-col justify-between min-w-0">
                        <div>
                          <div className="flex items-start justify-between gap-3">
                            <a
                              href={href}
                              target="_blank"
                              rel="noopener noreferrer"
                              onClick={() => visitLink(link.id, href)}
                              className="flex items-center gap-2 min-w-0 group/link"
                            >
                              <img
                                src={faviconUrl}
                                alt=""
                                className="w-4 h-4 rounded-xs shrink-0"
                                onError={(e) => {
                                  e.currentTarget.style.display = 'none';
                                }}
                              />
                              <h3 className="font-semibold text-base text-gray-900 dark:text-white group-hover/link:text-indigo-600 dark:group-hover/link:text-indigo-400 truncate transition-colors">
                                {link.title || link.domain}
                              </h3>
                              <ExternalLink size={14} className="text-gray-400 shrink-0" />
                            </a>

                            <div className="flex items-center gap-1 shrink-0">
                              <button
                                onClick={() => toggleBookmark(link.id)}
                                className={`p-1.5 rounded-lg transition ${
                                  link.isBookmarked
                                    ? 'text-amber-500 bg-amber-50 dark:bg-amber-500/10'
                                    : 'text-gray-400 hover:text-amber-500 hover:bg-gray-100 dark:hover:bg-white/[0.06]'
                                }`}
                                title="Bookmark"
                              >
                                <Star size={16} className={link.isBookmarked ? 'fill-amber-500' : ''} />
                              </button>
                              <button
                                onClick={() => deleteLink(link.id)}
                                className="p-1.5 rounded-lg text-gray-400 hover:text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-500/10 transition"
                                title="Delete link"
                              >
                                <Trash2 size={16} />
                              </button>
                            </div>
                          </div>

                          <p className="text-sm text-gray-600 dark:text-gray-400 mt-1.5 line-clamp-2">
                            {link.description}
                          </p>
                        </div>

                        <div className="mt-4 pt-3 border-t border-gray-100 dark:border-white/[0.06] flex flex-wrap items-center justify-between gap-2">
                          <div className="flex flex-wrap items-center gap-3 text-xs text-gray-500 dark:text-gray-400">
                            <a
                              href={href}
                              target="_blank"
                              rel="noopener noreferrer"
                              onClick={() => visitLink(link.id, href)}
                              className="inline-flex items-center gap-1 text-indigo-600 dark:text-indigo-400 font-medium hover:underline"
                            >
                              <Globe size={12} />
                              <span>{link.domain}</span>
                            </a>
                            <span className="px-2 py-0.5 rounded-md bg-gray-100 dark:bg-white/[0.06] capitalize font-medium">
                              {link.category || 'personal'}
                            </span>
                            <span>{link.visitCount || 0} visits</span>
                          </div>

                          <div className="flex items-center gap-2">
                            <button
                              onClick={() => handleCopy(link.id, href)}
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-medium bg-gray-100 dark:bg-white/[0.06] text-gray-700 dark:text-gray-200 hover:bg-gray-200 dark:hover:bg-white/[0.1] transition"
                            >
                              {copiedId === link.id ? <Check size={13} className="text-emerald-500" /> : <Copy size={13} />}
                              <span>{copiedId === link.id ? 'Copied' : 'Copy'}</span>
                            </button>

                            <a
                              href={href}
                              target="_blank"
                              rel="noopener noreferrer"
                              onClick={() => visitLink(link.id, href)}
                              className="inline-flex items-center gap-1 px-3 py-1 rounded-lg text-xs font-semibold bg-indigo-600 hover:bg-indigo-500 text-white transition"
                            >
                              <span>Open</span>
                              <ExternalLink size={12} />
                            </a>
                          </div>
                        </div>
                      </div>
                    </div>
                  </motion.div>
                );
              })
            )}
          </div>
        </div>

        {/* Right Sidebar Stats & Export */}
        <div className="lg:col-span-4 space-y-6">
          <div className="life-panel p-5 space-y-3">
            <h3 className="text-base font-semibold text-gray-900 dark:text-white">Library Stats</h3>
            <div className="space-y-2.5 text-sm">
              <div className="flex justify-between">
                <span className="text-gray-500 dark:text-gray-400">Total Links</span>
                <span className="font-mono font-semibold text-gray-900 dark:text-white">{links.length}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500 dark:text-gray-400">Bookmarked</span>
                <span className="font-mono font-semibold text-gray-900 dark:text-white">
                  {links.filter((l) => l.isBookmarked).length}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500 dark:text-gray-400">Categories</span>
                <span className="font-mono font-semibold text-gray-900 dark:text-white">
                  {new Set(links.map((l) => l.category)).size}
                </span>
              </div>
            </div>
          </div>

          <div className="life-panel p-5 space-y-3">
            <h3 className="text-base font-semibold text-gray-900 dark:text-white">Backup & Portability</h3>
            <button
              onClick={exportLinks}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-semibold transition"
            >
              <Download size={15} />
              <span>Export Links (JSON)</span>
            </button>

            <label className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-gray-100 dark:bg-white/[0.08] hover:bg-gray-200 dark:hover:bg-white/[0.12] text-gray-800 dark:text-gray-100 text-sm font-semibold cursor-pointer transition">
              <Upload size={15} />
              <span>Import Links</span>
              <input type="file" accept=".json" onChange={importLinks} className="hidden" />
            </label>
          </div>
        </div>
      </div>
    </div>
  );
};

export default LinkManager;
