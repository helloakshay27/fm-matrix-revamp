import React, { useState, useEffect } from 'react';
import { toast } from 'sonner';
import { AnalyticsDateFilterDialog } from '@/components/analytics-ui';

interface FBAnalyticsFilterDialogProps {
  isOpen: boolean;
  onClose: () => void;
  onApplyFilters: (startDate: string, endDate: string) => void;
  currentStartDate?: Date;
  currentEndDate?: Date;
}

export const FBAnalyticsFilterDialog: React.FC<FBAnalyticsFilterDialogProps> = ({
  isOpen,
  onClose,
  onApplyFilters,
  currentStartDate,
  currentEndDate
}) => {
  // Helper function to format date as YYYY-MM-DD (using local date components to avoid timezone issues)
  const formatDateForInput = (date: Date) => {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  };

  // Function to get default date range (last 7 days to today)
  const getDefaultDates = () => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const sevenDaysAgo = new Date(today);
    // Include today + previous 6 days = past 7 days
    sevenDaysAgo.setDate(today.getDate() - 6);

    return {
      startDate: formatDateForInput(sevenDaysAgo),
      endDate: formatDateForInput(today),
    };
  };

  const defaultsOnMount = getDefaultDates();
  const [startDate, setStartDate] = useState(defaultsOnMount.startDate);
  const [endDate, setEndDate] = useState(defaultsOnMount.endDate);

  // Set default dates when dialog opens - use current dates if provided, otherwise use defaults
  useEffect(() => {
    if (isOpen) {
      if (currentStartDate && currentEndDate) {
        // Use current applied dates
        setStartDate(formatDateForInput(currentStartDate));
        setEndDate(formatDateForInput(currentEndDate));
      } else {
        // Use default dates (last 7 days)
        const defaults = getDefaultDates();
        setStartDate(defaults.startDate);
        setEndDate(defaults.endDate);
      }
    }
  }, [isOpen, currentStartDate, currentEndDate]);

  const handleSubmit = () => {
    if (!startDate || !endDate) {
      toast.error('Please select both start and end dates');
      return;
    }

    if (new Date(startDate) > new Date(endDate)) {
      toast.error('Start date cannot be after end date');
      return;
    }

    onApplyFilters(startDate, endDate);
    onClose();
    toast.success('Filters applied successfully');
  };

  const handleReset = () => {
    // Always reset to default dates (last 7 days)
    const defaults = getDefaultDates();
    setStartDate(defaults.startDate);
    setEndDate(defaults.endDate);
  };

  return (
    <AnalyticsDateFilterDialog
      isOpen={isOpen}
      onClose={onClose}
      startDate={startDate}
      endDate={endDate}
      onStartDateChange={setStartDate}
      onEndDateChange={setEndDate}
      onApply={handleSubmit}
      onReset={handleReset}
    />
  );
};
