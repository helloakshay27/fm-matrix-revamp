import React, { useState } from 'react';
import { AnalyticsDateFilterDialog } from '@/components/analytics-ui';

interface SurveyAnalyticsFilterDialogProps {
    isOpen: boolean;
    onClose: () => void;
    onApplyFilters: (startDate: string, endDate: string) => void;
}

export const SurveyAnalyticsFilterDialog: React.FC<SurveyAnalyticsFilterDialogProps> = ({
    isOpen,
    onClose,
    onApplyFilters,
}) => {
    const [startDate, setStartDate] = useState<Date>();
    const [endDate, setEndDate] = useState<Date>();

    // The shared dialog uses YYYY-MM-DD strings; local state stays Date.
    const toInputDate = (d?: Date) =>
        d
            ? `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
            : '';
    const fromInputDate = (v: string) => {
        const [y, m, d] = v.split('-').map(Number);
        return y && m && d ? new Date(y, m - 1, d) : undefined;
    };

    const handleApply = () => {
        if (startDate && endDate) {
            onApplyFilters(
                startDate.toISOString().split('T')[0],
                endDate.toISOString().split('T')[0]
            );
            onClose();
        }
    };

    const handleReset = () => {
        setStartDate(undefined);
        setEndDate(undefined);
        // Reset to default range (last year)
        const today = new Date();
        const lastYear = new Date();
        lastYear.setFullYear(today.getFullYear() - 1);
        onApplyFilters(
            lastYear.toISOString().split('T')[0],
            today.toISOString().split('T')[0]
        );
        onClose();
    };

    return (
        <AnalyticsDateFilterDialog
            isOpen={isOpen}
            onClose={onClose}
            startDate={toInputDate(startDate)}
            endDate={toInputDate(endDate)}
            onStartDateChange={(v) => setStartDate(fromInputDate(v))}
            onEndDateChange={(v) => setEndDate(fromInputDate(v))}
            onApply={handleApply}
            onReset={handleReset}
        />
    );
};
