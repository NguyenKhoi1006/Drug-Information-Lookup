// components/Pagination.tsx
import { useMemo } from 'react';

interface PaginationProps {
  currentPage: number;
  totalPages: number;
  onPageChange: (page: number) => void;
  onPrevious: () => void;
  onNext: () => void;
  canGoPrev: boolean;
  canGoNext: boolean;
  startIndex: number;
  endIndex: number;
  totalItems: number;
}

export function Pagination({
  currentPage,
  totalPages,
  onPageChange,
  onPrevious,
  onNext,
  canGoPrev,
  canGoNext,
  startIndex,
  endIndex,
  totalItems,
}: PaginationProps) {
  const pageNumbers = useMemo(() => {
    const pages: (number | string)[] = [];
    const maxPagesToShow = 7;

    if (totalPages <= maxPagesToShow) {
      for (let i = 1; i <= totalPages; i++) {
        pages.push(i);
      }
    } else {
      if (currentPage <= 3) {
        for (let i = 1; i <= 5; i++) pages.push(i);
        pages.push('...');
        pages.push(totalPages);
      } else if (currentPage >= totalPages - 2) {
        pages.push(1);
        pages.push('...');
        for (let i = totalPages - 4; i <= totalPages; i++) pages.push(i);
      } else {
        pages.push(1);
        pages.push('...');
        for (let i = currentPage - 1; i <= currentPage + 1; i++) {
          pages.push(i);
        }
        pages.push('...');
        pages.push(totalPages);
      }
    }

    return pages;
  }, [currentPage, totalPages]);

  if (totalPages <= 1) {
    return null;
  }

  return (
    <div className="flex flex-col sm:flex-row items-center justify-between gap-4 mt-8 pt-6 border-t border-gray-200">
      <div className="text-sm text-gray-600 text-[15px]">
        Hiển thị <span className="font-semibold text-gray-900">{startIndex}</span> -{' '}
        <span className="font-semibold text-gray-900">{endIndex}</span> trong tổng số{' '}
        <span className="font-semibold text-gray-900">{totalItems}</span> loại thuốc
      </div>

      <div className="flex items-center gap-2" >
        <button
          onClick={onPrevious}
          disabled={!canGoPrev}
          className={`px-3 py-2 rounded-lg font-medium text-sm transition-colors ${
            canGoPrev 
              ? 'bg-white border border-gray-300 text-gray-700 hover:bg-gray-50' 
              : 'bg-gray-100 text-gray-400 cursor-not-allowed'
          }`}
            style={{ borderRadius: '20px' }}
        >
          ← Trước
        </button>

        <div className="hidden sm:flex items-center gap-1">
          {pageNumbers.map((page, index) => (
            <div key={index}>
              {page === '...' ? (
                <span className="px-3 py-2 text-gray-400">...</span>
              ) : (
                <button
                  onClick={() => onPageChange(page as number)}
                  className={`px-3 py-2 rounded-lg font-medium text-sm transition-colors min-w-[40px] ${
                    page === currentPage
                      ? 'bg-blue-600 text-white'
                      : 'bg-white border border-gray-300 text-gray-700 hover:bg-gray-50'
                  }`}
                  style={{ borderRadius: '20px' }}
                >
                  {page}
                </button>
              )}
            </div>
          ))}
        </div>

        <button
          onClick={onNext}
          disabled={!canGoNext}
          className={`px-3 py-2 font-medium text-sm transition-colors ${
            canGoNext 
              ? 'bg-white border border-gray-300 text-gray-700 hover:bg-gray-50' 
              : 'bg-gray-100 text-gray-400 cursor-not-allowed'
          }`}
          style={{ borderRadius: '20px' }}
        >
          Sau →
        </button>
      </div>
    </div>
  );
}
