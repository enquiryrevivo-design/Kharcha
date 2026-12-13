import { Category, CurrencyCode, PaymentMethod, TransactionType } from '../types/finance';

export interface ParsedTransactionDraft {
  type: TransactionType;
  amount: number | null;
  currency: CurrencyCode;
  categoryId: string;
  categoryName: string;
  paymentMethod: PaymentMethod;
  description: string;
  merchant: string;
  confidence: 'high' | 'medium' | 'low';
}

const INCOME_KEYWORDS = [
  'received',
  'earned',
  'salary',
  'income',
  'refund',
  'cashback',
  'bonus',
  'dividend',
  'freelance',
  'credited',
  'got paid',
  'deposit',
];

const PAYMENT_KEYWORDS: Array<{ method: PaymentMethod; patterns: RegExp[] }> = [
  { method: 'cash', patterns: [/\bcash\b/i, /\bin hand\b/i] },
  { method: 'credit_card', patterns: [/\bcredit\s*card\b/i, /\bcc\b/i, /\bvisa\b/i, /\bmastercard\b/i, /\bamex\b/i] },
  { method: 'debit_card', patterns: [/\bdebit\s*card\b/i, /\bdebit\b/i, /\batm\b/i] },
  { method: 'bank_transfer', patterns: [/\bbank\s*transfer\b/i, /\bwire\b/i, /\btransfer\b/i, /\biban\b/i, /\bneft\b/i, /\bimps\b/i] },
  { method: 'upi', patterns: [/\bupi\b/i, /\bgpay\b/i, /\bphonepe\b/i, /\bpaytm\b/i] },
];

const CATEGORY_RULES: Array<{ categoryName: string; keywords: RegExp[] }> = [
  { categoryName: 'Metro / Nol', keywords: [/\bnol\b/i, /\bmetro\b/i, /\brta\b/i, /\btram\b/i, /\bbus\b/i] },
  { categoryName: 'Salik', keywords: [/\bsalik\b/i, /\btoll\b/i] },
  { categoryName: 'Taxi', keywords: [/\btaxi\b/i, /\bcareem\b/i, /\buber\b/i, /\bgrab\b/i, /\bola\b/i, /\bhala\b/i] },
  { categoryName: 'Remittance to India', keywords: [/\bremit/i, /\bindia\b/i, /\bnre\b/i, /\bnro\b/i, /\bexchange\b/i, /\bal ansari\b/i, /\bwestern union\b/i] },
  { categoryName: 'Accommodation / Rent', keywords: [/\brent\b/i, /\bdewa\b/i, /\bchiller\b/i, /\bempower\b/i, /\butility\b/i, /\belectricity\b/i, /\bwater\b/i, /\bgas\b/i, /\bmaintenance\b/i] },
  { categoryName: 'Groceries', keywords: [/\bgrocer/i, /\bcarrefour\b/i, /\blulu\b/i, /\bspinneys\b/i, /\bchoithrams\b/i, /\bviva\b/i, /\bsupermarket\b/i, /\bfruit/i, /\bvegetables\b/i, /\bmilk\b/i, /\bblinkit\b/i, /\binstashop\b/i] },
  { categoryName: 'Food & Dining', keywords: [/\blunch\b/i, /\bdinner\b/i, /\bbreakfast\b/i, /\bcoffee\b/i, /\bcafe\b/i, /\brestaurant\b/i, /\bfood\b/i, /\btalabat\b/i, /\bdeliveroo\b/i, /\bzomato\b/i, /\bswiggy\b/i, /\bburger\b/i, /\bpizza\b/i, /\bkarak\b/i, /\bchai\b/i, /\bsnack\b/i] },
  { categoryName: 'Mobile & Internet', keywords: [/\betisalat\b/i, /\bdu\b/i, /\be&\b/i, /\bvirgin\b/i, /\bjio\b/i, /\bairtel\b/i, /\binternet\b/i, /\bwifi\b/i, /\bmobile\b/i, /\brecharge\b/i, /\bphone\b/i] },
  { categoryName: 'Subscriptions', keywords: [/\bnetflix\b/i, /\bspotify\b/i, /\bsubscription\b/i, /\bicloud\b/i, /\bprime\b/i, /\byoutube\b/i, /\bapple\b/i, /\bgym\b/i] },
  { categoryName: 'Healthcare', keywords: [/\bdoctor\b/i, /\bpharmacy\b/i, /\bmedicine\b/i, /\bhospital\b/i, /\bclinic\b/i, /\baster\b/i, /\blife pharmacy\b/i, /\bdental\b/i, /\bhealth\b/i] },
  { categoryName: 'Shopping', keywords: [/\bamazon\b/i, /\bnoon\b/i, /\bmall\b/i, /\bclothes\b/i, /\bshoes\b/i, /\bshopping\b/i, /\bikea\b/i, /\belectronics\b/i, /\bgift\b/i] },
  { categoryName: 'Travel', keywords: [/\bflight\b/i, /\bhotel\b/i, /\bairbnb\b/i, /\btravel\b/i, /\bvisa\b/i, /\bairport\b/i, /\bemirates\b/i, /\bair india\b/i, /\bindigo\b/i] },
  { categoryName: 'Entertainment', keywords: [/\bcinema\b/i, /\bmovie\b/i, /\bvox\b/i, /\bconcert\b/i, /\bgame\b/i, /\bpark\b/i] },
  { categoryName: 'Personal Care', keywords: [/\bsalon\b/i, /\bhaircut\b/i, /\bbarber\b/i, /\bskincare\b/i, /\bperfume\b/i, /\bspa\b/i] },
  { categoryName: 'Transportation', keywords: [/\bpetrol\b/i, /\bfuel\b/i, /\benoc\b/i, /\badnoc\b/i, /\bparking\b/i, /\btransport\b/i, /\bcar wash\b/i] },
  { categoryName: 'Salary', keywords: [/\bsalary\b/i, /\bpayroll\b/i, /\bwages\b/i] },
  { categoryName: 'Freelance', keywords: [/\bfreelance\b/i, /\bconsulting\b/i, /\bproject fee\b/i] },
  { categoryName: 'Business Income', keywords: [/\bbusiness\b/i, /\binvoice\b/i, /\bsales\b/i] },
  { categoryName: 'Refund', keywords: [/\brefund\b/i, /\bcashback\b/i, /\breimbursement\b/i] },
];

