import React from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';

interface PaginationProps {
  currentPage: number;
  totalPages: number;
  totalItems: number;
  pageSize: number;
  onPageChange: (page: number) => void;
  activeLanguage?: 'es' | 'en';
}

export const Pagination: React.FC<PaginationProps> = ({
  currentPage,
  totalPages,
  totalItems,
  pageSize,
  onPageChange,
  activeLanguage = 'es',
}) => {
  if (totalItems === 0) return null;

  const startItem = (currentPage - 1) * pageSize + 1;
  const endItem = Math.min(currentPage * pageSize, totalItems);

  return (
    <div className="flex flex-col sm:flex-row items-center justify-between gap-3 px-4 py-3 bg-white border-t border-slate-100 text-xs text-slate-500 font-medium select-none">
      <div className="font-semibold text-slate-500 text-[11px]">
        {activeLanguage === 'es'
          ? `Mostrando ${startItem}-${endItem} de ${totalItems} ${totalItems === 1 ? 'resultado' : 'resultados'}`
          : `Showing ${startItem}-${endItem} of ${totalItems} ${totalItems === 1 ? 'result' : 'results'}`}
      </div>

      {totalPages > 1 && (
        <div className="flex items-center space-x-1.5">
          <button
            onClick={() => onPageChange(currentPage - 1)}
            disabled={currentPage === 1}
            className="p-1 rounded-none bg-[#f2f2f2] hover:bg-[#eaeaea] disabled:opacity-40 disabled:hover:bg-[#f2f2f2] disabled:cursor-not-allowed transition-colors text-slate-800 shadow-none cursor-pointer"
            title={activeLanguage === 'es' ? 'Página anterior' : 'Previous page'}
          >
            <ChevronLeft className="h-4 w-4" strokeWidth={1.6} />
          </button>

          <span className="px-2.5 py-0.5 font-bold text-slate-800 font-mono text-[11px] bg-[#f2f2f2] rounded-none">
            {currentPage} / {totalPages}
          </span>

          <button
            onClick={() => onPageChange(currentPage + 1)}
            disabled={currentPage === totalPages}
            className="p-1 rounded-none bg-[#f2f2f2] hover:bg-[#eaeaea] disabled:opacity-40 disabled:hover:bg-[#f2f2f2] disabled:cursor-not-allowed transition-colors text-slate-800 shadow-none cursor-pointer"
            title={activeLanguage === 'es' ? 'Página siguiente' : 'Next page'}
          >
            <ChevronRight className="h-4 w-4" strokeWidth={1.6} />
          </button>
        </div>
      )}
    </div>
  );
};
