import React, { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Heading, Text } from '@astryxdesign/core/Text';
import { Card } from '@astryxdesign/core/Card';
import { Button } from '@astryxdesign/core/Button';
import { TextInput } from '@astryxdesign/core/TextInput';
import { Selector } from '@astryxdesign/core/Selector';
import { Banner } from '@astryxdesign/core/Banner';
import { EmptyState } from '@astryxdesign/core/EmptyState';
import { motion } from 'framer-motion';
import useAppStore from '@/store/useAppStore';
import { fetchLinkPreview, normalizeUrl } from '@/services/linkPreviewService';
import {
  Link2, Star, Trash2, ExternalLink, Copy, Check,
  Globe, Search, Plus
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
    <div className="link-manager space-y-6 pb-10">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-1">
          <Heading level={1} weight="bold">Web Library</Heading>
          <Text type="supporting" color="secondary">
            Curated visual bookmarks with automatic edge previews · <span className="font-mono">{links.length} saved</span>
          </Text>
        </div>

        <div className="w-full sm:w-64">
          <TextInput
            label="Filter library"
            isLabelHidden
            value={searchTerm}
            onChange={(val) => setSearchTerm(val)}
            placeholder="Filter library..."
            startIcon={Search}
            size="sm"
            hasClear
          />
        </div>
      </div>

      {/* Spotlight URL Bar */}
      <Card elevation="low" padding={3}>
        <form onSubmit={handleAddLink} className="space-y-2">
          <div className="flex flex-col sm:flex-row gap-2 items-stretch sm:items-center">
            <div className="flex-1 min-w-0">
              <TextInput
                label="Bookmark URL"
                isLabelHidden
                value={urlInput}
                onChange={(val) => {
                  setUrlInput(val);
                  if (errorMsg) setErrorMsg('');
                }}
                placeholder="Paste any URL — automatically captures preview card, title & favicon..."
                startIcon={Link2}
                hasClear
              />
            </div>

            <div className="sm:w-36 shrink-0">
              <Selector
                label="Category"
                isLabelHidden
                value={newCategory || 'personal'}
                onChange={(val) => setNewCategory(val === 'personal' ? '' : (val || ''))}
                options={categories.slice(2).map((cat) => ({
                  value: cat,
                  label: cat.charAt(0).toUpperCase() + cat.slice(1)
                }))}
              />
            </div>

            <Button
              type="submit"
              label={isProcessing ? 'Fetching...' : 'Save URL'}
              icon={<Plus size={16} />}
              variant="primary"
              isLoading={isProcessing}
              isDisabled={isProcessing || !urlInput.trim()}
              onClick={handleAddLink}
            />
          </div>
          {errorMsg && <Banner status="error" container="card" title={errorMsg} />}
        </form>
      </Card>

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
            <Button
              key={cat}
              label={`${cat === 'all' ? 'All Spaces' : cat.charAt(0).toUpperCase() + cat.slice(1)}${count > 0 ? ` (${count})` : ''}`}
              variant={active ? 'primary' : 'secondary'}
              size="sm"
              onClick={() => setSelectedCategory(cat)}
            />
          );
        })}
      </div>

      {/* Curated Visual Bookmark Grid */}
      {filteredLinks.length === 0 ? (
        <Card elevation="low" padding={6}>
          <EmptyState
            title="Your reading space is empty"
            description="Paste any article, repository, or inspiration link above to build a visual library."
            icon={<Link2 size={24} />}
          />
        </Card>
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