export function parseQuickEntry(
  rawText: string,
  categories: Category[],
  defaultCurrency: CurrencyCode = 'AED',
): ParsedTransactionDraft {
  const input = rawText.trim();
  const lower = input.toLowerCase();

  // 1. Detect transaction type
  const isIncome = INCOME_KEYWORDS.some((kw) => new RegExp(`\\b${kw}\\b`, 'i').test(lower));
  const type: TransactionType = isIncome ? 'income' : 'expense';

  // 2. Detect currency
  let currency: CurrencyCode = defaultCurrency;
  if (/\b(aed|dirham|dirhams|dhs|dh)\b/i.test(lower)) currency = 'AED';
  else if (/\b(inr|rs|rupee|rupees)\b|₹/i.test(lower)) currency = 'INR';
  else if (/\b(usd|dollar|dollars)\b|\$/i.test(lower)) currency = 'USD';
  else if (/\b(eur|euro|euros)\b|€/i.test(lower)) currency = 'EUR';
  else if (/\b(gbp|pound|pounds)\b|£/i.test(lower)) currency = 'GBP';

  // 3. Extract amount
  const amountMatch = input.match(/(?:₹|\$|€|£|aed|inr|usd|eur|gbp|rs\.?)?\s*(\d{1,9}(?:,\d{3})*(?:\.\d{1,2})?)/i);
  const amount = amountMatch ? Number(amountMatch[1].replace(/,/g, '')) : null;

  // 4. Detect payment method
  let paymentMethod: PaymentMethod = 'cash';
  for (const rule of PAYMENT_KEYWORDS) {
    if (rule.patterns.some((p) => p.test(input))) {
      paymentMethod = rule.method;
      break;
    }
  }

  // 5. Match category
  const typeCategories = categories.filter((c) => c.type === type);
  let matchedCategory: Category | undefined;

  for (const rule of CATEGORY_RULES) {
    if (rule.keywords.some((rx) => rx.test(input))) {
      matchedCategory = typeCategories.find(
        (c) => c.name.toLowerCase() === rule.categoryName.toLowerCase(),
      );
      if (matchedCategory) break;
    }
  }

  if (!matchedCategory) {
    // Also match directly against user's category names
    matchedCategory = typeCategories.find((c) => lower.includes(c.name.toLowerCase()));
  }

  if (!matchedCategory) {
    matchedCategory =
      typeCategories.find((c) => c.name.toLowerCase().startsWith('other')) ?? typeCategories[0];
  }

  // 6. Clean description & extract merchant if "at <Merchant>" exists
  let merchant = '';
  const atMatch = input.match(/\bat\s+([A-Za-z0-9 &'.\-]{2,35}?)(?:\s+(?:using|via|by|with|on)\b|$)/i);
  if (atMatch) {
    merchant = atMatch[1].trim();
  }

  let cleanedDesc = input
    .replace(/\b(spent|paid|bought|received|earned|got|for|on|using|via|by|with)\b/gi, ' ')
    .replace(/(?:₹|\$|€|£)/g, ' ')
    .replace(/\b\d{1,9}(?:,\d{3})*(?:\.\d{1,2})?\b/g, ' ')
    .replace(/\b(aed|dirham|dirhams|dhs|dh|inr|rs|rupee|rupees|usd|dollar|dollars|eur|euro|euros|gbp|pound|pounds)\b/gi, ' ')
    .replace(/\b(cash|debit card|debit|credit card|credit|bank transfer|transfer|upi|gpay|phonepe)\b/gi, ' ')
    .replace(/[.,]+$/g, '')
    .replace(/\s+/g, ' ')
    .trim();

  if (!cleanedDesc) {
    cleanedDesc = matchedCategory?.name || (type === 'income' ? 'Income' : 'Expense');
  } else {
    cleanedDesc = cleanedDesc.charAt(0).toUpperCase() + cleanedDesc.slice(1);
  }

  const confidence: 'high' | 'medium' | 'low' =
    amount && amount > 0 && matchedCategory ? 'high' : amount ? 'medium' : 'low';

  return {
    type,
    amount: amount && amount > 0 ? amount : null,
    currency,
    categoryId: matchedCategory?.id ?? (type === 'income' ? 'cat_other_inc' : 'cat_other_exp'),
    categoryName: matchedCategory?.name ?? (type === 'income' ? 'Other Income' : 'Other'),
    paymentMethod,
    description: cleanedDesc.slice(0, 240),
    merchant: merchant.slice(0, 100),
    confidence,
  };
}
