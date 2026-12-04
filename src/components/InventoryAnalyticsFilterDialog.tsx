import React, { useState, useEffect } from 'react';
import { toast } from 'sonner';
import { AnalyticsDateFilterDialog } from '@/components/analytics-ui';

interface InventoryAnalyticsFilterDialogProps {
  isOpen: boolean;
  onClose: () => void;
  onApplyFilters: (filters: { startDate: string; endDate: string }) => void;
  currentStartDate?: Date;
  currentEndDate?: Date;
}

export const InventoryAnalyticsFilterDialog: React.FC<InventoryAnalyticsFilterDialogProps> = ({
  isOpen,
  onClose,
  onApplyFilters,
  currentStartDate,
  currentEndDate
}) => {
  // Helper to format date as YYYY-MM-DD (using local date components to avoid timezone issues)
  const formatDateForInput = (date: Date) => {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  };

  // Function to get default date range (last 7 days to today)
  const getDefaultDates = () => {
    const today = new Date();
    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(today.getDate() - 7);
    
    return {
      startDate: formatDateForInput(sevenDaysAgo),
      endDate: formatDateForInput(today)
    };
  };

  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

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

    // Convert YYYY-MM-DD to DD/MM/YYYY for the parent component
    const formatToDisplayDate = (dateStr: string) => {
      const [year, month, day] = dateStr.split('-');
      return `${day}/${month}/${year}`;
    };

    onApplyFilters({
      startDate: formatToDisplayDate(startDate),
      endDate: formatToDisplayDate(endDate)
    });
    onClose();
    toast.success('Filters applied successfully');
  };

  const handleReset = () => {
    if (currentStartDate && currentEndDate) {
      // Reset to current applied dates
      setStartDate(formatDateForInput(currentStartDate));
      setEndDate(formatDateForInput(currentEndDate));
    } else {
      // Reset to default dates (last 7 days)
      const defaults = getDefaultDates();
      setStartDate(defaults.startDate);
      setEndDate(defaults.endDate);
    }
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
