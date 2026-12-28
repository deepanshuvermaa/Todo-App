import React, { useState, useEffect, useRef } from 'react';
import { motion } from 'framer-motion';
import VoiceButton from '@/shared/components/VoiceButton';
import { runOCR, parseReceiptData } from '@/services/ocrService';
import { Upload, Camera, Loader2, ScanText, CheckCircle2, Layers } from 'lucide-react';

const ExpenseForm = ({ expense, categories, onSubmit, onBatchSubmit, onCancel }) => {
  const [formData, setFormData] = useState({
    amount: '',
    category: categories[0],
    description: '',
    date: new Date().toISOString().split('T')[0],
    paymentMethod: 'cash',
    isRecurring: false,
    tags: ''
  });

  const [isScanning, setIsScanning] = useState(false);
  const [scanProgress, setScanProgress] = useState(0);
  const [scanPreview, setScanPreview] = useState(null);
  const [ocrResult, setOcrResult] = useState(null);
  const [scanStatus, setScanStatus] = useState('');

  const fileInputRef = useRef(null);
  const cameraInputRef = useRef(null);

  useEffect(() => {
    if (expense) {
      setFormData({
        amount: expense.amount.toString(),
        category: expense.category,
        description: expense.description,
        date: expense.date,
        paymentMethod: expense.paymentMethod || 'cash',
        isRecurring: expense.isRecurring || false,
        tags: expense.tags ? expense.tags.join(', ') : ''
      });
    }
  }, [expense]);

  const handleReceiptScan = async (file) => {
    if (!file || !file.type.startsWith('image/')) return;
    setScanPreview(URL.createObjectURL(file));
    setIsScanning(true);
    setScanProgress(5);
    setScanStatus('Extracting receipt fields...');
    setOcrResult(null);

    try {
      const { text, confidence } = await runOCR(file, {
        language: 'eng',
        onProgress: (pct) => setScanProgress(pct)
      });

      const parsed = parseReceiptData(text);
      setOcrResult({ ...parsed, confidence });

      setFormData((prev) => ({
        ...prev,
        amount: parsed.amount || prev.amount,
        category: categories.includes(parsed.category) ? parsed.category : prev.category,
        description: parsed.description || prev.description,
        date: parsed.date || prev.date,
        paymentMethod: parsed.paymentMethod || prev.paymentMethod,
        tags: prev.tags ? `${prev.tags}, ocr-receipt` : 'ocr-receipt'
      }));

      setScanStatus(
        parsed.amount
          ? `Sorted ₹${parsed.amount} under ${parsed.category} (${confidence}% confidence)`
          : `Text extracted (${confidence}% confidence) — please verify amount`
      );
    } catch (error) {
      setScanStatus(`Receipt scan failed: ${error.message}`);
    } finally {
      setIsScanning(false);
    }
  };

  const handleBatchImportItems = async () => {
    if (!ocrResult?.items?.length || !onBatchSubmit) return;
    await onBatchSubmit(
      ocrResult.items.map((item) => ({
        amount: item.amount,
        category: categories.includes(item.category) ? item.category : formData.category,
        description: item.description,
        date: formData.date,
        paymentMethod: formData.paymentMethod,
        isRecurring: false,
        tags: ['ocr-receipt', 'itemized']
      }))
    );
  };

  const handleSubmit = (e) => {
    e.preventDefault();

    if (!formData.amount || !formData.description) {
      alert('Please fill in amount and description');
      return;
    }

    const expenseData = {
      ...formData,
      amount: parseFloat(formData.amount),
      tags: formData.tags ? formData.tags.split(',').map((t) => t.trim()).filter(Boolean) : []
    };

    onSubmit(expenseData);

    if (!expense) {
      setFormData({
        amount: '',
        category: categories[0],
        description: '',
        date: new Date().toISOString().split('T')[0],
        paymentMethod: 'cash',
        isRecurring: false,
        tags: ''
      });
      setOcrResult(null);
      setScanPreview(null);
      setScanStatus('');
    }
  };

  const paymentMethods = ['cash', 'credit', 'debit', 'upi', 'net-banking', 'wallet'];

  return (
    <motion.form
      initial={{ opacity: 0, y: -8 }}
      animate={{ opacity: 1, y: 0 }}
      onSubmit={handleSubmit}
      className="life-form"
    >
      <div className="life-block-head">
        <div>
          <h2>{expense ? 'Edit expense' : 'Log expense'}</h2>
          <p className="life-quiet">
            Upload a bill, UPI screenshot, or click a receipt photo to auto-sort amount, merchant, date, and category
          </p>
        </div>

        {!expense && (
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              disabled={isScanning}
              className="lw-btn lw-btn-primary lw-btn-small"
            >
              {isScanning ? <Loader2 size={14} className="animate-spin" /> : <Upload size={14} />}
              <span>{isScanning ? `Scanning ${scanProgress}%` : 'Upload Receipt'}</span>
            </button>

            <button
              type="button"
              onClick={() => cameraInputRef.current?.click()}
              disabled={isScanning}
              className="lw-btn lw-btn-secondary lw-btn-small"
            >
              <Camera size={14} />
              <span>Click Photo</span>
            </button>

            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={(e) => {
                if (e.target.files?.[0]) handleReceiptScan(e.target.files[0]);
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
                if (e.target.files?.[0]) handleReceiptScan(e.target.files[0]);
                e.target.value = '';
              }}
              className="hidden"
            />
          </div>
        )}
      </div>

      {/* Live Receipt Scan Feedback */}
      {(scanPreview || scanStatus) && (
        <div className="life-panel-muted p-4 flex flex-col sm:flex-row items-start sm:items-center gap-4">
          {scanPreview && (
            <img
              src={scanPreview}
              alt="Receipt preview"
              className="w-16 h-16 object-cover rounded-xl border border-gray-200 dark:border-white/10 shrink-0"
            />
          )}
          <div className="flex-1 min-w-0 space-y-1">
            <div className="life-plain-row">
              {isScanning ? <Loader2 size={14} className="animate-spin" /> : <CheckCircle2 size={14} />}
              <span>{scanStatus}</span>
            </div>
            {ocrResult?.rawText && (
              <p className="life-quiet">
                {ocrResult.rawText}
              </p>
            )}
          </div>
          {ocrResult?.items?.length > 1 && onBatchSubmit && (
            <button
              type="button"
              onClick={handleBatchImportItems}
              className="lw-btn lw-btn-secondary lw-btn-small"
            >
              <Layers size={13} />
              <span>Import {ocrResult.items.length} items</span>
            </button>
          )}
        </div>
      )}

      <div className="life-form-grid">
        <div>
          <label>Amount</label>
          <div className="life-toolbar">
            <span className="life-quiet">₹</span>
            <input
              type="number"
              step="0.01"
              value={formData.amount}
              onChange={(e) => setFormData({ ...formData, amount: e.target.value })}
              className="input-field"
              placeholder="0.00"
              required
            />
          </div>
        </div>

        <div>
          <label>Category</label>
          <select
            value={formData.category}
            onChange={(e) => setFormData({ ...formData, category: e.target.value })}
            className="input-field"
            required
          >
            {categories.map((cat) => (
              <option key={cat} value={cat}>{cat}</option>
            ))}
          </select>
        </div>

        <div className="life-form-span">
          <label>Description / merchant</label>
          <div className="relative">
            <input
              type="text"
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              className="input-field pr-12"
              placeholder="What did you spend on?"
              required
            />
            <div className="absolute right-2.5 top-1/2 -translate-y-1/2">
              <VoiceButton
                onResult={(transcript) => setFormData({ ...formData, description: transcript })}
                className="p-1.5 rounded-lg"
                title="Voice Input"
              />
            </div>
          </div>
        </div>

        <div>
          <label>Date</label>
          <input
            type="date"
            value={formData.date}
            onChange={(e) => setFormData({ ...formData, date: e.target.value })}
            className="input-field"
            max={new Date().toISOString().split('T')[0]}
          />
        </div>

        <div>
          <label>Payment method</label>
          <select
            value={formData.paymentMethod}
            onChange={(e) => setFormData({ ...formData, paymentMethod: e.target.value })}
            className="input-field"
          >
            {paymentMethods.map((method) => (
              <option key={method} value={method}>
                {method.charAt(0).toUpperCase() + method.slice(1).replace('-', ' ')}
              </option>
            ))}
          </select>
        </div>

        <div className="life-form-span">
          <label>Tags</label>
          <input
            type="text"
            value={formData.tags}
            onChange={(e) => setFormData({ ...formData, tags: e.target.value })}
            className="input-field"
            placeholder="grocery, weekly, essential"
          />
        </div>

        <div className="life-form-span">
          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={formData.isRecurring}
              onChange={(e) => setFormData({ ...formData, isRecurring: e.target.checked })}
            />
            <span>This is a recurring expense</span>
          </label>
        </div>
      </div>

      <div className="life-form-actions">
        <button type="submit" className="lw-btn lw-btn-primary">
          {expense ? 'Update expense' : 'Save expense'}
        </button>
        <button type="button" onClick={onCancel} className="lw-btn lw-btn-secondary">
          Cancel
        </button>
      </div>
    </motion.form>
  );
};

export default ExpenseForm;
