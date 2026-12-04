import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { CheckSquare, Square, ChevronDown, SlidersHorizontal, Car, TrendingUp, BarChart3, Clock, Building2, Layers } from 'lucide-react';

const parkingAnalyticsOptions = [
  { 
    id: 'parking_statistics', 
    label: 'Parking Statistics Overview', 
    checked: true, 
    endpoint: 'parking_statistics.json',
    icon: BarChart3 
  },
  { 
    id: 'peak_hour_trends', 
    label: 'Peak Hour Trends', 
    checked: true, 
    endpoint: 'peak_hour_trends.json',
    icon: TrendingUp 
  },
  { 
    id: 'booking_patterns', 
    label: '2-Year Parking Comparison', 
    checked: true, 
    endpoint: 'booking_patterns.json',
    icon: BarChart3 
  },
  { 
    id: 'occupancy_rate', 
    label: 'Cancelled (Daily)', 
    checked: true, 
    endpoint: 'occupancy_rate.json',
    icon: Clock 
  },
  { 
    id: 'two_four_occupancy', 
    label: '2W / 4W Occupancy (Stacked)', 
    checked: true, 
    endpoint: 'two_four_occupancy.json',
    icon: Car 
  },
  { 
    id: 'floor_wise_occupancy', 
    label: 'Floor-wise Occupancy (2W vs 4W)', 
    checked: true, 
    endpoint: 'floor_wise_occupancy.json',
    icon: Building2 
  },
];

interface ParkingAnalyticsSelectorProps {
  onSelectionChange?: (selectedOptions: string[]) => void;
  dateRange?: { startDate: Date | undefined; endDate: Date | undefined };
}

export function ParkingAnalyticsSelector({ onSelectionChange, dateRange }: ParkingAnalyticsSelectorProps) {
  const [options, setOptions] = useState(parkingAnalyticsOptions);
  const [isOpen, setIsOpen] = useState(false);

  const toggleOption = (id: string) => {
    setOptions(prev => {
      const newOptions = prev.map(option => 
        option.id === id ? { ...option, checked: !option.checked } : option
      );
      
      // Get selected IDs
      const selectedIds = newOptions
        .filter(option => option.checked)
        .map(option => option.id);
      
      // Notify parent component
      onSelectionChange?.(selectedIds);
      
      return newOptions;
    });
  };

  const selectedCount = options.filter(option => option.checked).length;

  return (
    <Popover open={isOpen} onOpenChange={setIsOpen}>
      <PopoverTrigger asChild>
        <Button 
          variant="ghost"
          className="flex h-10 min-w-[220px] items-center justify-between gap-2 rounded-xl border border-[rgba(26,26,24,0.09)] bg-white px-4 text-[13px] font-medium text-[#1A1A18] hover:bg-[#F7F6F2]"
        >
          <span className="flex items-center gap-2">
            <SlidersHorizontal className="h-4 w-4 text-[rgba(26,26,24,0.68)]" />
            Select Reports ({selectedCount})
          </span>
          <ChevronDown className="h-4 w-4 text-[rgba(26,26,24,0.68)]" />
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-72 rounded-xl border border-[rgba(26,26,24,0.08)] bg-white p-0 shadow-[0_8px_28px_rgba(26,26,24,0.12)] z-50" align="end">
        <div className="p-4 border-b border-[#E8E5DD]">
          <h4 className="text-[10.5px] font-bold uppercase tracking-[0.09em] text-[rgba(26,26,24,0.48)]">Parking Analytics Reports</h4>
          <p className="text-sm text-[#6B7280] mt-1">Choose reports to display</p>
        </div>
        <div className="max-h-72 overflow-y-auto">
          {options.map((option) => {
            const IconComponent = option.icon;
            return (
              <div
                key={option.id}
                className="flex items-center justify-between px-4 py-3 hover:bg-[#F6F4EE] cursor-pointer transition-colors"
                onClick={() => toggleOption(option.id)}
              >
                <div className="flex items-center gap-3">
                  <IconComponent className="w-4 h-4 text-[#C4B99D]" />
                  <span className="text-[12.5px] font-medium text-[rgba(26,26,24,0.68)]">{option.label}</span>
                </div>
                {option.checked ? (
                  <CheckSquare className="w-4 h-4 text-[#1A1A18]" />
                ) : (
                  <Square className="w-4 h-4 text-[#C4B99D]" />
                )}
              </div>
            );
          })}
        </div>
        <div className="p-4 border-t border-[#E8E5DD] bg-[#F6F4EE]">
          <div className="text-xs text-[#6B7280]">
            {selectedCount} of {options.length} reports selected
          </div>
        </div>
      </PopoverContent>
    </Popover>
  );
}
