export interface PaginationProps {
  page: number;
  /** Null until the first response tells how many pages exist. */
  totalPages: number | null;
  disabled: boolean;
  onPrevious: () => void;
  onNext: () => void;
}
