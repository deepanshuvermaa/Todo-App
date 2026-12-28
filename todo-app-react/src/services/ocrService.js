import { createWorker } from 'tesseract.js';

let cachedWorker = null;
let cachedLang = null;

/**
 * Resize and contrast-enhance an image on an offscreen canvas for fast, crisp OCR.
 */
export async function preprocessImageForOCR(imageInput) {
  const src =
    imageInput instanceof Blob || imageInput instanceof File
      ? await new Promise((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => resolve(reader.result);
          reader.onerror = reject;
          reader.readAsDataURL(imageInput);
        })
      : imageInput;

  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      const maxDim = 1800;
      const minDim = 900;
      let width = img.naturalWidth || img.width;
      let height = img.naturalHeight || img.height;

      if (width > maxDim || height > maxDim) {
        const scale = maxDim / Math.max(width, height);
        width = Math.round(width * scale);
        height = Math.round(height * scale);
      } else if (width < minDim && width > 0) {
        const scale = Math.min(2, minDim / width);
        width = Math.round(width * scale);
        height = Math.round(height * scale);
      }

      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      ctx.drawImage(img, 0, 0, width, height);

      try {
        const imgData = ctx.getImageData(0, 0, width, height);
        const data = imgData.data;
        const contrast = 1.25;
        const factor = (259 * (contrast * 100 + 255)) / (255 * (259 - contrast * 100));

        for (let i = 0; i < data.length; i += 4) {
          // Luminance grayscale + mild contrast stretch
          const gray = 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2];
          const adjusted = Math.max(0, Math.min(255, factor * (gray - 128) + 128));
          data[i] = adjusted;
          data[i + 1] = adjusted;
          data[i + 2] = adjusted;
        }
        ctx.putImageData(imgData, 0, 0);
      } catch {
        // Fallback if canvas pixel read is blocked
      }

      resolve(canvas.toDataURL('image/png'));
    };
    img.onerror = () => resolve(src);
    img.src = src;
  });
}

/**
 * Run high-accuracy Tesseract v7 OCR with cached WASM worker.
 */
export async function runOCR(imageInput, { language = 'eng', onProgress } = {}) {
  const processedSrc = await preprocessImageForOCR(imageInput);

  if (!cachedWorker || cachedLang !== language) {
    if (cachedWorker) {
      try {
        await cachedWorker.terminate();
      } catch { /* ignore */ }
    }
    cachedWorker = await createWorker(language, 1, {
      logger: (m) => {
        if (onProgress && typeof m.progress === 'number') {
          onProgress(Math.round(m.progress * 100), m.status);
        }
      }
    });
    cachedLang = language;
  }

  const result = await cachedWorker.recognize(processedSrc);
  const text = (result?.data?.text || '').trim();
  const confidence = Math.round(result?.data?.confidence || 0);
  const lines = text
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  if (onProgress) onProgress(100, 'done');

  return { text, confidence, lines };
}

