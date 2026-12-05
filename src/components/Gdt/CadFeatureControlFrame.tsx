import React from 'react';
import GdtSymbolSvg from './GdtSymbolSvg';
import type { GdtSymbolName } from './GdtSymbolSvg';

interface CadFeatureControlFrameProps {
  symbolName: GdtSymbolName | string;
  tolerance: string;
  modifier?: 'MMC' | 'LMC' | 'RFS' | string;
  primaryDatum?: string;
  secondaryDatum?: string;
  tertiaryDatum?: string;
  diameterZone?: boolean;
  withLeader?: boolean;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
  highlightedCompartment?: 'symbol' | 'tolerance' | 'modifier' | 'datumA' | 'datumB' | 'datumC' | null;
}

export const CadFeatureControlFrame: React.FC<CadFeatureControlFrameProps> = ({
  symbolName,
  tolerance,
  modifier,
  primaryDatum,
  secondaryDatum,
  tertiaryDatum,
  diameterZone,
  withLeader = false,
  size = 'md',
  className = '',
  highlightedCompartment = null,
}) => {
  const isCylindrical =
    diameterZone !== undefined
      ? diameterZone
      : tolerance.includes('⌀') || tolerance.includes('Ø') || symbolName.includes('position');

  const cleanTol = tolerance.replace(/⌀|Ø/g, '').trim();

  // Size scalers
  const sizeClasses = {
    sm: {
      height: 'h-7',
      cellPadding: 'px-2 py-0.5',
      text: 'text-[11px]',
      symSize: 14,
      modSize: 'w-3.5 h-3.5 text-[9px]',
    },
    md: {
      height: 'h-9',
      cellPadding: 'px-3 py-1',
      text: 'text-xs',
      symSize: 18,
      modSize: 'w-4 h-4 text-[10px]',
    },
    lg: {
      height: 'h-11',
      cellPadding: 'px-4 py-1.5',
      text: 'text-sm',
      symSize: 22,
      modSize: 'w-5 h-5 text-xs',
    },
  }[size];

  return (
    <div className={`inline-flex items-center gap-1.5 font-mono select-none ${className}`}>
      {withLeader && (
        <div className="flex items-center text-cyan-600 mr-0.5 shrink-0">
          {/* Dimension leader line with 45° elbow and arrow */}
          <svg width="28" height="24" viewBox="0 0 28 24" fill="none" className="overflow-visible">
            {/* Arrowhead */}
            <polygon points="0,12 8,9 8,15" fill="#0891b2" />
            {/* Leader horizontal and elbow line */}
            <polyline points="7,12 18,12 28,12" stroke="#0891b2" strokeWidth="1.5" strokeLinecap="round" />
            <circle cx="27" cy="12" r="1.5" fill="#0891b2" />
          </svg>
        </div>
      )}

      {/* Main Feature Control Frame (FCF) Box */}
      <div
        className={`inline-flex items-stretch border-2 border-slate-700 bg-white shadow-xs rounded-[2px] overflow-hidden ${sizeClasses.height}`}
      >
        {/* Compartment 1: Geometric Characteristic Symbol */}
        <div
          title="Geometric Characteristic Symbol"
          className={`flex items-center justify-center border-r-2 border-slate-700 bg-cyan-50/90 transition-colors ${sizeClasses.cellPadding} ${
            highlightedCompartment === 'symbol' ? 'bg-cyan-100 ring-2 ring-cyan-500' : ''
          }`}
        >
          <GdtSymbolSvg
            name={symbolName}
            size={sizeClasses.symSize}
            color="#0891b2"
            strokeWidth={2.2}
          />
        </div>

        {/* Compartment 2: Tolerance Value & Modifiers */}
        <div
          title="Tolerance Value & Zone"
          className={`flex items-center justify-center gap-1 border-r-2 border-slate-700 px-2.5 font-bold tracking-tight text-slate-900 transition-colors ${
            highlightedCompartment === 'tolerance' ? 'bg-cyan-100 ring-2 ring-cyan-500' : ''
          }`}
        >
          {isCylindrical && (
            <span className="text-cyan-700 font-bold" title="Cylindrical (Diameter) Zone">
              ⌀
            </span>
          )}
          <span className={sizeClasses.text}>{cleanTol}</span>

          {modifier && modifier !== 'RFS' && (
            <span
              title={`Material Condition: ${modifier === 'MMC' ? 'Maximum Material Condition (MMC)' : 'Least Material Condition (LMC)'}`}
              className={`inline-flex items-center justify-center rounded-full border border-cyan-600 bg-cyan-50 font-black text-cyan-800 ml-0.5 ${sizeClasses.modSize}`}
            >
              {modifier === 'MMC' ? 'M' : modifier === 'LMC' ? 'L' : modifier[0]}
            </span>
          )}
        </div>

        {/* Compartment 3: Primary Datum Reference */}
        {primaryDatum && (
          <div
            title="Primary Datum Reference"
            className={`flex items-center justify-center font-bold text-amber-700 bg-amber-50/40 ${primaryDatum && (secondaryDatum || tertiaryDatum) ? 'border-r-2 border-slate-700' : ''} ${sizeClasses.cellPadding} ${
              highlightedCompartment === 'datumA' ? 'bg-amber-100 ring-2 ring-amber-500' : ''
            }`}
          >
            <span className={sizeClasses.text}>{primaryDatum}</span>
          </div>
        )}

        {/* Compartment 4: Secondary Datum Reference */}
        {secondaryDatum && (
          <div
            title="Secondary Datum Reference"
            className={`flex items-center justify-center font-bold text-amber-700 bg-amber-50/40 ${tertiaryDatum ? 'border-r-2 border-slate-700' : ''} ${sizeClasses.cellPadding} ${
              highlightedCompartment === 'datumB' ? 'bg-amber-100 ring-2 ring-amber-500' : ''
            }`}
          >
            <span className={sizeClasses.text}>{secondaryDatum}</span>
          </div>
        )}

        {/* Compartment 5: Tertiary Datum Reference */}
        {tertiaryDatum && (
          <div
            title="Tertiary Datum Reference"
            className={`flex items-center justify-center font-bold text-amber-700 bg-amber-50/40 ${sizeClasses.cellPadding} ${
              highlightedCompartment === 'datumC' ? 'bg-amber-100 ring-2 ring-amber-500' : ''
            }`}
          >
            <span className={sizeClasses.text}>{tertiaryDatum}</span>
          </div>
        )}
      </div>
    </div>
  );
};

export default CadFeatureControlFrame;
