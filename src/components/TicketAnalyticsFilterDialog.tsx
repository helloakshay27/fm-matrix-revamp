import React, { useState, useEffect } from 'react';
import { AnalyticsDateFilterDialog } from '@/components/analytics-ui';

interface TicketAnalyticsFilterDialogProps {
  isOpen: boolean;
  onClose: () => void;
  onApplyFilters: (filters: { startDate: string; endDate: string }) => void;
  currentStartDate?: string; // Current applied start date in DD/MM/YYYY format
  currentEndDate?: string; 
  title?: string;  // Current applied end date in DD/MM/YYYY format
}

export const TicketAnalyticsFilterDialog: React.FC<TicketAnalyticsFilterDialogProps> = ({
  isOpen,
  onClose,
  onApplyFilters,
  currentStartDate,
  currentEndDate,
  title,
}) => {
  const [startDate, setStartDate] = useState<string>('');
  const [endDate, setEndDate] = useState<string>('');

  useEffect(() => {
    if (isOpen) {
      if (currentStartDate && currentEndDate) {
        // Use current applied filter dates
        setStartDate(currentStartDate);
        setEndDate(currentEndDate);
      } else {
        // Set default dates (last year to today) only if no current dates
        const today = new Date();
        const lastYear = new Date(today);
        lastYear.setFullYear(today.getFullYear() - 1);
        
        const formatDate = (date: Date) => {
          const day = date.getDate().toString().padStart(2, '0');
          const month = (date.getMonth() + 1).toString().padStart(2, '0');
          const year = date.getFullYear();
          return `${day}/${month}/${year}`;
        };
        
        setStartDate(formatDate(lastYear));
        setEndDate(formatDate(today));
      }
    }
  }, [isOpen, currentStartDate, currentEndDate]);

  const handleSubmit = () => {
    if (startDate && endDate) {
      onApplyFilters({ 
        startDate: startDate, 
        endDate: endDate 
      });
      onClose();
    } else {
      // If dates are empty, close without applying (effectively clearing the filter)
      onClose();
    }
  };

  const handleReset = () => {
    // Reset to empty/null values to clear the data
    setStartDate('');
    setEndDate('');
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
      title={title ? `Analytics Filter ${title}` : undefined}
    />
  );
};
