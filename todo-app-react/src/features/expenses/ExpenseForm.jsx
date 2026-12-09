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
      className="life-panel p-6 space-y-5"
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-gray-100 dark:border-white/[0.06]">
        <div>
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
            {expense ? 'Edit Expense' : 'Add or Scan Expense'}
          </h3>
          <p className="text-xs text-gray-500 dark:text-gray-400">
            Upload a bill, UPI screenshot, or click a receipt photo to auto-sort amount, merchant, date, and category
          </p>
        </div>

        {!expense && (
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              disabled={isScanning}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold transition disabled:opacity-50"
            >
              {isScanning ? <Loader2 size={14} className="animate-spin" /> : <Upload size={14} />}
              <span>{isScanning ? `Scanning ${scanProgress}%` : 'Upload Receipt'}</span>
            </button>

            <button
              type="button"
              onClick={() => cameraInputRef.current?.click()}
              disabled={isScanning}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-gray-100 dark:bg-white/[0.08] hover:bg-gray-200 dark:hover:bg-white/[0.12] text-gray-800 dark:text-gray-100 text-xs font-semibold transition disabled:opacity-50"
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
            <div className="flex items-center gap-2 text-xs font-semibold text-indigo-600 dark:text-indigo-400">
              {isScanning ? <Loader2 size={14} className="animate-spin" /> : <CheckCircle2 size={14} className="text-emerald-500" />}
              <span>{scanStatus}</span>
            </div>
            {ocrResult?.rawText && (
              <p className="text-xs text-gray-500 dark:text-gray-400 line-clamp-2 font-mono">
                {ocrResult.rawText}
              </p>
            )}
          </div>
          {ocrResult?.items?.length > 1 && onBatchSubmit && (
            <button
              type="button"
              onClick={handleBatchImportItems}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold shrink-0 transition"
            >
              <Layers size={13} />
              <span>Import {ocrResult.items.length} Line Items</span>
            </button>
          )}
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label className="block text-sm font-medium mb-1.5 text-gray-700 dark:text-gray-300">
            Amount <span className="text-rose-500">*</span>
          </label>
          <div className="flex items-center w-full rounded-xl border border-zinc-200/90 dark:border-white/[0.12] bg-white dark:bg-[#1F1F22] focus-within:ring-2 focus-within:ring-[#225BFF]/20 focus-within:border-[#225BFF] overflow-hidden">
            <span className="pl-3.5 pr-2 text-sm font-medium text-zinc-500 dark:text-zinc-400 select-none shrink-0">
              ₹
            </span>
            <input
              type="number"
              step="0.01"
              value={formData.amount}
              onChange={(e) => setFormData({ ...formData, amount: e.target.value })}
              className="flex-1 min-w-0 bg-transparent py-2 pr-3.5 text-sm text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-400 dark:placeholder:text-zinc-500 focus:outline-none"
              placeholder="0.00"
              required
            />
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium mb-1.5 text-gray-700 dark:text-gray-300">
            Category <span className="text-rose-500">*</span>
          </label>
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

        <div className="md:col-span-2">
          <label className="block text-sm font-medium mb-1.5 text-gray-700 dark:text-gray-300">
            Description / Merchant <span className="text-rose-500">*</span>
          </label>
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
          <label className="block text-sm font-medium mb-1.5 text-gray-700 dark:text-gray-300">Date</label>
          <input
            type="date"
            value={formData.date}
            onChange={(e) => setFormData({ ...formData, date: e.target.value })}
            className="input-field"
            max={new Date().toISOString().split('T')[0]}
          />
        </div>

        <div>
          <label className="block text-sm font-medium mb-1.5 text-gray-700 dark:text-gray-300">Payment Method</label>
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

        <div className="md:col-span-2">
          <label className="block text-sm font-medium mb-1.5 text-gray-700 dark:text-gray-300">
            Tags <span className="text-xs text-gray-500">(comma separated)</span>
          </label>
          <input
            type="text"
            value={formData.tags}
            onChange={(e) => setFormData({ ...formData, tags: e.target.value })}
            className="input-field"
            placeholder="grocery, weekly, essential"
          />
        </div>

        <div className="md:col-span-2">
          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={formData.isRecurring}
              onChange={(e) => setFormData({ ...formData, isRecurring: e.target.checked })}
              className="w-4 h-4 text-indigo-600 rounded"
            />
            <span className="text-sm font-medium text-gray-700 dark:text-gray-300">This is a recurring expense</span>
          </label>
        </div>
      </div>

      <div className="flex gap-3 pt-2">
        <button type="submit" className="flex-1 btn-primary">
          {expense ? 'Update Expense' : 'Save Expense'}
        </button>
        <button type="button" onClick={onCancel} className="flex-1 btn-secondary">
          Cancel
        </button>
      </div>
    </motion.form>
  );
};

export default ExpenseForm;
