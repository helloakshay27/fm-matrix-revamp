import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Checkbox } from '@/components/ui/checkbox';
import { Settings, SlidersHorizontal, ChevronDown } from 'lucide-react';

interface SurveyAnalyticsSelectorProps {
    onSelectionChange: (selectedTypes: string[]) => void;
    dateRange: {
        startDate: Date;
        endDate: Date;
    };
    selectedOptions?: string[];
}

const analyticsOptions = [
    { id: 'surveyStatistics', label: 'Survey Statistics', description: 'Overview of survey metrics' },
    { id: 'statusDistribution', label: 'Status Distribution', description: 'Active, expired, and pending surveys' },
    { id: 'surveyDistributions', label: 'Type Distribution', description: 'Survey type breakdown' },
    { id: 'categoryWise', label: 'Category Analysis', description: 'Category-wise survey distribution' },
    { id: 'typeWise', label: 'Type Analysis', description: 'Type-wise survey distribution' },
];

export const SurveyAnalyticsSelector: React.FC<SurveyAnalyticsSelectorProps> = ({
    onSelectionChange,
    dateRange,
    selectedOptions = ['statusDistribution', 'surveyDistributions', 'categoryWise', 'typeWise'],
}) => {
    const [selectedTypes, setSelectedTypes] = useState<string[]>(selectedOptions);
    const [isOpen, setIsOpen] = useState(false);

    const handleSelectionChange = (optionId: string, checked: boolean) => {
        let newSelection: string[];
        if (checked) {
            newSelection = [...selectedTypes, optionId];
        } else {
            newSelection = selectedTypes.filter(id => id !== optionId);
        }
        setSelectedTypes(newSelection);
        onSelectionChange(newSelection);
    };

    const handleSelectAll = () => {
        const allOptions = analyticsOptions.map(option => option.id);
        setSelectedTypes(allOptions);
        onSelectionChange(allOptions);
    };

    const handleDeselectAll = () => {
        setSelectedTypes([]);
        onSelectionChange([]);
    };

    return (
        <Popover open={isOpen} onOpenChange={setIsOpen}>
            <PopoverTrigger asChild>
                <Button
                    variant="ghost"
                    className="flex h-10 min-w-[220px] items-center justify-between gap-2 rounded-xl border border-[rgba(26,26,24,0.09)] bg-white px-4 text-[13px] font-medium text-[#1A1A18] hover:bg-[#F7F6F2]"
                >
                    <span className="flex items-center gap-2">
                        <SlidersHorizontal className="h-4 w-4 text-[rgba(26,26,24,0.68)]" />
                        Analytics ({selectedTypes.length})
                    </span>
                    <ChevronDown className="h-4 w-4 text-[rgba(26,26,24,0.68)]" />
                </Button>
            </PopoverTrigger>
            <PopoverContent className="w-72 rounded-xl border border-[rgba(26,26,24,0.08)] bg-white p-0 shadow-[0_8px_28px_rgba(26,26,24,0.12)] z-50" align="end">
                <div className="space-y-4">
                    <div className="flex items-center justify-between">
                        <h4 className="text-[10.5px] font-bold uppercase tracking-[0.09em] text-[rgba(26,26,24,0.48)]">Select Analytics</h4>
                        <div className="flex gap-2">
                            <Button
                                variant="ghost"
                                size="sm"
                                onClick={handleSelectAll}
                                className="text-xs"
                            >
                                Select All
                            </Button>
                            <Button
                                variant="ghost"
                                size="sm"
                                onClick={handleDeselectAll}
                                className="text-xs"
                            >
                                Clear All
                            </Button>
                        </div>
                    </div>
                    
                    <div className="space-y-3">
                        {analyticsOptions.map((option) => (
                            <div key={option.id} className="flex items-start space-x-3">
                                <Checkbox
                                    id={option.id}
                                    checked={selectedTypes.includes(option.id)}
                                    onCheckedChange={(checked) => 
                                        handleSelectionChange(option.id, checked as boolean)
                                    }
                                    className="data-[state=checked]:border-[#1A1A18] data-[state=checked]:bg-[#1A1A18]"
                                />
                                <div className="grid gap-1.5 leading-none">
                                    <label
                                        htmlFor={option.id}
                                        className="text-[12.5px] font-medium leading-none text-[rgba(26,26,24,0.68)] peer-disabled:cursor-not-allowed peer-disabled:opacity-70 cursor-pointer"
                                    >
                                        {option.label}
                                    </label>
                                    <p className="text-xs text-muted-foreground">
                                        {option.description}
                                    </p>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            </PopoverContent>
        </Popover>
    );
};
