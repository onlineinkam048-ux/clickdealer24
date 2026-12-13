import React from 'react';
import { X, Headphones, Shield, Briefcase } from 'lucide-react';
import { User } from '../types';
import { AdminContactCard } from './AdminContactCard';
import { ManagerContactCard } from './ManagerContactCard';

interface ContactModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentUser: User;
}

export const ContactModal: React.FC<ContactModalProps> = ({
  isOpen,
  onClose,
  currentUser,
}) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4">
      <div className="bg-slate-900 border border-slate-700/80 rounded-3xl max-w-2xl w-full p-6 shadow-2xl relative animate-in zoom-in-95 max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between pb-3 border-b border-slate-800">
          <div className="flex items-center space-x-2">
            <Headphones className="w-5 h-5 text-indigo-400" />
            <div>
              <h3 className="text-sm font-bold text-white tracking-wide">
                CLICK☄DEALER Dedicated Support & Account Leadership
              </h3>
              <p className="text-xs text-slate-400">
                Direct channels to network administration and your assigned affiliate manager.
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-full bg-slate-800 text-slate-400 hover:text-white"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="mt-5 space-y-5">
          {currentUser.role === 'publisher' &&
          Boolean(currentUser.assignedManagerId || currentUser.referredByManagerId) ? (
            <div>
              <div className="text-[11px] font-bold text-purple-300 uppercase tracking-wider mb-2 flex items-center space-x-1">
                <Briefcase className="w-3.5 h-3.5" />
                <span>নেটওয়ার্ক ম্যানেজার (Assigned Affiliate Manager)</span>
              </div>
              <ManagerContactCard currentUser={currentUser} />
            </div>
          ) : (
            <div>
              <div className="text-[11px] font-bold text-rose-300 uppercase tracking-wider mb-2 flex items-center space-x-1">
                <Shield className="w-3.5 h-3.5" />
                <span>নেটওয়ার্ক অ্যাডমিন (Super Admin)</span>
              </div>
              <AdminContactCard currentUser={currentUser} />
            </div>
          )}
        </div>

        <div className="mt-5 pt-4 border-t border-slate-800 flex justify-end">
          <button
            onClick={onClose}
            className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-xl text-xs font-semibold"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};
