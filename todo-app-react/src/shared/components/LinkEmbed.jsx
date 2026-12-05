import React, { useState } from 'react';
import { Link2, Clipboard, X, ExternalLink, Globe, Loader2 } from 'lucide-react';
import { fetchLinkPreview, normalizeUrl } from '@/services/linkPreviewService';

const LinkEmbed = ({ onLinkEmbed, className = '' }) => {
  const [isProcessing, setIsProcessing] = useState(false);
  const [showUrlInput, setShowUrlInput] = useState(false);
  const [url, setUrl] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const processUrl = async (raw) => {
    const normalized = normalizeUrl(raw);
    if (!normalized) return;

    try {
      new URL(normalized);
    } catch {
      setErrorMsg('Please enter a valid URL');
      return;
    }

    setErrorMsg('');
    setIsProcessing(true);
    try {
      const metadata = await fetchLinkPreview(normalized);
      onLinkEmbed(metadata);
      setUrl('');
      setShowUrlInput(false);
    } catch {
      setErrorMsg('Could not process link');
    } finally {
      setIsProcessing(false);
    }
  };

  const handleUrlSubmit = (e) => {
    e.preventDefault();
    processUrl(url);
  };

  const handlePaste = async () => {
    try {
      if (!navigator.clipboard) {
        setShowUrlInput(true);
        return;
      }
      const clipboardText = await navigator.clipboard.readText();
      if (clipboardText && (clipboardText.includes('.') || clipboardText.startsWith('http'))) {
        await processUrl(clipboardText);
      } else {
        setShowUrlInput(true);
      }
    } catch {
      setShowUrlInput(true);
    }
  };

  return (
    <div className={`link-embed relative ${className}`}>
      {!showUrlInput ? (
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => setShowUrlInput(true)}
            className="p-2 rounded-lg text-gray-600 dark:text-gray-300 hover:text-indigo-600 dark:hover:text-indigo-400 hover:bg-gray-100 dark:hover:bg-white/[0.06] transition"
            title="Embed clickable link preview"
          >
            <Link2 size={16} />
          </button>

          <button
            type="button"
            onClick={handlePaste}
            className="p-2 rounded-lg text-gray-600 dark:text-gray-300 hover:text-indigo-600 dark:hover:text-indigo-400 hover:bg-gray-100 dark:hover:bg-white/[0.06] transition"
            title="Paste link from clipboard"
          >
            <Clipboard size={15} />
          </button>
        </div>
      ) : (
        <form onSubmit={handleUrlSubmit} className="flex items-center gap-1.5">
          <input
            type="text"
            value={url}
            onChange={(e) => {
              setUrl(e.target.value);
              if (errorMsg) setErrorMsg('');
            }}
            placeholder="Paste URL (e.g. linear.app)"
            className="w-52 px-2.5 py-1.5 text-xs border border-gray-300 dark:border-white/15 rounded-lg bg-white dark:bg-[#181C27] text-gray-900 dark:text-white focus:outline-none focus:border-indigo-500"
            disabled={isProcessing}
            autoFocus
          />
          <button
            type="submit"
            disabled={!url.trim() || isProcessing}
            className="px-2.5 py-1.5 bg-indigo-600 text-white rounded-lg hover:bg-indigo-500 disabled:opacity-50 text-xs font-semibold inline-flex items-center gap-1"
          >
            {isProcessing ? <Loader2 size={13} className="animate-spin" /> : 'Embed'}
          </button>
          <button
            type="button"
            onClick={() => {
              setShowUrlInput(false);
              setUrl('');
              setErrorMsg('');
            }}
            className="p-1.5 text-gray-400 hover:text-gray-700 dark:hover:text-gray-200"
          >
            <X size={14} />
          </button>
          {errorMsg && <span className="text-[11px] text-rose-500">{errorMsg}</span>}
        </form>
      )}
    </div>
  );
};

export const LinkPreview = ({ linkData, onRemove, className = '' }) => {
  const href = normalizeUrl(linkData.url);

  return (
    <div
      className={`group relative bg-gray-50 dark:bg-[#181C27] border border-gray-200/80 dark:border-white/[0.08] rounded-xl overflow-hidden hover:border-indigo-400 transition ${className}`}
    >
      <a
        href={href}
        target="_blank"
        rel="noopener noreferrer"
        className="flex items-stretch gap-3 p-3 text-left"
      >
        {linkData.image ? (
          <img
            src={linkData.image}
            alt=""
            className="w-20 h-16 object-cover rounded-lg flex-shrink-0 bg-gray-200 dark:bg-gray-800"
            onError={(e) => {
              e.currentTarget.style.display = 'none';
            }}
          />
        ) : (
          <div className="w-12 h-12 bg-white dark:bg-[#12151E] border border-gray-200 dark:border-white/[0.08] rounded-lg flex items-center justify-center flex-shrink-0 self-center">
            {linkData.favicon && linkData.favicon.startsWith('http') ? (
              <img src={linkData.favicon} alt="" className="w-5 h-5 rounded" />
            ) : (
              <Globe size={18} className="text-indigo-500" />
            )}
          </div>
        )}

        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-1.5">
            <h4 className="font-semibold text-sm text-gray-900 dark:text-white truncate group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition-colors">
              {linkData.title || linkData.domain}
            </h4>
            <ExternalLink size={12} className="text-gray-400 shrink-0" />
          </div>
          {linkData.description && (
            <p className="text-xs text-gray-500 dark:text-gray-400 line-clamp-2 mt-0.5">
              {linkData.description}
            </p>
          )}
          <div className="flex items-center gap-1.5 mt-1.5 text-[11px] text-indigo-600 dark:text-indigo-400 font-medium truncate">
            {linkData.favicon && linkData.favicon.startsWith('http') && (
              <img src={linkData.favicon} alt="" className="w-3.5 h-3.5 rounded-xs shrink-0" />
            )}
            <span className="truncate">{linkData.domain}</span>
          </div>
        </div>
      </a>

      {onRemove && (
        <button
          type="button"
          onClick={(e) => {
            e.preventDefault();
            e.stopPropagation();
            onRemove();
          }}
          className="absolute top-2 right-2 p-1 rounded-md bg-white/80 dark:bg-black/40 text-gray-400 hover:text-rose-500 transition"
          title="Remove link"
        >
          <X size={13} />
        </button>
      )}
    </div>
  );
};

export default LinkEmbed;
