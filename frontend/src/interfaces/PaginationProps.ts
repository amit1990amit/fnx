/** Props of the `Pagination` component ("הקודם", "עמוד X מתוך Y", "הבא"). */
export interface PaginationProps {
  /** The current applied page, starting at 1. */
  page: number;
  /** Null until the first response tells how many pages exist. */
  totalPages: number | null;
  /** Disables both buttons, for example while the list is loading. */
  disabled: boolean;
  /** Called when the previous page is requested. */
  onPrevious: () => void;
  /** Called when the next page is requested. */
  onNext: () => void;
}
