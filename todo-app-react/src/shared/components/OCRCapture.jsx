import React, { useState, useRef } from 'react';
import { Upload, Camera, Copy, Check, Loader2 } from 'lucide-react';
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
            className="life-select"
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
          className={compact ? 'life-text-btn' : 'lw-btn lw-btn-primary lw-btn-small'}
          title="Upload image for OCR"
        >
          {isProcessing ? <Loader2 size={14} className="animate-spin" /> : <Upload size={14} />}
          <span>{isProcessing ? `${progress}%` : compact ? 'OCR' : 'OCR Upload'}</span>
        </button>

        <button
          type="button"
          onClick={() => cameraInputRef.current?.click()}
          disabled={isProcessing}
          className={compact ? 'life-text-btn' : 'lw-btn lw-btn-secondary lw-btn-small'}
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
        <div className="life-section">
          <div className="life-block-head">
            <span className="life-quiet">
              {isProcessing ? `Extracting text (${progress}%)...` : `Extracted (${confidence}% confidence)`}
            </span>
            <button
              type="button"
              onClick={() => setShowPreview(false)}
              className="life-text-btn"
            >
              Close
            </button>
          </div>

          {extractedText && (
            <div className="space-y-2">
              <pre className="life-write" style={{ maxHeight: 112, overflow: 'auto', whiteSpace: 'pre-wrap' }}>
                {extractedText}
              </pre>
              <button
                type="button"
                onClick={handleCopy}
                className="life-text-btn"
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
