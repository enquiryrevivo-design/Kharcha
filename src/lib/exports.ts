import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import * as XLSX from 'xlsx';
import {
  CurrencyCode,
  PAYMENT_METHOD_LABELS,
  Transaction,
  Wallet,
} from '../types/finance';
import { formatMoney, getTransactionPrimaryAmount } from './currency';

export function exportTransactionsToCSV(
  transactions: Transaction[],
  wallets: Wallet[],
  primaryCurrency: CurrencyCode,
  exchangeRates: Record<CurrencyCode, number>,
  filename = 'kharcha-report.csv',
) {
  const walletMap = new Map(wallets.map((w) => [w.id, w.name]));
  const headers = [
    'Date',
    'Type',
    'Category',
    'Description',
    'Merchant',
    'Wallet',
    'Payment Method',
    'Original Amount',
    'Original Currency',
    `Amount (${primaryCurrency})`,
    'Exchange Rate Used',
  ];

  const rows = transactions.map((tx) => {
    const primaryVal = getTransactionPrimaryAmount(tx, primaryCurrency, exchangeRates);
    return [
      tx.date.replace('T', ' '),
      tx.type,
      tx.categoryName,
      tx.description,
      tx.merchant || '',
      walletMap.get(tx.walletId) || tx.walletId,
      PAYMENT_METHOD_LABELS[tx.paymentMethod] || tx.paymentMethod,
      tx.amount.toFixed(2),
      tx.currency,
      primaryVal.toFixed(2),
      tx.exchangeRateToPrimary.toString(),
    ];
  });

  const escapeCell = (val: string) => {
    if (val.includes(',') || val.includes('"') || val.includes('\n')) {
      return `"${val.replace(/"/g, '""')}"`;
    }
    return val;
  };

  const csvContent = [headers, ...rows]
    .map((row) => row.map((c) => escapeCell(String(c))).join(','))
    .join('\n');

  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function exportTransactionsToExcel(
  transactions: Transaction[],
  wallets: Wallet[],
  primaryCurrency: CurrencyCode,
  exchangeRates: Record<CurrencyCode, number>,
  filename = 'kharcha-report.xlsx',
) {
  const walletMap = new Map(wallets.map((w) => [w.id, w.name]));

  const sheetData = transactions.map((tx) => ({
    Date: tx.date.replace('T', ' '),
    Type: tx.type.toUpperCase(),
    Category: tx.categoryName,
    Description: tx.description,
    Merchant: tx.merchant || '',
    Wallet: walletMap.get(tx.walletId) || tx.walletId,
    PaymentMethod: PAYMENT_METHOD_LABELS[tx.paymentMethod] || tx.paymentMethod,
    OriginalAmount: Number(tx.amount.toFixed(2)),
    OriginalCurrency: tx.currency,
    [`Amount_${primaryCurrency}`]: Number(
      getTransactionPrimaryAmount(tx, primaryCurrency, exchangeRates).toFixed(2),
    ),
    RateUsed: tx.exchangeRateToPrimary,
  }));

  const worksheet = XLSX.utils.json_to_sheet(sheetData);
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, 'Transactions');
  XLSX.writeFile(workbook, filename);
}

export function exportTransactionsToPDF(
  transactions: Transaction[],
  wallets: Wallet[],
  primaryCurrency: CurrencyCode,
  exchangeRates: Record<CurrencyCode, number>,
  summary: { income: number; expenses: number; savings: number; periodLabel: string },
  filename = 'kharcha-statement.pdf',
) {
  const walletMap = new Map(wallets.map((w) => [w.id, w.name]));
  const doc = new jsPDF();

  doc.setFontSize(18);
  doc.setTextColor(16, 185, 129);
  doc.text('KHARCHA', 14, 18);

  doc.setFontSize(10);
  doc.setTextColor(100, 116, 139);
  doc.text(`Personal Financial Statement · ${summary.periodLabel}`, 14, 25);

  doc.setFontSize(10);
  doc.setTextColor(15, 23, 42);
  doc.text(
    `Income: ${formatMoney(summary.income, primaryCurrency)}   |   Expenses: ${formatMoney(summary.expenses, primaryCurrency)}   |   Net Savings: ${formatMoney(summary.savings, primaryCurrency)}`,
    14,
    34,
  );

  const body = transactions.map((tx) => {
    const primaryVal = getTransactionPrimaryAmount(tx, primaryCurrency, exchangeRates);
    return [
      tx.date.slice(0, 10),
      tx.type.toUpperCase(),
      tx.categoryName,
      tx.description.slice(0, 34),
      walletMap.get(tx.walletId) || '-',
      `${tx.currency} ${tx.amount.toFixed(2)}`,
      formatMoney(primaryVal, primaryCurrency),
    ];
  });

  autoTable(doc, {
    startY: 40,
    head: [['Date', 'Type', 'Category', 'Description', 'Wallet', 'Original', `Value (${primaryCurrency})`]],
    body,
    styles: { fontSize: 8, cellPadding: 2.5 },
    headStyles: { fillColor: [11, 15, 18], textColor: [255, 255, 255] },
    alternateRowStyles: { fillColor: [248, 250, 252] },
  });

  doc.save(filename);
}
