import React from 'react';
import { Wallet } from 'lucide-react';
import { User } from '../types';

interface BalanceDisplayProps {
  user: User;
}

export const BalanceDisplay: React.FC<BalanceDisplayProps> = ({ user }) => {
  return (
    <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-blue-50 border border-blue-100 text-blue-700 dark:bg-slate-800 dark:border-slate-700 dark:text-blue-300">
      <Wallet className="w-4 h-4" />
      <span className="font-bold font-mono text-sm">${user.balance.available.toFixed(2)}</span>
    </div>
  );
};
