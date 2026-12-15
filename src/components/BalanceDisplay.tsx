import React from 'react';
import { Wallet } from 'lucide-react';
import { User } from '../types';

interface BalanceDisplayProps {
  user: User;
}

export const BalanceDisplay: React.FC<BalanceDisplayProps> = ({ user }) => {
  return (
    <div className="flex items-center gap-1 sm:gap-2 px-2 py-1 sm:px-3 sm:py-1.5 rounded-full bg-blue-50 border border-blue-100 text-blue-700 dark:bg-slate-800 dark:border-slate-700 dark:text-blue-300 whitespace-nowrap shrink-0">
      <Wallet className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
      <span className="font-bold font-mono text-xs sm:text-sm">${user.balance.available.toFixed(2)}</span>
    </div>
  );
};
