import React, { useState, useRef, useEffect } from 'react';
import useAppStore from '@/store/useAppStore';
import { runOCR, parseReceiptData } from '@/services/ocrService';
import {
  Upload, Camera, CheckSquare, FileText, DollarSign,
  Copy, Check, Trash2, Loader2, ScanText, Languages, Receipt
} from 'lucide-react';

const RECEIPT_CATEGORIES = [
  'Food & Dining',
  'Shopping',
  'Transport',
  'Utilities',
  'Entertainment',
  'Health',
  'Other'
];

const TextExtraction = () => {
  const { addTask, addNote, addExpense } = useAppStore();

  const [extractedText, setExtractedText] = useState('');
  const [confidence, setConfidence] = useState(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [progress, setProgress] = useState(0);
  const [language, setLanguage] = useState('eng');
  const [history, setHistory] = useState([]);
  const [selectedImage, setSelectedImage] = useState(null);
  const [feedback, setFeedback] = useState('');
  const [copied, setCopied] = useState(false);
  const [receiptDraft, setReceiptDraft] = useState(null);

  useEffect(() => {
    if (!extractedText.trim()) {
      setReceiptDraft(null);
      return;
    }
    const parsed = parseReceiptData(extractedText);
    const amountNum = parseFloat(parsed.amount);
    if (amountNum > 0) {
      setReceiptDraft({
        description: parsed.description || 'Scanned receipt',
        amount: String(parsed.amount),
        category: RECEIPT_CATEGORIES.includes(parsed.category) ? parsed.category : 'Other',
        date: parsed.date || new Date().toISOString().split('T')[0],
        paymentMethod: parsed.paymentMethod || 'card'
      });
    } else {
      setReceiptDraft(null);
    }
  }, [extractedText]);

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

  const notify = (msg) => {
    setFeedback(msg);
    setTimeout(() => setFeedback(''), 3500);
  };

  const processImageFile = async (file, sourceLabel) => {
    if (!file || !file.type.startsWith('image/')) {
      notify('Please select a valid image file');
      return;
    }

    const previewUrl = URL.createObjectURL(file);
    setSelectedImage(previewUrl);
    setIsProcessing(true);
    setProgress(5);
    setFeedback('');

    try {
      const result = await runOCR(file, {
        language,
        onProgress: (pct) => setProgress(pct)
      });

      setExtractedText(result.text);
      setConfidence(result.confidence);

      setHistory((prev) => [
        {
          id: Date.now(),
          timestamp: new Date().toLocaleTimeString(),
          image: previewUrl,
          text: result.text,
          confidence: result.confidence,
          source: sourceLabel
        },
        ...prev.slice(0, 9)
      ]);
    } catch (error) {
      notify('OCR error: ' + error.message);
    } finally {
      setIsProcessing(false);
    }
  };

  const saveAsTasks = async () => {
    if (!extractedText.trim()) return;
    const lines = extractedText
      .split('\n')
      .map((line) => line.replace(/^[•\-\u25a1\u2610\u2713\d.)]+\s*/, '').trim())
      .filter((line) => line.length > 1);

    for (const line of lines) {
      await addTask(line);
    }
    notify(`Created ${lines.length} task${lines.length === 1 ? '' : 's'} from extracted text`);
    setExtractedText('');
  };

  const saveAsNote = async () => {
    if (!extractedText.trim()) return;
    const title = extractedText.split('\n')[0].substring(0, 50) || 'OCR Extracted Note';
    await addNote({
      title,
      content: extractedText,
      folder: 'OCR Extracts',
      tags: ['ocr', 'extracted'],
      updatedAt: new Date().toISOString(),
      createdAt: new Date().toISOString()
    });
    notify('Saved extracted text to Notes');
    setExtractedText('');
  };

  const saveConfirmedReceipt = async () => {
    if (!receiptDraft) return;
    const parsedAmount = parseFloat(receiptDraft.amount);
    if (!parsedAmount || parsedAmount <= 0) {
      notify('Enter a valid amount greater than 0 before saving');
      return;
    }

    await addExpense({
      amount: parsedAmount,
      category: receiptDraft.category,
      description: receiptDraft.description.trim() || 'Scanned receipt',
      date: receiptDraft.date,
      paymentMethod: receiptDraft.paymentMethod || 'card',
      isRecurring: false,
      tags: ['ocr-receipt']
    });
    notify(`Added ₹${parsedAmount.toFixed(2)} (${receiptDraft.category}) to Expenses`);
    setExtractedText('');
    setReceiptDraft(null);
  };

  const sendToExpense = async () => {
    if (!extractedText.trim()) return;
    if (receiptDraft) {
      await saveConfirmedReceipt();
      return;
    }
    const parsed = parseReceiptData(extractedText);
    const parsedAmount = parseFloat(parsed.amount);
    if (!parsedAmount || parsedAmount <= 0) {
      setReceiptDraft({
        description: parsed.description || extractedText.split('\n')[0]?.slice(0, 60) || 'Receipt scan',
        amount: '',
        category: 'Other',
        date: new Date().toISOString().split('T')[0],
        paymentMethod: 'card'
      });
      notify('Enter the receipt total in the review card below to log it');
      return;
    }

    await addExpense({
      amount: parsedAmount,
      category: parsed.category,
      description: parsed.description,
      date: parsed.date,
      paymentMethod: parsed.paymentMethod,
      isRecurring: false,
      tags: ['ocr-receipt']
    });
    notify(`Added ₹${parsedAmount.toFixed(2)} (${parsed.category}) to Expenses`);
    setExtractedText('');
  };

  const handleCopy = () => {
    if (!extractedText) return;
    navigator.clipboard.writeText(extractedText);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  return (
    <div className="text-extraction max-w-[1440px] mx-auto space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-gray-900 dark:text-white">
            Text Extract (OCR)
          </h1>
          <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
            Extract text from receipts, screenshots, notes, or photos and route into Tasks, Notes, or Expenses
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Languages size={15} className="text-gray-400" />
          <select
            value={language}
            onChange={(e) => setLanguage(e.target.value)}
            disabled={isProcessing}
            className="px-3 py-1.5 text-sm border border-gray-200 dark:border-white/[0.1] rounded-xl bg-white dark:bg-[#121215] text-gray-800 dark:text-gray-200"
          >
            {Object.entries(languages).map(([code, name]) => (
              <option key={code} value={code}>
                {name}
              </option>
            ))}
          </select>
        </div>
      </div>

      {feedback && (
        <div className="p-3.5 rounded-xl bg-indigo-50 dark:bg-indigo-500/15 border border-indigo-200 dark:border-indigo-500/30 text-sm font-medium text-indigo-700 dark:text-indigo-300">
          {feedback}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Capture & Preview */}
        <div className="lg:col-span-5 space-y-6">
          <div className="life-panel p-5 space-y-4">
            <h2 className="text-base font-semibold text-gray-900 dark:text-white">Image Input</h2>

            <div className="grid grid-cols-2 gap-3">
              <button
                onClick={() => fileInputRef.current?.click()}
                disabled={isProcessing}
                className="flex flex-col items-center justify-center gap-2 p-5 rounded-xl border border-dashed border-gray-300 dark:border-white/15 hover:border-indigo-500 bg-gray-50/70 dark:bg-[#1A1A1D] transition disabled:opacity-50"
              >
                <Upload size={20} className="text-indigo-600 dark:text-indigo-400" />
                <span className="text-sm font-semibold text-gray-800 dark:text-gray-200">Upload Image</span>
                <span className="text-xs text-gray-500">PNG, JPG, WebP</span>
              </button>

              <button
                onClick={() => cameraInputRef.current?.click()}
                disabled={isProcessing}
                className="flex flex-col items-center justify-center gap-2 p-5 rounded-xl border border-dashed border-gray-300 dark:border-white/15 hover:border-indigo-500 bg-gray-50/70 dark:bg-[#1A1A1D] transition disabled:opacity-50"
              >
                <Camera size={20} className="text-emerald-600 dark:text-emerald-400" />
                <span className="text-sm font-semibold text-gray-800 dark:text-gray-200">Click Photo</span>
                <span className="text-xs text-gray-500">Mobile / Webcam</span>
              </button>
            </div>

            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={(e) => {
                if (e.target.files?.[0]) processImageFile(e.target.files[0], 'Upload');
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
                if (e.target.files?.[0]) processImageFile(e.target.files[0], 'Camera');
                e.target.value = '';
              }}
              className="hidden"
            />

            {isProcessing && (
              <div className="p-4 life-panel-muted space-y-2">
                <div className="flex items-center justify-between text-xs font-semibold text-indigo-600 dark:text-indigo-400">
                  <span className="inline-flex items-center gap-1.5">
                    <Loader2 size={14} className="animate-spin" />
                    Running OCR engine...
                  </span>
                  <span className="font-mono">{progress}%</span>
                </div>
                <div className="h-1.5 bg-gray-200 dark:bg-white/[0.08] rounded-full overflow-hidden">
                  <div className="h-full bg-indigo-600 transition-all duration-200" style={{ width: `${progress}%` }} />
                </div>
              </div>
            )}

            {selectedImage && (
              <div className="rounded-xl overflow-hidden border border-gray-200 dark:border-white/[0.08] bg-black/5">
                <img src={selectedImage} alt="OCR Source" className="w-full max-h-72 object-contain" />
              </div>
            )}
          </div>
        </div>

        {/* Right: Extracted Text + Routing + History */}
        <div className="lg:col-span-7 space-y-6">
          <div className="life-panel p-5 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <ScanText size={18} className="text-indigo-600 dark:text-indigo-400" />
                <h2 className="text-base font-semibold text-gray-900 dark:text-white">Extracted Text</h2>
                {confidence !== null && (
                  <span className="px-2 py-0.5 rounded-md bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 text-xs font-mono font-semibold">
                    {confidence}% confidence
                  </span>
                )}
              </div>

              {extractedText && (
                <div className="flex items-center gap-2">
                  <button
                    onClick={handleCopy}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-gray-100 dark:bg-white/[0.06] text-xs font-medium text-gray-700 dark:text-gray-200"
                  >
                    {copied ? <Check size={13} className="text-emerald-500" /> : <Copy size={13} />}
                    <span>{copied ? 'Copied' : 'Copy'}</span>
                  </button>
                  <button
                    onClick={() => {
                      setExtractedText('');
                      setConfidence(null);
                    }}
                    className="p-1.5 rounded-lg text-gray-400 hover:text-rose-500"
                    title="Clear"
                  >
                    <Trash2 size={15} />
                  </button>
                </div>
              )}
            </div>

            <textarea
              value={extractedText}
              onChange={(e) => setExtractedText(e.target.value)}
              placeholder="Upload or capture an image to extract text here..."
              rows={9}
              className="input-field font-mono text-sm resize-y"
            />

            {receiptDraft && (
              <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/[0.06] p-4 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-xs font-semibold text-emerald-700 dark:text-emerald-300">
                    <Receipt size={14} />
                    <span>Detected Receipt · Review &amp; Confirm</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setReceiptDraft(null)}
                    className="text-[11px] text-zinc-500 hover:text-zinc-800 dark:hover:text-zinc-200"
                  >
                    Dismiss
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <div>
                    <label className="block text-[11px] font-medium text-zinc-600 dark:text-zinc-400 mb-1">
                      Merchant / Description
                    </label>
                    <input
                      type="text"
                      value={receiptDraft.description}
                      onChange={(e) => setReceiptDraft((r) => ({ ...r, description: e.target.value }))}
                      className="input-field text-xs py-1.5"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-medium text-zinc-600 dark:text-zinc-400 mb-1">
                      Total Amount
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      value={receiptDraft.amount}
                      onChange={(e) => setReceiptDraft((r) => ({ ...r, amount: e.target.value }))}
                      placeholder="0.00"
                      className="input-field text-xs py-1.5 font-mono"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-medium text-zinc-600 dark:text-zinc-400 mb-1">
                      Category
                    </label>
                    <select
                      value={receiptDraft.category}
                      onChange={(e) => setReceiptDraft((r) => ({ ...r, category: e.target.value }))}
                      className="input-field text-xs py-1.5"
                    >
                      {RECEIPT_CATEGORIES.map((cat) => (
                        <option key={cat} value={cat}>{cat}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-[11px] font-medium text-zinc-600 dark:text-zinc-400 mb-1">
                      Date
                    </label>
                    <input
                      type="date"
                      value={receiptDraft.date}
                      onChange={(e) => setReceiptDraft((r) => ({ ...r, date: e.target.value }))}
                      className="input-field text-xs py-1.5 font-mono"
                    />
                  </div>
                </div>

                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={saveConfirmedReceipt}
                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold transition"
                  >
                    <Check size={13} />
                    <span>Confirm &amp; Log Expense</span>
                  </button>
                </div>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              <button
                onClick={saveAsTasks}
                disabled={!extractedText.trim()}
                className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-semibold transition disabled:opacity-40"
              >
                <CheckSquare size={15} />
                <span>Create Tasks</span>
              </button>

              <button
                onClick={saveAsNote}
                disabled={!extractedText.trim()}
                className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-gray-900 dark:bg-white text-white dark:text-gray-900 text-sm font-semibold transition disabled:opacity-40"
              >
                <FileText size={15} />
                <span>Save as Note</span>
              </button>

              <button
                onClick={sendToExpense}
                disabled={!extractedText.trim()}
                className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-semibold transition disabled:opacity-40"
              >
                <DollarSign size={15} />
                <span>Sort to Expense</span>
              </button>
            </div>
          </div>

          {history.length > 0 && (
            <div className="life-panel p-5 space-y-3">
              <h3 className="text-base font-semibold text-gray-900 dark:text-white">Recent Scans</h3>
              <div className="space-y-2.5 max-h-64 overflow-y-auto">
                {history.map((item) => (
                  <div
                    key={item.id}
                    onClick={() => {
                      setExtractedText(item.text);
                      setSelectedImage(item.image);
                      setConfidence(item.confidence);
                    }}
                    className="flex items-start gap-3 p-3 rounded-xl bg-gray-50 dark:bg-[#1A1A1D] border border-gray-200/70 dark:border-white/[0.06] hover:border-indigo-400 cursor-pointer transition"
                  >
                    <img src={item.image} alt="" className="w-12 h-12 object-cover rounded-lg shrink-0" />
                    <div className="flex-1 min-w-0">
                      <div className="flex justify-between text-xs text-gray-500 dark:text-gray-400 mb-1">
                        <span className="font-semibold text-gray-700 dark:text-gray-200">{item.source}</span>
                        <span>{item.timestamp}</span>
                      </div>
                      <p className="text-xs text-gray-600 dark:text-gray-300 line-clamp-2 font-mono">{item.text}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default TextExtraction;
