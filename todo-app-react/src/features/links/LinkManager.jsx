import React, { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import useAppStore from '@/store/useAppStore';
import { fetchLinkPreview, normalizeUrl } from '@/services/linkPreviewService';
import {
  Link2, Star, Trash2, ExternalLink, Copy, Check,
  Globe, Search, Plus, Loader2
} from 'lucide-react';

const LinkManager = () => {
  const { links, addLink, updateLink, deleteLink } = useAppStore();
  const [searchParams, setSearchParams] = useSearchParams();

  const [urlInput, setUrlInput] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [newCategory, setNewCategory] = useState('');
  const [copiedId, setCopiedId] = useState(null);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    const sharedUrl = searchParams.get('url');
    const sharedText = searchParams.get('text');
    const extractedFromText = sharedText?.match(/https?:\/\/\S+/)?.[0];
    const incoming = sharedUrl || extractedFromText;
    if (incoming) {
      setUrlInput(incoming);
      setSearchParams({}, { replace: true });
    }
  }, [searchParams, setSearchParams]);

  const categories = ['all', 'pinned', 'work', 'personal', 'resources', 'social', 'news', 'entertainment'];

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

  const visitLink = async (id) => {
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

    if (selectedCategory === 'pinned') return matchesSearch && link.isBookmarked;
    const matchesCategory = selectedCategory === 'all' || link.category === selectedCategory;
    return matchesSearch && matchesCategory;
  });

  return (
    <div className="link-manager max-w-[1440px] mx-auto space-y-6 pb-10">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight text-zinc-900 dark:text-white">
            Web Library
          </h1>
          <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">
            Curated visual bookmarks with automatic edge previews ·{' '}
            <span className="font-mono text-zinc-700 dark:text-zinc-200">{links.length} saved</span>
          </p>
        </div>

        <div className="relative w-full sm:w-64">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Filter library..."
            className="w-full pl-8 pr-3 py-1.5 text-sm border border-zinc-200/90 dark:border-white/[0.1] rounded-xl bg-white dark:bg-[#121216] text-zinc-900 dark:text-white focus:outline-none focus:border-zinc-400"
          />
        </div>
      </div>

      {/* Spotlight URL Bar (Arc / Raindrop style) */}
      <form onSubmit={handleAddLink} className="life-panel p-2.5 sm:p-3 space-y-2">
        <div className="flex flex-col sm:flex-row gap-2">
          <div className="flex-1 flex items-center gap-2 px-3 rounded-xl bg-[#FAF9F5] dark:bg-[#16161B] border border-zinc-200/80 dark:border-white/[0.08] focus-within:border-zinc-400 dark:focus-within:border-white/25">
            <Link2 size={15} className="text-zinc-400 shrink-0" />
            <input
              type="text"
              value={urlInput}
              onChange={(e) => {
                setUrlInput(e.target.value);
                if (errorMsg) setErrorMsg('');
              }}
              placeholder="Paste any URL — automatically captures preview card, title & favicon..."
              className="flex-1 py-2.5 bg-transparent text-sm text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-400 dark:placeholder:text-zinc-500 focus:outline-none min-w-0"
            />
          </div>

          <select
            value={newCategory}
            onChange={(e) => setNewCategory(e.target.value)}
            className="px-3.5 py-2 text-xs font-medium border border-zinc-200 dark:border-white/[0.1] rounded-xl bg-white dark:bg-[#16161B] text-zinc-800 dark:text-zinc-200 sm:w-36"
          >
            <option value="">Personal</option>
            {categories.slice(2).map((cat) => (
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
            {isProcessing ? <Loader2 size={15} className="animate-spin" /> : <Plus size={15} />}
            <span>{isProcessing ? 'Fetching Preview...' : 'Save URL'}</span>
          </button>
        </div>
        {errorMsg && <p className="text-xs text-rose-500 px-2 font-medium">{errorMsg}</p>}
      </form>

      {/* Collection Pill Tabs */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-hide">
        {categories.map((cat) => {
          const active = selectedCategory === cat;
          const count =
            cat === 'all'
              ? links.length
              : cat === 'pinned'
              ? links.filter((l) => l.isBookmarked).length
              : links.filter((l) => l.category === cat).length;

          return (
            <button
              key={cat}
              onClick={() => setSelectedCategory(cat)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold capitalize shrink-0 transition inline-flex items-center gap-1.5 ${
                active
                  ? 'bg-[#141413] text-white dark:bg-[#FAFAFA] dark:text-[#09090B]'
                  : 'bg-white dark:bg-[#121216] border border-zinc-200/80 dark:border-white/[0.08] text-zinc-600 dark:text-zinc-300 hover:border-zinc-300'
              }`}
            >
              <span>{cat === 'all' ? 'All Spaces' : cat}</span>
              {count > 0 && <span className="font-mono text-[10px] opacity-70">{count}</span>}
            </button>
          );
        })}
      </div>

      {/* Curated Visual Bookmark Grid (Zero Sidebar Stats Boxes) */}
      {filteredLinks.length === 0 ? (
        <div className="life-panel p-14 text-center space-y-2">
          <Link2 size={28} className="mx-auto text-zinc-400" />
          <h3 className="font-editorial italic text-2xl text-zinc-900 dark:text-white">
            Your reading space is empty
          </h3>
          <p className="text-sm text-zinc-500 dark:text-zinc-400">
            Paste any article, repository, or inspiration link above to build a visual library.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {filteredLinks.map((link) => {
            const href = normalizeUrl(link.url);
            const domain = link.domain || (() => {
              try { return new URL(href).hostname.replace(/^www\./, ''); } catch { return href; }
            })();
            const faviconUrl =
              link.favicon && link.favicon.startsWith('http')
                ? link.favicon
                : `https://www.google.com/s2/favicons?domain=${encodeURIComponent(domain)}&sz=64`;

            return (
              <motion.div
                key={link.id}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                className="life-panel overflow-hidden flex flex-col justify-between hover:border-zinc-300 dark:hover:border-white/[0.18] transition group"
              >
                {/* Edge OG Preview Banner OR Clean Typographic Domain Cover */}
                <a
                  href={href}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => visitLink(link.id)}
                  className="block h-44 bg-[#FAF9F5] dark:bg-[#18181D] overflow-hidden relative border-b border-zinc-200/70 dark:border-white/[0.06]"
                >
                  {link.image ? (
                    <img
                      src={link.image}
                      alt={link.title || domain}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                      onError={(e) => {
                        e.currentTarget.style.display = 'none';
                      }}
                    />
                  ) : (
                    <div className="w-full h-full flex flex-col items-center justify-center p-6 text-center bg-gradient-to-br from-zinc-100 to-zinc-50 dark:from-[#18181D] dark:to-[#121216]">
                      <img src={faviconUrl} alt="" className="w-8 h-8 rounded-lg mb-2.5" onError={(e) => (e.currentTarget.style.display = 'none')} />
                      <span className="font-mono text-xs uppercase tracking-widest text-zinc-400">
                        {domain}
                      </span>
                    </div>
                  )}

                  <span className="absolute top-3 left-3 px-2 py-0.5 rounded-md bg-black/70 backdrop-blur-md text-white text-[10px] font-medium capitalize">
                    {link.category || 'personal'}
                  </span>
                </a>

                <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                  <div>
                    <a
                      href={href}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={() => visitLink(link.id)}
                      className="flex items-start justify-between gap-2 group/title"
                    >
                      <h3 className="font-semibold text-[15px] text-zinc-900 dark:text-white group-hover/title:underline line-clamp-1">
                        {link.title || domain}
                      </h3>
                      <ExternalLink size={13} className="text-zinc-400 shrink-0 mt-1" />
                    </a>
                    <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1 line-clamp-2 leading-relaxed">
                      {link.description || href}
                    </p>
                  </div>

                  <div className="pt-3 border-t border-zinc-200/60 dark:border-white/[0.06] flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5 text-[11px] font-mono text-zinc-500 dark:text-zinc-400 truncate">
                      <Globe size={11} className="shrink-0" />
                      <span className="truncate">{domain}</span>
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        onClick={() => toggleBookmark(link.id)}
                        className={`p-1.5 rounded-lg transition ${
                          link.isBookmarked
                            ? 'text-amber-500 bg-amber-500/10'
                            : 'text-zinc-400 hover:text-amber-500'
                        }`}
                        title="Pin"
                      >
                        <Star size={14} className={link.isBookmarked ? 'fill-amber-500' : ''} />
                      </button>
                      <button
                        onClick={() => handleCopy(link.id, href)}
                        className="p-1.5 rounded-lg text-zinc-400 hover:text-zinc-900 dark:hover:text-white"
                        title="Copy URL"
                      >
                        {copiedId === link.id ? <Check size={14} className="text-emerald-500" /> : <Copy size={14} />}
                      </button>
                      <button
                        onClick={() => deleteLink(link.id)}
                        className="p-1.5 rounded-lg text-zinc-400 hover:text-rose-500"
                        title="Delete"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </div>
                </div>
              </motion.div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default LinkManager;
