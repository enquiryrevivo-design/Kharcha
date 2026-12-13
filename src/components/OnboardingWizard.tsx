import React, { useState } from 'react';
import { ArrowRight, Check, CreditCard, Wallet } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useFinance } from '../context/FinanceContext';
import { CurrencyCode, SUPPORTED_CURRENCIES } from '../types/finance';
import { CURRENCY_META } from '../lib/currency';
import { BrandMark } from './BrandMark';
import { AmbientBackdrop } from './MotionPrimitives';

export const OnboardingWizard: React.FC = () => {
  const { user, completeOnboarding, logout } = useFinance();
  const [step, setStep] = useState<1 | 2>(1);
  const [submitting, setSubmitting] = useState(false);

  const [primaryCurrency, setPrimaryCurrency] = useState<CurrencyCode>('AED');
  const [monthlyBudget, setMonthlyBudget] = useState('8000');
  const [financialMonthStartDay, setFinancialMonthStartDay] = useState('1');
  const [cashOpeningBalance, setCashOpeningBalance] = useState('500');
  const [bankName, setBankName] = useState('Primary Bank Account');
  const [bankOpeningBalance, setBankOpeningBalance] = useState('10000');
  const [includeCreditCard, setIncludeCreditCard] = useState(true);
  const [creditCardName, setCreditCardName] = useState('Primary Credit Card');
  const [creditLimit, setCreditLimit] = useState('15000');

  const handleFinish = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    setSubmitting(true);
    try {
      await completeOnboarding({
        primaryCurrency,
        monthlyBudget: Math.max(0, Number(monthlyBudget) || 0),
        financialMonthStartDay: Math.max(1, Math.min(28, Number(financialMonthStartDay) || 1)),
        cashOpeningBalance: Number(cashOpeningBalance) || 0,
        bankName: bankName.trim() || 'Primary Bank Account',
        bankOpeningBalance: Number(bankOpeningBalance) || 0,
        includeCreditCard,
        creditCardName: creditCardName.trim() || 'Primary Credit Card',
        creditLimit: Number(creditLimit) || 15000,
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#090B0E] text-slate-100 flex flex-col justify-center p-4 sm:p-6 relative overflow-hidden">
      <AmbientBackdrop />

      <div className="relative z-10 max-w-xl w-full mx-auto">
        <div className="flex items-center justify-between mb-6">
          <BrandMark />
          <button
            type="button"
            onClick={() => void logout()}
            className="text-xs text-slate-400 hover:text-white transition-colors cursor-pointer"
          >
            Sign out
          </button>
        </div>

        <motion.form
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
          onSubmit={(e) => void handleFinish(e)}
          className="rounded-3xl glass-panel p-6 sm:p-8 space-y-6"
        >
          <div>
            <p className="text-xs font-medium text-emerald-400">
              Step {step} of 2 · Welcome {user?.displayName?.split(' ')[0] || 'back'}
            </p>
            <h1 className="font-display text-2xl font-bold text-white mt-1">
              {step === 1 ? 'Configure currency & monthly cycle' : 'Set up your initial wallets'}
            </h1>
            <p className="text-sm text-slate-400 mt-1">
              {step === 1
                ? 'Choose your primary ledger currency and monthly spending target. You can update these anytime.'
                : 'Seed your cash, bank, and optional credit card wallets alongside default UAE & India categories.'}
            </p>
          </div>

          <AnimatePresence mode="wait">
            {step === 1 ? (
              <motion.div
                key="step1"
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 10 }}
                transition={{ duration: 0.2 }}
                className="space-y-5"
              >
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-2">
                    Primary Currency
                  </label>
                  <div className="grid grid-cols-5 gap-2">
                    {SUPPORTED_CURRENCIES.map((code) => {
                      const active = primaryCurrency === code;
                      return (
                        <button
                          key={code}
                          type="button"
                          onClick={() => setPrimaryCurrency(code)}
                          className={`min-h-[48px] rounded-xl border text-center transition-all active:scale-[0.97] cursor-pointer ${
                            active
                              ? 'border-emerald-500 bg-emerald-500/15 text-emerald-300 font-semibold shadow-sm shadow-emerald-500/20'
                              : 'border-white/10 bg-white/[0.02] text-slate-300 hover:border-white/20'
                          }`}
                        >
                          <div className="text-sm font-mono">{code}</div>
                          <div className="text-[10px] text-slate-400">{CURRENCY_META[code].symbol}</div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="grid sm:grid-cols-2 gap-4">
                  <div>
                    <label
                      htmlFor="onboard-budget"
                      className="block text-xs font-medium text-slate-300 mb-1.5"
                    >
                      Monthly Overall Budget ({primaryCurrency})
                    </label>
                    <input
                      id="onboard-budget"
                      type="number"
                      min="0"
                      step="any"
                      value={monthlyBudget}
                      onChange={(e) => setMonthlyBudget(e.target.value)}
                      className="w-full min-h-[44px] rounded-xl glass-subtle px-3.5 py-2.5 text-sm text-white font-mono focus:border-emerald-500 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="onboard-startday"
                      className="block text-xs font-medium text-slate-300 mb-1.5"
                    >
                      Financial Month Start Day (1–28)
                    </label>
                    <input
                      id="onboard-startday"
                      type="number"
                      min="1"
                      max="28"
                      value={financialMonthStartDay}
                      onChange={(e) => setFinancialMonthStartDay(e.target.value)}
                      className="w-full min-h-[44px] rounded-xl glass-subtle px-3.5 py-2.5 text-sm text-white font-mono focus:border-emerald-500 focus:outline-none"
                    />
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setStep(2)}
                  className="btn-emerald-glow w-full min-h-[48px] inline-flex items-center justify-center gap-2 rounded-xl px-5 py-3 text-sm font-semibold text-slate-950 cursor-pointer"
                >
                  <span>Continue to Wallets</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </motion.div>
            ) : (
              <motion.div
                key="step2"
                initial={{ opacity: 0, x: 10 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -10 }}
                transition={{ duration: 0.2 }}
                className="space-y-4"
              >
                <div className="grid sm:grid-cols-2 gap-4">
                  <div>
                    <label
                      htmlFor="onboard-cash"
                      className="block text-xs font-medium text-slate-300 mb-1.5"
                    >
                      Cash in Hand ({primaryCurrency})
                    </label>
                    <input
                      id="onboard-cash"
                      type="number"
                      step="any"
                      value={cashOpeningBalance}
                      onChange={(e) => setCashOpeningBalance(e.target.value)}
                      className="w-full min-h-[44px] rounded-xl glass-subtle px-3.5 py-2.5 text-sm text-white font-mono focus:border-emerald-500 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="onboard-bank-bal"
                      className="block text-xs font-medium text-slate-300 mb-1.5"
                    >
                      Bank Opening Balance ({primaryCurrency})
                    </label>
                    <input
                      id="onboard-bank-bal"
                      type="number"
                      step="any"
                      value={bankOpeningBalance}
                      onChange={(e) => setBankOpeningBalance(e.target.value)}
                      className="w-full min-h-[44px] rounded-xl glass-subtle px-3.5 py-2.5 text-sm text-white font-mono focus:border-emerald-500 focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="onboard-bank-name"
                    className="block text-xs font-medium text-slate-300 mb-1.5"
                  >
                    Primary Bank Account Label
                  </label>
                  <div className="relative">
                    <Wallet className="w-4 h-4 text-slate-500 absolute left-3.5 top-3.5" />
                    <input
                      id="onboard-bank-name"
                      type="text"
                      maxLength={60}
                      value={bankName}
                      onChange={(e) => setBankName(e.target.value)}
                      placeholder="e.g. Emirates NBD / ADCB / HDFC"
                      className="w-full min-h-[44px] rounded-xl glass-subtle pl-10 pr-3.5 py-2.5 text-sm text-white focus:border-emerald-500 focus:outline-none"
                    />
                  </div>
                </div>

                <div className="pt-2 border-t border-white/[0.07]">
                  <label className="flex items-center gap-3 cursor-pointer py-1">
                    <input
                      type="checkbox"
                      checked={includeCreditCard}
                      onChange={(e) => setIncludeCreditCard(e.target.checked)}
                      className="w-4 h-4 rounded accent-emerald-500"
                    />
                    <span className="text-sm text-slate-200 flex items-center gap-2">
                      <CreditCard className="w-4 h-4 text-emerald-400" />
                      Also create a Credit Card wallet
                    </span>
                  </label>

                  {includeCreditCard && (
                    <div className="grid sm:grid-cols-2 gap-3 mt-3">
                      <input
                        type="text"
                        maxLength={60}
                        value={creditCardName}
                        onChange={(e) => setCreditCardName(e.target.value)}
                        placeholder="Card Label"
                        aria-label="Credit Card Label"
                        className="w-full min-h-[44px] rounded-xl glass-subtle px-3.5 py-2.5 text-sm text-white focus:border-emerald-500 focus:outline-none"
                      />
                      <input
                        type="number"
                        min="0"
                        value={creditLimit}
                        onChange={(e) => setCreditLimit(e.target.value)}
                        placeholder="Credit Limit"
                        aria-label="Credit Limit"
                        className="w-full min-h-[44px] rounded-xl glass-subtle px-3.5 py-2.5 text-sm text-white font-mono focus:border-emerald-500 focus:outline-none"
                      />
                    </div>
                  )}
                </div>

                <div className="flex items-center gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => setStep(1)}
                    className="min-h-[48px] rounded-xl glass-subtle px-5 py-3 text-sm font-medium text-slate-300 hover:bg-white/5 transition-colors active:scale-[0.98] cursor-pointer"
                  >
                    Back
                  </button>
                  <button
                    type="submit"
                    disabled={submitting}
                    className="btn-emerald-glow flex-1 min-h-[48px] inline-flex items-center justify-center gap-2 rounded-xl px-5 py-3 text-sm font-semibold text-slate-950 disabled:opacity-60 cursor-pointer"
                  >
                    <Check className="w-4 h-4" />
                    <span>{submitting ? 'Setting up vault...' : 'Launch KHARCHA'}</span>
                  </button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </motion.form>
      </div>
    </div>
  );
};
