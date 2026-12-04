import React from "react";
import { Dialog, DialogContent, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { X } from "lucide-react";

export interface AnalyticsDateFilterDialogProps {
  isOpen: boolean;
  onClose: () => void;
  /** Values for the native date inputs, in YYYY-MM-DD. */
  startDate: string;
  endDate: string;
  onStartDateChange: (value: string) => void;
  onEndDateChange: (value: string) => void;
  onApply: () => void;
  onReset?: () => void;
  title?: string;
  /** Extra fields rendered under the two date inputs. */
  children?: React.ReactNode;
}

const inputCls =
  "w-full min-h-[44px] rounded-xl border border-[rgba(26,26,24,0.09)] bg-white px-3.5 text-[13.5px] font-medium text-[#1A1A18] outline-none transition focus:border-[#1A1A18] focus:shadow-[0_0_0_4px_rgba(26,26,24,0.1)]";
const labelCls = "text-xs font-semibold text-[rgba(26,26,24,0.68)]";
const btnCls =
  "inline-flex min-h-[40px] items-center justify-center rounded-lg border px-[18px] text-[12.5px] font-semibold transition-colors";

/** The single date-range filter dialog used by every analytics page (matches the prototype's "Analytics Filter"). */
export const AnalyticsDateFilterDialog: React.FC<AnalyticsDateFilterDialogProps> = ({
  isOpen,
  onClose,
  startDate,
  endDate,
  onStartDateChange,
  onEndDateChange,
  onApply,
  onReset,
  title = "Analytics Filter",
  children,
}) => (
  <Dialog open={isOpen} onOpenChange={(open) => { if (!open) onClose(); }}>
    <DialogContent
      className="w-[580px] max-w-[92vw] gap-0 rounded-3xl border-0 bg-white p-7 shadow-[0_8px_40px_rgba(26,26,24,0.16)] [&>button]:hidden"
    >
      <div className="mb-5 flex items-center justify-between">
        <DialogTitle className="text-lg font-semibold text-[#1A1A18]">{title}</DialogTitle>
        <button
          type="button"
          aria-label="Close"
          onClick={onClose}
          className="grid h-8 w-8 place-items-center rounded-lg text-[rgba(26,26,24,0.48)] transition-colors hover:bg-[#F5F4F0] hover:text-[#1A1A18]"
        >
          <X size={16} />
        </button>
      </div>
      <DialogDescription className="sr-only">Choose a start and end date for the analytics.</DialogDescription>

      <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
        <div className="flex min-w-0 flex-col gap-1.5">
          <label htmlFor="an-start-date" className={labelCls}>Start Date</label>
          <input id="an-start-date" type="date" className={inputCls} value={startDate} onChange={(e) => onStartDateChange(e.target.value)} />
        </div>
        <div className="flex min-w-0 flex-col gap-1.5">
          <label htmlFor="an-end-date" className={labelCls}>End Date</label>
          <input id="an-end-date" type="date" className={inputCls} value={endDate} onChange={(e) => onEndDateChange(e.target.value)} />
        </div>
      </div>
      {children}

      <div className="mt-6 flex justify-end gap-2.5">
        {onReset ? (
          <button type="button" onClick={onReset} className={`${btnCls} border-[rgba(26,26,24,0.09)] bg-white text-[rgba(26,26,24,0.68)] hover:border-[rgba(26,26,24,0.28)] hover:text-[#1A1A18]`}>
            Reset
          </button>
        ) : null}
        <button type="button" onClick={onClose} className={`${btnCls} border-[rgba(26,26,24,0.09)] bg-white text-[rgba(26,26,24,0.68)] hover:border-[rgba(26,26,24,0.28)] hover:text-[#1A1A18]`}>
          Cancel
        </button>
        <button type="button" onClick={onApply} className={`${btnCls} border-[#1A1A18] bg-[#1A1A18] text-white hover:bg-[#12100E]`}>
          Apply Filters
        </button>
      </div>
    </DialogContent>
  </Dialog>
);
