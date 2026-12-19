import { ChevronLeft, ChevronRight } from "lucide-react";

export default function Pagination({ page, pages, total, onPageChange }) {
  if (!pages || pages <= 1) return null;

  return (
    <div className="pagination">
      <span className="pagination-info">
        Page {page} of {pages} {typeof total === "number" ? `(${total} total)` : ""}
      </span>
      <div className="pagination-controls">
        <button
          type="button"
          className="btn-outline btn-sm"
          disabled={page <= 1}
          onClick={() => onPageChange(page - 1)}
        >
          <ChevronLeft size={15} />
          <span>Previous</span>
        </button>
        <button
          type="button"
          className="btn-outline btn-sm"
          disabled={page >= pages}
          onClick={() => onPageChange(page + 1)}
        >
          <span>Next</span>
          <ChevronRight size={15} />
        </button>
      </div>
    </div>
  );
}
