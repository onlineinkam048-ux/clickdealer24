import React, { useState } from 'react';
import { Search, X, Layers, Users, CheckSquare, MousePointer, ArrowRight, Zap } from 'lucide-react';
import { getAllOffers, getAllUsers, getAllConversions, getAllClicks, getAllSmartlinks } from '../lib/storage';

import { User } from '../types';

interface SearchModalProps {
  isOpen: boolean;
  onClose: () => void;
  onNavigate: (view: string) => void;
  currentUser?: User;
}

export const SearchModal: React.FC<SearchModalProps> = ({
  isOpen,
  onClose,
  onNavigate,
  currentUser,
}) => {
  const [query, setQuery] = useState('');

  if (!isOpen) return null;

  const isSuperAdmin = currentUser?.role === 'super_admin';
  const offers = getAllOffers();
  const smartlinks = getAllSmartlinks();
  const users = getAllUsers();
  const conversions = getAllConversions();

  const q = query.toLowerCase().trim();

  const matchingOffers = q
    ? offers.filter((o) => o.name.toLowerCase().includes(q) || o.offerCode.toLowerCase().includes(q))
    : [];

  const matchingSmartlinks = q
    ? smartlinks.filter((s) => s.name.toLowerCase().includes(q) || s.smartlinkCode.toLowerCase().includes(q) || s.vertical.toLowerCase().includes(q))
    : [];

  const matchingUsers = q && isSuperAdmin
    ? users.filter((u) => u.name.toLowerCase().includes(q) || u.email.toLowerCase().includes(q))
    : [];

  const matchingConversions = q
    ? conversions.filter(
        (c) =>
          (isSuperAdmin || !currentUser || c.publisherId === currentUser.id) &&
          (c.clickId.toLowerCase().includes(q) || c.txid.toLowerCase().includes(q))
      )
    : [];

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-start justify-center pt-20 p-4">
      <div className="bg-slate-900 border border-slate-700/80 rounded-2xl max-w-xl w-full p-4 shadow-2xl animate-in zoom-in-95">
        <div className="relative">
          <Search className="w-4 h-4 absolute left-3.5 top-3.5 text-slate-400" />
          <input
            type="text"
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Type to search offers, publishers, click IDs, or TXID..."
            className="w-full pl-10 pr-10 py-3 bg-slate-950 border border-slate-800 rounded-xl text-sm text-slate-200 focus:outline-none focus:border-indigo-500"
          />
          <button
            onClick={onClose}
            className="absolute right-3 top-3 text-slate-400 hover:text-white"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {q && (
          <div className="mt-4 max-h-80 overflow-y-auto space-y-4 text-xs">
            {matchingOffers.length > 0 && (
              <div>
                <p className="text-[10px] font-bold text-slate-500 uppercase px-1 mb-1 flex items-center space-x-1">
                  <Layers className="w-3 h-3 text-indigo-400" />
                  <span>CPA Offers ({matchingOffers.length})</span>
                </p>
                <div className="space-y-1">
                  {matchingOffers.map((off) => (
                    <div
                      key={off.id}
                      onClick={() => {
                        onNavigate('offers');
                        onClose();
                      }}
                      className="p-2 rounded-lg bg-slate-950 hover:bg-slate-800 cursor-pointer flex items-center justify-between"
                    >
                      <span className="font-semibold text-slate-200">
                        [{off.offerCode}] {off.name}
                      </span>
                      <span className="text-emerald-400 font-mono font-bold">${off.payout.toFixed(2)}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {matchingSmartlinks.length > 0 && (
              <div>
                <p className="text-[10px] font-bold text-slate-500 uppercase px-1 mb-1 flex items-center space-x-1">
                  <Zap className="w-3 h-3 text-indigo-400" />
                  <span>Smartlinks ({matchingSmartlinks.length})</span>
                </p>
                <div className="space-y-1">
                  {matchingSmartlinks.map((sl) => (
                    <div
                      key={sl.id}
                      onClick={() => {
                        onNavigate('smartlinks');
                        onClose();
                      }}
                      className="p-2 rounded-lg bg-slate-950 hover:bg-slate-800 cursor-pointer flex items-center justify-between"
                    >
                      <span className="font-semibold text-slate-200">
                        [{sl.smartlinkCode}] {sl.name}
                      </span>
                      <span className="text-indigo-400 font-mono font-bold">${sl.epc.toFixed(2)} EPC</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {matchingUsers.length > 0 && (
              <div>
                <p className="text-[10px] font-bold text-slate-500 uppercase px-1 mb-1 flex items-center space-x-1">
                  <Users className="w-3 h-3 text-purple-400" />
                  <span>Users & Publishers ({matchingUsers.length})</span>
                </p>
                <div className="space-y-1">
                  {matchingUsers.map((u) => (
                    <div
                      key={u.id}
                      onClick={() => {
                        onNavigate('users');
                        onClose();
                      }}
                      className="p-2 rounded-lg bg-slate-950 hover:bg-slate-800 cursor-pointer flex items-center justify-between"
                    >
                      <div>
                        <span className="font-semibold text-slate-200">{u.name}</span>
                        <span className="text-[10px] text-slate-500 ml-2">{u.email}</span>
                      </div>
                      <span className="text-[10px] uppercase font-bold text-indigo-300">{u.role}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {matchingConversions.length > 0 && (
              <div>
                <p className="text-[10px] font-bold text-slate-500 uppercase px-1 mb-1 flex items-center space-x-1">
                  <CheckSquare className="w-3 h-3 text-emerald-400" />
                  <span>Conversions ({matchingConversions.length})</span>
                </p>
                <div className="space-y-1">
                  {matchingConversions.map((cnv) => (
                    <div
                      key={cnv.id}
                      onClick={() => {
                        onNavigate('conversions');
                        onClose();
                      }}
                      className="p-2 rounded-lg bg-slate-950 hover:bg-slate-800 cursor-pointer flex items-center justify-between"
                    >
                      <span className="font-mono text-slate-300">{cnv.clickId}</span>
                      <span className="text-emerald-400 font-mono font-bold">${cnv.payout.toFixed(2)}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {matchingOffers.length === 0 &&
              matchingUsers.length === 0 &&
              matchingConversions.length === 0 && (
                <p className="text-center text-slate-500 py-6">
                  No records match "{query}".
                </p>
              )}
          </div>
        )}

        <div className="mt-3 pt-3 border-t border-slate-800 flex justify-between text-[11px] text-slate-500">
          <span>Search global CPA platform records</span>
          <kbd className="px-1.5 py-0.5 rounded bg-slate-800 border border-slate-700 font-mono text-[10px]">
            ESC to close
          </kbd>
        </div>
      </div>
    </div>
  );
};