const CATEGORY_RULES = [
  {
    category: 'Food & Dining',
    keywords: [
      'restaurant', 'cafe', 'coffee', 'starbucks', 'swiggy', 'zomato', 'ubereats',
      'pizza', 'burger', 'mcdonald', 'kfc', 'domino', 'bakery', 'bistro', 'kitchen',
      'diner', 'tea', 'lunch', 'dinner', 'breakfast', 'biryani', 'paneer', 'food', 'grocer', 'supermarket', 'dmart', 'bigbasket', 'blinkit', 'zepto', 'instamart'
    ]
  },
  {
    category: 'Transportation',
    keywords: [
      'uber', 'ola', 'rapido', 'lyft', 'taxi', 'cab', 'metro', 'rail', 'petrol',
      'diesel', 'fuel', 'shell', 'hpcl', 'bpcl', 'iocl', 'parking', 'toll', 'fastag', 'bus', 'auto'
    ]
  },
  {
    category: 'Shopping',
    keywords: [
      'amazon', 'flipkart', 'myntra', 'ajio', 'zara', 'h&m', 'nike', 'adidas',
      'mall', 'store', 'retail', 'electronics', 'croma', 'reliance digital', 'ikea', 'apparel'
    ]
  },
  {
    category: 'Bills & Utilities',
    keywords: [
      'electricity', 'water', 'gas', 'broadband', 'fiber', 'airtel', 'jio', 'vi ',
      'vodafone', 'recharge', 'bill', 'utility', 'internet', 'wifi', 'rent', 'maintenance', 'bescom', 'tata power'
    ]
  },
  {
    category: 'Healthcare',
    keywords: [
      'pharmacy', 'medical', 'hospital', 'clinic', 'apollo', 'medplus', 'pharmeasy',
      '1mg', 'doctor', 'lab', 'diagnostic', 'medicine', 'health', 'dental', 'tablet'
    ]
  },
  {
    category: 'Entertainment',
    keywords: [
      'netflix', 'spotify', 'prime video', 'hotstar', 'bookmyshow', 'pvr', 'inox',
      'cinema', 'movie', 'ticket', 'concert', 'gaming', 'steam', 'playstation'
    ]
  },
  {
    category: 'Travel',
    keywords: [
      'indigo', 'air india', 'vistara', 'airline', 'flight', 'hotel', 'airbnb',
      'oyo', 'makemytrip', 'goibibo', 'booking.com', 'irctc', 'resort', 'stay'
    ]
  },
  {
    category: 'Education',
    keywords: [
      'udemy', 'coursera', 'book', 'tuition', 'university', 'college', 'school',
      'course', 'stationery', 'exam', 'certification'
    ]
  },
  {
    category: 'Personal Care',
    keywords: [
      'salon', 'spa', 'haircut', 'barber', 'nykaa', 'sephora', 'gym', 'fitness', 'cult.fit'
    ]
  }
];

function detectCategory(textLower) {
  for (const rule of CATEGORY_RULES) {
    if (rule.keywords.some((kw) => textLower.includes(kw))) {
      return rule.category;
    }
  }
  return 'Other';
}

function detectPaymentMethod(textLower) {
  if (/(\bupi\b|gpay|google pay|phonepe|paytm|bhim|vpa|@ok|@ybl|@ibl)/.test(textLower)) return 'upi';
  if (/(credit\s*card|visa|mastercard|amex|rupay\s*credit)/.test(textLower)) return 'credit';
  if (/(debit\s*card|atm\s*card)/.test(textLower)) return 'debit';
  if (/(net\s*banking|neft|imps|rtgs)/.test(textLower)) return 'net-banking';
  if (/(\bwallet\b|amazon pay)/.test(textLower)) return 'wallet';
  if (/(\bcash\b|tendered)/.test(textLower)) return 'cash';
  return 'upi';
}

