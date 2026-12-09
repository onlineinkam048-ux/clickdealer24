import React from 'react';
import { Sparkles, ArrowRight, DollarSign } from 'lucide-react';
import { Offer } from '../types';

interface PromotedOfferCardProps {
  offer: Offer;
  onViewOffer: (offerId: string) => void;
}

export const PromotedOfferCard: React.FC<PromotedOfferCardProps> = ({ offer, onViewOffer }) => {
  return (
    <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-indigo-900 to-purple-900 border border-indigo-500/50 p-6 shadow-xl">
      <div className="absolute top-0 right-0 p-3">
        <div className="flex items-center space-x-1.5 px-2.5 py-1 rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/30 text-[10px] font-bold uppercase tracking-wider">
          <Sparkles className="w-3 h-3" />
          <span>Sponsored</span>
        </div>
      </div>
      
      <div className="flex items-center space-x-4">
        <img 
          src={offer.image} 
          alt={offer.name} 
          className="w-16 h-16 rounded-xl object-cover border border-indigo-400/30"
        />
        <div className="flex-1">
          <h3 className="text-sm font-bold text-white leading-tight">{offer.name}</h3>
          <p className="text-[11px] text-indigo-200 mt-1 line-clamp-1">{offer.conversionType || 'CPA'} • {offer.category}</p>
        </div>
      </div>
      
      <div className="mt-5 flex items-center justify-between">
        <div className="flex items-center space-x-2 text-white">
          <DollarSign className="w-4 h-4 text-emerald-400" />
          <span className="text-xl font-black font-mono">${offer.payout.toFixed(2)}</span>
          <span className="text-[10px] text-indigo-300 font-semibold uppercase">{offer.conversionType || 'CPA'}</span>
        </div>
        <button
          onClick={() => onViewOffer(offer.id)}
          className="px-4 py-1.5 rounded-lg bg-white text-indigo-900 text-xs font-bold hover:bg-indigo-50 transition-colors flex items-center space-x-1"
        >
          <span>Run Offer</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
};
