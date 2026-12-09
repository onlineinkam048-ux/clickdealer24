import React, { useState, useEffect } from 'react';
import { Receipt } from 'lucide-react';
import { User } from '../types';
import { getAllInvoices, subscribeToStore } from '../lib/storage';

interface UserInvoiceViewProps {
  currentUser: User;
}

export const UserInvoiceView: React.FC<UserInvoiceViewProps> = ({ currentUser }) => {
  const [invoices, setInvoices] = useState(getAllInvoices().filter(i => i.userId === currentUser.id));

  useEffect(() => {
    const unsub = subscribeToStore(() => {
      setInvoices(getAllInvoices().filter(i => i.userId === currentUser.id));
    });
    return () => unsub();
  }, [currentUser.id]);

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      <div className="bg-slate-900/90 border border-indigo-500/30 rounded-2xl p-6 shadow-2xl">
        <div className="flex items-center space-x-2 mb-6 border-b border-indigo-500/20 pb-4">
          <Receipt className="w-5 h-5 text-indigo-400" />
          <h3 className="text-sm font-black text-white uppercase tracking-wider">My Invoices (আমার ইনভয়েসসমূহ)</h3>
        </div>
        
        <div className="bg-slate-950 rounded-xl border border-slate-800 overflow-hidden">
            <table className="w-full text-left text-xs">
                <thead>
                    <tr className="bg-slate-900 text-slate-400">
                        <th className="p-3">Period</th>
                        <th className="p-3">Amount</th>
                        <th className="p-3">Status</th>
                    </tr>
                </thead>
                <tbody className="divide-y divide-slate-800">
                  {invoices.length === 0 ? (
                    <tr>
                        <td colSpan={3} className="p-4 text-center text-slate-500 italic">No invoices found.</td>
                    </tr>
                  ) : (
                    invoices.sort((a, b) => b.periodStart.localeCompare(a.periodStart)).map(inv => (
                      <tr key={inv.id} className="hover:bg-slate-900/50">
                        <td className="p-3 text-slate-200">{inv.periodStart} to {inv.periodEnd}</td>
                        <td className="p-3 font-bold text-white">${inv.amount.toFixed(2)}</td>
                        <td className="p-3">
                            <span className={`px-3 py-1 rounded-full text-[10px] font-bold ${inv.status === 'approved' ? 'bg-emerald-900 text-emerald-300' : 'bg-slate-800 text-slate-400'}`}>
                                {inv.status.toUpperCase()}
                            </span>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
            </table>
        </div>
      </div>
    </div>
  );
};