function parseDateFromText(text) {
  const todayStr = new Date().toISOString().split('T')[0];

  const isoMatch = text.match(/\b(20\d{2})[-/](\d{1,2})[-/](\d{1,2})\b/);
  if (isoMatch) {
    const candidate = `${isoMatch[1]}-${isoMatch[2].padStart(2, '0')}-${isoMatch[3].padStart(2, '0')}`;
    if (!Number.isNaN(Date.parse(candidate))) {
      return candidate > todayStr ? todayStr : candidate;
    }
  }

  const dmyMatch = text.match(/\b(\d{1,2})[-/](\d{1,2})[-/](20\d{2}|\d{2})\b/);
  if (dmyMatch) {
    const year = dmyMatch[3].length === 2 ? `20${dmyMatch[3]}` : dmyMatch[3];
    const month = parseInt(dmyMatch[2], 10);
    const day = parseInt(dmyMatch[1], 10);
    if (month >= 1 && month <= 12 && day >= 1 && day <= 31) {
      const candidate = `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
      return candidate > todayStr ? todayStr : candidate;
    }
  }

  const monthNames = {
    jan: '01', feb: '02', mar: '03', apr: '04', may: '05', jun: '06',
    jul: '07', aug: '08', sep: '09', oct: '10', nov: '11', dec: '12'
  };
  const namedMatch = text.match(
    /\b(\d{1,2})\s+(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*[,\s]+(20\d{2})\b/i
  );
  if (namedMatch) {
    const month = monthNames[namedMatch[2].toLowerCase().slice(0, 3)];
    const candidate = `${namedMatch[3]}-${month}-${namedMatch[1].padStart(2, '0')}`;
    return candidate > todayStr ? todayStr : candidate;
  }

  return todayStr;
}

/**
 * Parse raw OCR receipt / payment screenshot text into structured expense data + line items.
 */
export function parseReceiptData(rawText) {
  const text = (rawText || '').trim();
  const lines = text
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  const textLower = text.toLowerCase();

  // 1. Extract Total Amount cleanly
  let amount = '';
  const totalLineRegex = /(grand\s*total|net\s*(?:payable|amount)|amount\s*paid|total\s*(?:due|payable|amt|amount)?|paid\s*successfully|bill\s*amount)/i;
  const currencyRegex = /(?:₹|rs\.?|inr|\$|usd)?\s*(\d{1,7}(?:,\d{3})*(?:\.\d{1,2})?)/gi;

  // Prefer explicit Total lines bottom-up
  for (let i = lines.length - 1; i >= 0; i--) {
    const line = lines[i];
    if (totalLineRegex.test(line) && !/sub\s*total|tax|gst|discount/i.test(line)) {
      const nums = [...line.matchAll(currencyRegex)]
        .map((m) => parseFloat(m[1].replace(/,/g, '')))
        .filter((n) => !Number.isNaN(n) && n > 0 && n < 1000000);
      if (nums.length > 0) {
        amount = nums[nums.length - 1].toFixed(2);
        break;
      }
    }
  }

  // Fallback: explicit currency symbol amounts (₹ / Rs / INR / $)
  if (!amount) {
    const explicitCurrency = [...text.matchAll(/(?:₹|rs\.?|inr|\$)\s*(\d{1,7}(?:,\d{3})*(?:\.\d{1,2})?)/gi)]
      .map((m) => parseFloat(m[1].replace(/,/g, '')))
      .filter((n) => !Number.isNaN(n) && n > 0 && n < 1000000);
    if (explicitCurrency.length > 0) {
      amount = Math.max(...explicitCurrency).toFixed(2);
    }
  }

  // Last fallback: decimal monetary numbers like 450.00
  if (!amount) {
    const decimals = [...text.matchAll(/\b(\d{1,6}\.\d{2})\b/g)]
      .map((m) => parseFloat(m[1]))
      .filter((n) => !Number.isNaN(n) && n > 0 && n < 1000000);
    if (decimals.length > 0) {
      amount = Math.max(...decimals).toFixed(2);
    }
  }

  // 2. Extract Merchant / Description
  const ignoreHeaders = /^(tax\s*invoice|invoice|receipt|cash\s*memo|bill|order\s*summary|paid\s*to|gstin|tel|phone|date|time|www\.)/i;
  let merchant = '';
  for (const line of lines.slice(0, 7)) {
    const clean = line.replace(/[^a-zA-Z0-9\s&'.-]/g, '').trim();
    if (clean.length >= 3 && clean.length <= 48 && !ignoreHeaders.test(clean) && !/^\d+$/.test(clean)) {
      merchant = clean;
      break;
    }
  }

  // Special UPI screenshot phrasing: "Paid to Swiggy"
  const paidToMatch = text.match(/(?:paid\s+to|sent\s+to|merchant[:\s]+)\s*([a-zA-Z0-9\s&'.-]{3,40})/i);
  if (paidToMatch && paidToMatch[1]) {
    merchant = paidToMatch[1].trim().split(/\r?\n/)[0];
  }

  const category = detectCategory(textLower);
  const paymentMethod = detectPaymentMethod(textLower);
  const date = parseDateFromText(text);

  // 3. Extract possible line items (e.g. "Cold Coffee   180.00")
  const items = [];
  const skipItemRe = /(total|subtotal|sub-total|gst|cgst|sgst|tax|discount|round\s*off|change|cash|balance)/i;
  for (const line of lines) {
    if (skipItemRe.test(line)) continue;
    const itemMatch = line.match(/^([a-zA-Z][a-zA-Z0-9\s&/'.-]{2,36}?)\s+(?:₹|rs\.?)?\s*(\d{1,5}(?:\.\d{1,2})?)$/i);
    if (itemMatch) {
      const itemPrice = parseFloat(itemMatch[2]);
      if (!Number.isNaN(itemPrice) && itemPrice > 0 && (!amount || itemPrice < parseFloat(amount))) {
        items.push({
          description: itemMatch[1].trim(),
          amount: itemPrice,
          category: detectCategory(itemMatch[1].toLowerCase()) || category,
          date,
          paymentMethod
        });
      }
    }
  }

  return {
    amount,
    description: merchant || `${category} Receipt`,
    category,
    date,
    paymentMethod,
    tags: 'ocr-receipt',
    items,
    rawText: text
  };
}
