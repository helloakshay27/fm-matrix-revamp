import React, { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover';
import { ChevronDown, SlidersHorizontal } from 'lucide-react';

interface FBAnalyticsSelectorProps {
  onSelectionChange: (selectedOptions: string[]) => void;
  dateRange: { startDate: Date; endDate: Date };
  selectedOptions?: string[];
}

const analyticsOptions = [
  { id: 'totalOrders', label: 'Total Orders', description: 'Total number of orders across all restaurants and cafes' },
  { id: 'popularRestaurants', label: 'Popular Restaurants', description: 'Restaurants with the most orders' },
  { id: 'ordersOverTime', label: 'Orders Over Time', description: 'Order trends over daily, weekly, and monthly periods' },
  { id: 'peakOrdering', label: 'Peak Ordering', description: 'Heat map showing peak ordering hours across days' },
];

export const FBAnalyticsSelector: React.FC<FBAnalyticsSelectorProps> = ({
  onSelectionChange,
  dateRange,
  selectedOptions: propSelectedOptions = ['totalOrders', 'popularRestaurants', 'ordersOverTime', 'peakOrdering'],
}) => {
  const [selectedOptions, setSelectedOptions] = useState<string[]>(propSelectedOptions);
  const [isOpen, setIsOpen] = useState(false);

  // Sync with prop changes
  useEffect(() => {
    setSelectedOptions(propSelectedOptions);
  }, [propSelectedOptions]);

  const handleSelectionChange = (optionId: string, checked: boolean) => {
    const newSelection = checked
      ? [...selectedOptions, optionId]
      : selectedOptions.filter(id => id !== optionId);
    
    setSelectedOptions(newSelection);
    onSelectionChange(newSelection);
  };

  const handleSelectAll = () => {
    const allIds = analyticsOptions.map(option => option.id);
    setSelectedOptions(allIds);
    onSelectionChange(allIds);
  };

  const handleSelectNone = () => {
    setSelectedOptions([]);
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
            {selectedOptions.length === 0
              ? 'Select Analytics'
              : selectedOptions.length === analyticsOptions.length
              ? 'All Analytics Selected'
              : `${selectedOptions.length} Analytics Selected`}
          </span>
          <ChevronDown className="h-4 w-4 text-[rgba(26,26,24,0.68)]" />
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-72 rounded-xl border border-[rgba(26,26,24,0.08)] bg-white p-0 shadow-[0_8px_28px_rgba(26,26,24,0.12)] z-50" align="start">
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h4 className="text-[10.5px] font-bold uppercase tracking-[0.09em] text-[rgba(26,26,24,0.48)]">Select Analytics Reports</h4>
            <div className="flex gap-2">
              <Button
                variant="ghost"
                size="sm"
                onClick={handleSelectAll}
                className="text-xs"
              >
                All
              </Button>
              <Button
                variant="ghost"
                size="sm"
                onClick={handleSelectNone}
                className="text-xs"
              >
                None
              </Button>
            </div>
          </div>
          
          <div className="space-y-3">
            {analyticsOptions.map((option) => (
              <div key={option.id} className="flex items-start space-x-2">
                <Checkbox
                  id={option.id}
                  checked={selectedOptions.includes(option.id)}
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

          <div className="pt-2 border-t">
            <p className="text-xs text-muted-foreground">
              Date Range: {dateRange.startDate.toLocaleDateString()} - {dateRange.endDate.toLocaleDateString()}
            </p>
          </div>
        </div>
      </PopoverContent>
    </Popover>
  );
};

