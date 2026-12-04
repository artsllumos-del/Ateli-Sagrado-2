import React from 'react';
import { Search, X } from 'lucide-react';

export interface FilterOption {
  id?: string;
  value?: string;
  label: string;
  count?: number;
}

export interface FilterBarProps {
  searchQuery?: string;
  search?: string;
  onSearchChange?: (query: string) => void;
  searchPlaceholder?: string;
  activeFilter?: string;
  selectedFilter?: string;
  onFilterChange?: (filterId: string) => void;
  filterOptions?: FilterOption[];
  segmentedOptions?: FilterOption[];
  selectedSegment?: string;
  onSegmentChange?: (segmentId: string) => void;
  extraFilters?: React.ReactNode;
  actions?: React.ReactNode;
  resultCount?: number;
  className?: string;
}

export const FilterBar: React.FC<FilterBarProps> = ({
  searchQuery,
  search,
  onSearchChange,
  searchPlaceholder = 'Buscar...',
  activeFilter,
  selectedFilter,
  onFilterChange,
  filterOptions,
  segmentedOptions,
  selectedSegment,
  onSegmentChange,
  extraFilters,
  actions,
  resultCount,
  className = '',
}) => {
  const effectiveSearch = searchQuery !== undefined ? searchQuery : search;
  const effectiveOptions = filterOptions || segmentedOptions;
  const effectiveActive = activeFilter || selectedFilter || selectedSegment;
  const effectiveOnChange = onFilterChange || onSegmentChange;
  return (
    <div className={`space-y-3 ${className}`}>
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
        {/* Search input if enabled */}
        {onSearchChange && (
          <div className="relative flex-1 sm:max-w-md">
            <Search size={14} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
            <input
              type="text"
              value={effectiveSearch || ''}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder={searchPlaceholder}
              className="w-full bg-white/95 pl-9.5 pr-8 py-2.5 sm:py-2 text-sm rounded-xl border border-slate-200/90 text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-amber-500 focus:ring-2 focus:ring-amber-500/20 shadow-2xs min-h-[42px] sm:min-h-0"
            />
            {effectiveSearch && (
              <button
                type="button"
                onClick={() => onSearchChange('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 p-1 rounded cursor-pointer"
                title="Limpar busca"
                aria-label="Limpar busca"
              >
                <X size={14} />
              </button>
            )}
          </div>
        )}

        {/* Extra selects, date pickers, or custom slots */}
        {extraFilters && (
          <div className="flex items-center gap-2 flex-wrap">
            {extraFilters}
          </div>
        )}

        {/* Action buttons (e.g. Export, New) */}
        {actions && (
          <div className="flex items-center gap-2 flex-wrap shrink-0">
            {actions}
          </div>
        )}
      </div>

      {/* Segmented Filter Pills (Tabs) */}
      {(effectiveOptions && effectiveOptions.length > 0 && effectiveOnChange) && (
        <div className="flex flex-wrap sm:flex-nowrap items-center justify-between gap-2 overflow-x-auto pb-1 no-scrollbar">
          <div className="flex items-center gap-1 p-1 bg-slate-100/90 backdrop-blur-xs rounded-xl border border-slate-200/70 shrink-0 max-w-full overflow-x-auto no-scrollbar">
            {effectiveOptions.map((opt) => {
              const optId = opt.id ?? opt.value ?? '';
              const isActive = effectiveActive === optId;
              return (
                <button
                  key={optId}
                  type="button"
                  onClick={() => effectiveOnChange(optId)}
                  className={`
                    px-3 py-2 sm:py-1.5 min-h-[36px] sm:min-h-0 text-xs font-semibold rounded-lg transition-all duration-150 whitespace-nowrap shrink-0 cursor-pointer flex items-center gap-1.5 active:scale-[0.98]
                    ${isActive 
                      ? 'bg-slate-900 text-white shadow-xs' 
                      : 'text-slate-600 hover:text-slate-900 hover:bg-white/60'}
                  `}
                >
                  <span>{opt.label}</span>
                  {typeof opt.count === 'number' && (
                    <span className={`text-[10px] font-mono tabular-nums px-1.5 py-0.2 rounded-md ${isActive ? 'bg-white/20 text-white font-bold' : 'bg-slate-200/80 text-slate-600'}`}>
                      {opt.count}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          {typeof resultCount === 'number' && (
            <span className="text-[11px] text-slate-500 font-medium whitespace-nowrap pl-1">
              {resultCount} {resultCount === 1 ? 'resultado' : 'resultados'}
            </span>
          )}
        </div>
      )}
    </div>
  );
};
