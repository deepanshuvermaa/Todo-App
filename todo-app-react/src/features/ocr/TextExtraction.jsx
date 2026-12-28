import React, { useState, useRef, useEffect } from 'react';
import Screen, { ScreenAction } from '@/components/Screen';
import useAppStore from '@/store/useAppStore';
import { runOCR, parseReceiptData } from '@/services/ocrService';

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
    <Screen
      title="Scan text"
      meta="Extract text from receipts, screenshots, or photos."
      actions={
        <select
          className="life-select"
          aria-label="OCR language"
          value={language}
          disabled={isProcessing}
          onChange={(event) => setLanguage(event.target.value || 'eng')}
        >
          {Object.entries(languages).map(([code, name]) => (
            <option key={code} value={code}>{name}</option>
          ))}
        </select>
      }
    >

      {feedback && <p className="life-quiet">{feedback}</p>}

      <>
          <section className="life-section">
            <h2>Image</h2>

            <div className="life-plain-row">
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                disabled={isProcessing}
                className="life-text-btn"
              >
                Upload image
              </button>
              <button
                type="button"
                onClick={() => cameraInputRef.current?.click()}
                disabled={isProcessing}
                className="life-text-btn"
              >
                Take photo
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
                <div className="life-plain-row">
                  <span>Reading image</span>
                  <span>{progress}%</span>
                </div>
                <div className="h-1.5 bg-black/10 dark:bg-white/[0.08] overflow-hidden">
                  <div className="h-full bg-current transition-all duration-200" style={{ width: `${progress}%` }} />
                </div>
              </div>
            )}

            {selectedImage && (
              <img src={selectedImage} alt="OCR Source" className="w-full max-h-72 object-contain" />
            )}
          </section>

          <section className="life-section">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <h2>Extracted text</h2>
                {confidence !== null && (
                  <span className="life-quiet">{confidence}%</span>
                )}
              </div>

              {extractedText && (
                <div className="flex items-center gap-2">
                  <button type="button" className="life-text-btn" onClick={handleCopy}>
                    {copied ? 'Copied' : 'Copy'}
                  </button>
                  <button
                    type="button"
                    className="life-text-btn"
                    onClick={() => {
                      setExtractedText('');
                      setConfidence(null);
                    }}
                  >
                    Clear
                  </button>
                </div>
              )}
            </div>

            <textarea
              className="life-write"
              value={extractedText}
              onChange={(event) => setExtractedText(event.target.value)}
              placeholder="Upload or capture an image to extract text here"
              rows={9}
              aria-label="Extracted text"
            />

            {receiptDraft && (
              <div className="life-section">
                <div className="space-y-3">
                  <div className="life-block-head">
                    <div className="life-quiet">Detected receipt</div>
                    <button type="button" className="life-text-btn" onClick={() => setReceiptDraft(null)}>
                      Dismiss
                    </button>
                  </div>

                  <div className="life-toolbar">
                    <input
                      className="input-field"
                      value={receiptDraft.description}
                      onChange={(event) => setReceiptDraft((r) => ({ ...r, description: event.target.value }))}
                      aria-label="Merchant"
                      placeholder="Merchant"
                    />
                    <input
                      className="input-field"
                      value={receiptDraft.amount}
                      onChange={(event) => setReceiptDraft((r) => ({ ...r, amount: event.target.value }))}
                      aria-label="Amount"
                      placeholder="0.00"
                    />
                    <select
                      className="life-select"
                      aria-label="Category"
                      value={receiptDraft.category}
                      onChange={(event) => setReceiptDraft((r) => ({ ...r, category: event.target.value || 'Other' }))}
                    >
                      {RECEIPT_CATEGORIES.map((cat) => (
                        <option key={cat} value={cat}>{cat}</option>
                      ))}
                    </select>
                    <input
                      type="date"
                      value={receiptDraft.date}
                      onChange={(e) => setReceiptDraft((r) => ({ ...r, date: e.target.value }))}
                      className="life-select"
                      aria-label="Date"
                    />
                  </div>

                  <ScreenAction label="Log expense" primary onClick={saveConfirmedReceipt} />
                </div>
              </div>
            )}

            <div className="life-toolbar">
              <button type="button" className="lw-btn lw-btn-primary lw-btn-small" disabled={!extractedText.trim()} onClick={saveAsTasks}>
                Create tasks
              </button>
              <button type="button" className="lw-btn lw-btn-secondary lw-btn-small" disabled={!extractedText.trim()} onClick={saveAsNote}>
                Save as note
              </button>
              <button type="button" className="lw-btn lw-btn-secondary lw-btn-small" disabled={!extractedText.trim()} onClick={sendToExpense}>
                Sort to expense
              </button>
            </div>
          </section>

          {history.length > 0 && (
            <section className="life-section">
              <h2>Recent scans</h2>
              <div className="space-y-2.5 max-h-64 overflow-y-auto">
                {history.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setExtractedText(item.text);
                      setSelectedImage(item.image);
                      setConfidence(item.confidence);
                    }}
                    className="life-plain-block"
                  >
                    <div className="life-plain-row">
                      <strong>{item.source}</strong>
                      <span className="meta">{item.timestamp}</span>
                    </div>
                    <p className="life-quiet">{item.text}</p>
                  </button>
                ))}
              </div>
            </section>
          )}
      </>
    </Screen>
  );
};

export default TextExtraction;
