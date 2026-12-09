import React, { useState, useMemo, useEffect } from 'react';
import { Receipt, Trash2, CheckCircle, AlertCircle } from 'lucide-react';
import { User, Invoice } from '../types';
import {
  getAllUsers,
  getAllInvoices,
  getAllConversions,
  createInvoice,
  approveInvoice,
  deleteInvoice,
  deleteAllInvoices,
  subscribeToStore,
} from '../lib/storage';

interface InvoiceManagementViewProps {
  currentUser: User;
}

export const InvoiceManagementView: React.FC<InvoiceManagementViewProps> = ({ currentUser }) => {
  const [users, setUsers] = useState(getAllUsers());
  const [conversions, setConversions] = useState(getAllConversions());
  const [invoices, setInvoices] = useState(getAllInvoices());
  const [startDate, setStartDate] = useState(new Date(new Date().getFullYear(), new Date().getMonth(), 1).toISOString().substring(0, 10));
  const [endDate, setEndDate] = useState(new Date().toISOString().substring(0, 10));

  useEffect(() => {
    const unsub = subscribeToStore(() => {
      setUsers(getAllUsers());
      setConversions(getAllConversions());
      setInvoices(getAllInvoices());
    });
    return () => unsub();
  }, []);

  const userEarnings = useMemo(() => {
    const earningsMap: Record<string, number> = {};
    conversions.forEach(c => {
        if (c.status === 'approved' && c.timestamp >= startDate && c.timestamp <= endDate) {
            earningsMap[c.publisherId] = (earningsMap[c.publisherId] || 0) + c.payout;
        }
    });
    return earningsMap;
  }, [conversions, startDate, endDate]);

  const existingInvoices = useMemo(() => {
    return invoices.filter(inv => inv.periodStart === startDate && inv.periodEnd === endDate);
  }, [invoices, startDate, endDate]);

  const hasInvoice = (userId: string) => existingInvoices.some(inv => inv.userId === userId);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between bg-slate-900 border border-slate-800 rounded-xl p-4">
          <div className="flex items-center space-x-2">
            <Receipt className="w-6 h-6 text-indigo-400" />
            <h3 className="text-lg font-black text-white uppercase tracking-wider">Invoice Management</h3>
          </div>
          <div className="flex gap-2">
            <button onClick={() => {
                if (confirm('Are you sure you want to delete ALL invoices? This action cannot be undone.')) {
                    deleteAllInvoices(currentUser);
                }
            }} className="bg-rose-600 hover:bg-rose-500 text-white rounded-xl px-3 py-2 text-xs font-bold">Delete All History</button>
            <input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} className="bg-slate-950 border border-slate-700 rounded-xl p-2 text-xs text-white" />
            <input type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} className="bg-slate-950 border border-slate-700 rounded-xl p-2 text-xs text-white" />
          </div>
      </div>
        
      <div className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden">
        <table className="w-full text-left text-xs">
            <thead>
                <tr className="bg-slate-950 text-slate-400">
                    <th className="p-4">User/Manager</th>
                    <th className="p-4">Earnings</th>
                    <th className="p-4">Status</th>
                    <th className="p-4">Action</th>
                </tr>
            </thead>
            <tbody className="divide-y divide-slate-800">
                {users.filter(u => u.role !== 'super_admin' && (userEarnings[u.id] || 0) > 0).map(u => {
                    const amount = userEarnings[u.id] || 0;
                    const isSent = hasInvoice(u.id);
                    return (
                        <tr key={u.id} className="hover:bg-slate-950/50">
                            <td className="p-4 text-white font-bold">{u.name} ({u.role})</td>
                            <td className="p-4 text-emerald-400 font-mono font-bold">${amount.toFixed(2)}</td>
                            <td className="p-4">
                                {isSent ? (
                                    <span className="flex items-center text-emerald-500 font-bold"><CheckCircle className="w-3 h-3 mr-1" /> Invoice Sent</span>
                                ) : (
                                    <span className="flex items-center text-slate-500"><AlertCircle className="w-3 h-3 mr-1" /> Pending</span>
                                )}
                            </td>
                            <td className="p-4">
                                {!isSent ? (
                                  <button onClick={() => {
                                      createInvoice({
                                          userId: u.id,
                                          userName: u.name,
                                          amount: amount,
                                          currency: 'USD',
                                          periodStart: startDate,
                                          periodEnd: endDate,
                                          status: 'pending'
                                      });
                                  }} className="bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg px-3 py-1.5 text-[10px] font-bold">Send Invoice</button>
                                ) : null}
                            </td>
                        </tr>
                    )
                })}
            </tbody>
        </table>
      </div>
        
      <div className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden">
          <h4 className="p-4 text-xs font-bold text-slate-300 uppercase bg-slate-950 border-b border-slate-800">All Recent Invoices</h4>
          <table className="w-full text-left text-xs">
              <thead>
                  <tr className="bg-slate-950/50 text-slate-400">
                      <th className="p-4">User</th>
                      <th className="p-4">Amount</th>
                      <th className="p-4">Period</th>
                      <th className="p-4">Status</th>
                      <th className="p-4">Action</th>
                  </tr>
              </thead>
              <tbody className="divide-y divide-slate-800">
                  {invoices.map(inv => (
                      <tr key={inv.id} className="hover:bg-slate-950/30">
                          <td className="p-4 text-white">{inv.userName}</td>
                          <td className="p-4 text-emerald-400 font-mono">${inv.amount.toFixed(2)}</td>
                          <td className="p-4 text-slate-300">{inv.periodStart} - {inv.periodEnd}</td>
                          <td className="p-4 uppercase text-[10px]">{inv.status}</td>
                          <td className="p-4">
                              {inv.status === 'pending' && (
                                  <button onClick={() => approveInvoice(inv.id, currentUser)} className="text-emerald-400 hover:text-emerald-300 mr-2">
                                    <CheckCircle className="w-4 h-4" />
                                  </button>
                              )}
                              <button onClick={() => {
                                  console.log('DEBUG: Clicking delete for invoice:', inv.id);
                                  if (confirm('Are you sure you want to delete this invoice?')) {
                                      deleteInvoice(inv.id, currentUser);
                                  }
                              }} className="text-rose-400 hover:text-rose-300"><Trash2 className="w-4 h-4" /></button>
                          </td>
                      </tr>
                  ))}
              </tbody>
          </table>
      </div>
    </div>
  );
};
