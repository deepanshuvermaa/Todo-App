import React, { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import Screen, { ScreenAction, ScreenSearch } from '@/components/Screen';
import useAppStore from '@/store/useAppStore';
import { fetchLinkPreview, normalizeUrl } from '@/services/linkPreviewService';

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
    <Screen title="Links" meta={`${links.length} saved`}>
      <form onSubmit={handleAddLink} className="life-toolbar">
        <div className="life-add">
          <input
            type="text"
            value={urlInput}
            onChange={(event) => {
              setUrlInput(event.target.value);
              if (errorMsg) setErrorMsg('');
            }}
            placeholder="Paste a URL"
            aria-label="Bookmark URL"
          />
        </div>
        <select
          className="life-select"
          aria-label="Category"
          value={newCategory || 'personal'}
          onChange={(event) => setNewCategory(event.target.value === 'personal' ? '' : event.target.value)}
        >
          {categories.slice(2).map((cat) => (
            <option key={cat} value={cat}>{cat.charAt(0).toUpperCase() + cat.slice(1)}</option>
          ))}
        </select>
        <ScreenAction
          type="submit"
          label={isProcessing ? 'Saving…' : 'Save'}
          primary
          disabled={isProcessing || !urlInput.trim()}
        />
        {errorMsg && <p className="life-quiet">{errorMsg}</p>}
      </form>

      {links.length > 0 && (
        <div className="life-toolbar">
          <div className="life-chips">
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
                  type="button"
                  className={`life-chip${active ? ' is-active' : ''}`}
                  onClick={() => setSelectedCategory(cat)}
                >
                  {cat === 'all' ? 'All' : cat.charAt(0).toUpperCase() + cat.slice(1)}
                  {count > 0 ? ` ${count}` : ''}
                </button>
              );
            })}
          </div>
          <ScreenSearch
            label="Filter links"
            placeholder="Filter links"
            value={searchTerm}
            onChange={setSearchTerm}
          />
        </div>
      )}

      {filteredLinks.length === 0 ? (
        <p className="life-quiet">
          {links.length === 0 ? 'No links saved yet. Paste a URL and it stays here.' : 'No links match this filter.'}
        </p>
      ) : (
        <div>
          {filteredLinks.map((link) => {
            const href = normalizeUrl(link.url);
            const domain = link.domain || (() => {
              try { return new URL(href).hostname.replace(/^www\./, ''); } catch { return href; }
            })();

            return (
              <div key={link.id} className="life-plain-row" style={{ alignItems: 'flex-start', padding: '10px 0' }}>
                <a
                  href={href}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => visitLink(link.id)}
                  className="min-w-0 flex-1"
                  style={{ color: 'inherit', textDecoration: 'none' }}
                >
                  <strong>{link.title || domain}</strong>
                  <p className="life-quiet">
                    {[domain, link.category || 'personal', link.isBookmarked ? 'Pinned' : null]
                      .filter(Boolean)
                      .join(' · ')}
                  </p>
                  {link.description && <p className="life-quiet">{link.description}</p>}
                </a>
                <div className="flex items-center gap-2 shrink-0">
                  <button type="button" className="life-text-btn" onClick={() => toggleBookmark(link.id)}>
                    {link.isBookmarked ? 'Unpin' : 'Pin'}
                  </button>
                  <button type="button" className="life-text-btn" onClick={() => handleCopy(link.id, href)}>
                    {copiedId === link.id ? 'Copied' : 'Copy'}
                  </button>
                  <button type="button" className="life-text-btn" onClick={() => deleteLink(link.id)}>
                    Delete
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </Screen>
  );
};

export default LinkManager;
