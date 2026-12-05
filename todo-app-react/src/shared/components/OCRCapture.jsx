import React, { useState, useRef } from 'react';
import { Upload, Camera, Copy, Check, X, Loader2 } from 'lucide-react';
import { runOCR } from '@/services/ocrService';

const OCRCapture = ({ onTextExtracted, className = '', compact = false }) => {
  const [isProcessing, setIsProcessing] = useState(false);
  const [progress, setProgress] = useState(0);
  const [previewImage, setPreviewImage] = useState(null);
  const [extractedText, setExtractedText] = useState('');
  const [confidence, setConfidence] = useState(0);
  const [selectedLanguage, setSelectedLanguage] = useState('eng');
  const [showPreview, setShowPreview] = useState(false);
  const [copied, setCopied] = useState(false);

  const fileInputRef = useRef(null);
  const cameraInputRef = useRef(null);

  const languages = {
    eng: 'English',
    hin: 'Hindi',
    fra: 'French',
    deu: 'German',
    spa: 'Spanish',
    ita: 'Italian',
    por: 'Portuguese',
    jpn: 'Japanese'
  };

  const processFile = async (file) => {
    if (!file) return;
    const objectUrl = URL.createObjectURL(file);
    setPreviewImage(objectUrl);
    setShowPreview(true);
    setIsProcessing(true);
    setProgress(5);
    setExtractedText('');

    try {
      const result = await runOCR(file, {
        language: selectedLanguage,
        onProgress: (pct) => setProgress(pct)
      });
      setExtractedText(result.text);
      setConfidence(result.confidence);
      if (onTextExtracted && result.text) {
        onTextExtracted(result.text, result.confidence);
      }
    } catch (error) {
      setExtractedText(`OCR Error: ${error.message}`);
    } finally {
      setIsProcessing(false);
    }
  };

  const handleCopy = () => {
    navigator.clipboard.writeText(extractedText);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  return (
    <div className={`space-y-2 ${className}`}>
      <div className="flex items-center gap-1.5 flex-wrap">
        {!compact && (
          <select
            value={selectedLanguage}
            onChange={(e) => setSelectedLanguage(e.target.value)}
            disabled={isProcessing}
            className="px-2.5 py-1.5 text-xs border border-gray-200 dark:border-white/10 rounded-lg bg-white dark:bg-[#181C27] text-gray-800 dark:text-gray-200"
          >
            {Object.entries(languages).map(([code, name]) => (
              <option key={code} value={code}>
                {name}
              </option>
            ))}
          </select>
        )}

        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          disabled={isProcessing}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold transition disabled:opacity-50"
          title="Upload image for OCR"
        >
          {isProcessing ? <Loader2 size={14} className="animate-spin" /> : <Upload size={14} />}
          <span>{isProcessing ? `${progress}%` : 'OCR Upload'}</span>
        </button>

        <button
          type="button"
          onClick={() => cameraInputRef.current?.click()}
          disabled={isProcessing}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-gray-100 dark:bg-white/[0.08] hover:bg-gray-200 dark:hover:bg-white/[0.12] text-gray-700 dark:text-gray-200 text-xs font-semibold transition disabled:opacity-50"
          title="Capture photo for OCR"
        >
          <Camera size={14} />
          <span>Camera</span>
        </button>
      </div>

      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        onChange={(e) => {
          if (e.target.files?.[0]) processFile(e.target.files[0]);
          e.target.value = '';
        }}
        className="hidden"
      />
      <input
        ref={cameraInputRef}
        type="file"
        accept="image/*"
        capture="environment"
        onChange={(e) => {
          if (e.target.files?.[0]) processFile(e.target.files[0]);
          e.target.value = '';
        }}
        className="hidden"
      />

      {showPreview && previewImage && (
        <div className="p-3 bg-gray-50 dark:bg-[#181C27] border border-gray-200 dark:border-white/[0.08] rounded-xl space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-gray-500 dark:text-gray-400">
              {isProcessing ? `Extracting text (${progress}%)...` : `Extracted (${confidence}% confidence)`}
            </span>
            <button
              type="button"
              onClick={() => setShowPreview(false)}
              className="text-gray-400 hover:text-gray-700 dark:hover:text-gray-200"
            >
              <X size={14} />
            </button>
          </div>

          {extractedText && (
            <div className="space-y-2">
              <pre className="text-xs text-gray-800 dark:text-gray-200 whitespace-pre-wrap max-h-28 overflow-y-auto bg-white dark:bg-[#12151E] p-2 rounded-lg border border-gray-200/70 dark:border-white/[0.06]">
                {extractedText}
              </pre>
              <button
                type="button"
                onClick={handleCopy}
                className="inline-flex items-center gap-1 text-xs font-medium text-indigo-600 dark:text-indigo-400 hover:underline"
              >
                {copied ? <Check size={12} /> : <Copy size={12} />}
                <span>{copied ? 'Copied' : 'Copy text'}</span>
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default OCRCapture;
