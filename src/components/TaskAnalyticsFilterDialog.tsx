import React, { useState, useEffect } from 'react';
import { AnalyticsDateFilterDialog } from '@/components/analytics-ui';
import { format, parse } from 'date-fns';

interface TaskAnalyticsFilterDialogProps {
  isOpen: boolean;
  onClose: () => void;
  onApplyFilters: (startDate: string, endDate: string) => void;
  currentStartDate?: string; // Current applied start date in YYYY-MM-DD format
  currentEndDate?: string;   // Current applied end date in YYYY-MM-DD format
}

export const TaskAnalyticsFilterDialog: React.FC<TaskAnalyticsFilterDialogProps> = ({
  isOpen,
  onClose,
  onApplyFilters,
  currentStartDate,
  currentEndDate,
}) => {
  const [startDate, setStartDate] = useState<string>('');
  const [endDate, setEndDate] = useState<string>('');

  const convertFromApiFormat = (dateString: string): string => {
    // Convert from YYYY-MM-DD to DD/MM/YYYY
    const date = parse(dateString, 'yyyy-MM-dd', new Date());
    return format(date, 'dd/MM/yyyy');
  };

  const convertToApiFormat = (dateString: string): string => {
    // Convert from DD/MM/YYYY to YYYY-MM-DD
    const date = parse(dateString, 'dd/MM/yyyy', new Date());
    return format(date, 'yyyy-MM-dd');
  };

  useEffect(() => {
    if (isOpen) {
      if (currentStartDate && currentEndDate) {
        // Use current applied filter dates
        setStartDate(convertFromApiFormat(currentStartDate));
        setEndDate(convertFromApiFormat(currentEndDate));
      } else {
        // Set default dates (last year to today) only if no current dates
        const today = new Date();
        const lastYear = new Date(today);
        lastYear.setFullYear(today.getFullYear() - 1);
        
        setStartDate(format(lastYear, 'dd/MM/yyyy'));
        setEndDate(format(today, 'dd/MM/yyyy'));
      }
    }
  }, [isOpen, currentStartDate, currentEndDate]);

  const handleSubmit = () => {
    if (startDate && endDate) {
      onApplyFilters(convertToApiFormat(startDate), convertToApiFormat(endDate));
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
    />
  );
};
