import React, { useState, useEffect } from 'react';
import { AnalyticsDateFilterDialog } from '@/components/analytics-ui';

interface AMCAnalyticsFilterDialogProps {
  isOpen: boolean;
  onClose: () => void;
  onApplyFilters: (filters: { startDate: string; endDate: string }) => void;
  /** Currently applied range (DD/MM/YYYY); when given, the dialog opens on it. */
  currentStartDate?: string;
  currentEndDate?: string;
}

export const AMCAnalyticsFilterDialog: React.FC<AMCAnalyticsFilterDialogProps> = ({
  isOpen,
  onClose,
  onApplyFilters,
  currentStartDate,
  currentEndDate,
}) => {
  // Set default dates: last year to today
  const getDefaultDates = () => {
    const today = new Date();
    const lastYear = new Date();
    lastYear.setFullYear(today.getFullYear() - 1);
    
    const formatDate = (date: Date) => {
      const day = date.getDate().toString().padStart(2, '0');
      const month = (date.getMonth() + 1).toString().padStart(2, '0');
      const year = date.getFullYear();
      return `${day}/${month}/${year}`;
    };
    
    return {
      startDate: formatDate(lastYear),
      endDate: formatDate(today)
    };
  };

  const defaultDates = getDefaultDates();
  const [startDate, setStartDate] = useState<string>(defaultDates.startDate);
  const [endDate, setEndDate] = useState<string>(defaultDates.endDate);

  useEffect(() => {
    if (isOpen && currentStartDate && currentEndDate) {
      setStartDate(currentStartDate);
      setEndDate(currentEndDate);
    }
  }, [isOpen, currentStartDate, currentEndDate]);

  const handleSubmit = () => {
    if (startDate && endDate) {
      onApplyFilters({ startDate, endDate });
      onClose();
    }
  };

  const handleReset = () => {
    const defaults = getDefaultDates();
    setStartDate(defaults.startDate);
    setEndDate(defaults.endDate);
  };

  // State stays DD/MM/YYYY; the shared dialog works in YYYY-MM-DD.
  const toInputDate = (d: string) => {
    const [day, month, year] = d.split('/');
    return day && month && year ? `${year}-${month}-${day}` : '';
  };
  const fromInputDate = (d: string) => {
    const [year, month, day] = d.split('-');
    return day && month && year ? `${day}/${month}/${year}` : '';
  };

  return (
    <AnalyticsDateFilterDialog
      isOpen={isOpen}
      onClose={onClose}
      startDate={toInputDate(startDate)}
      endDate={toInputDate(endDate)}
      onStartDateChange={(v) => setStartDate(fromInputDate(v))}
      onEndDateChange={(v) => setEndDate(fromInputDate(v))}
      onApply={handleSubmit}
      onReset={handleReset}
    />
  );
};
