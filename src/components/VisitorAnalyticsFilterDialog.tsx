import React, { useState } from 'react';
import { AnalyticsDateFilterDialog } from '@/components/analytics-ui';

interface VisitorAnalyticsFilterDialogProps {
  isOpen: boolean;
  onClose: () => void;
  onApplyFilter: (dateRange: { startDate: string; endDate: string }) => void;
}

export const VisitorAnalyticsFilterDialog: React.FC<VisitorAnalyticsFilterDialogProps> = ({
  isOpen,
  onClose,
  onApplyFilter
}) => {
  // Set default dates: one year ago to current date
  const getDefaultDates = () => {
    const today = new Date();
    const oneYearAgo = new Date();
    oneYearAgo.setFullYear(today.getFullYear() - 1);
    
    return {
      start: oneYearAgo.toISOString().split('T')[0],
      end: today.toISOString().split('T')[0]
    };
  };

  const defaultDates = getDefaultDates();
  const [startDate, setStartDate] = useState(defaultDates.start);
  const [endDate, setEndDate] = useState(defaultDates.end);
  const [quickFilter, setQuickFilter] = useState('');

  const handleQuickFilter = (value: string) => {
    setQuickFilter(value);
    const today = new Date();
    let start = new Date();
    
    switch (value) {
      case 'today':
        start = new Date();
        break;
      case 'yesterday':
        start = new Date(today);
        start.setDate(today.getDate() - 1);
        break;
      case 'last7days':
        start = new Date(today);
        start.setDate(today.getDate() - 7);
        break;
      case 'last30days':
        start = new Date(today);
        start.setDate(today.getDate() - 30);
        break;
      case 'thisMonth':
        start = new Date(today.getFullYear(), today.getMonth(), 1);
        break;
      case 'lastMonth':
        start = new Date(today.getFullYear(), today.getMonth() - 1, 1);
        const end = new Date(today.getFullYear(), today.getMonth(), 0);
        setStartDate(start.toISOString().split('T')[0]);
        setEndDate(end.toISOString().split('T')[0]);
        return;
    }
    
    setStartDate(start.toISOString().split('T')[0]);
    setEndDate(today.toISOString().split('T')[0]);
  };

  const handleApply = () => {
    if (startDate && endDate) {
      onApplyFilter({
        startDate: new Date(startDate).toLocaleDateString('en-GB'),
        endDate: new Date(endDate).toLocaleDateString('en-GB')
      });
      onClose();
    }
  };

  const handleReset = () => {
    const resetDates = getDefaultDates();
    setStartDate(resetDates.start);
    setEndDate(resetDates.end);
    setQuickFilter('');
  };

  return (
    <AnalyticsDateFilterDialog
      isOpen={isOpen}
      onClose={onClose}
      startDate={startDate}
      endDate={endDate}
      onStartDateChange={setStartDate}
      onEndDateChange={setEndDate}
      onApply={handleApply}
      onReset={handleReset}
    />
  );
};
