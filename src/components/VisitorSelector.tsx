import React, { useState, useEffect } from 'react';
import { ChevronDown, Check, SlidersHorizontal } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover';

const visitorOptions = [
  { id: 'visitor-status-overview', label: 'Visitor Status Overview', checked: true, chartSection: 'overview' },
  { id: 'host-wise', label: 'Host Wise Visitors', checked: true, chartSection: 'purposeWise' },
  { id: 'visitor-type', label: 'Visitor Type Distribution', checked: true, chartSection: 'statusWise' },
  { id: 'recent-visitors', label: 'Recent Visitors', checked: true, chartSection: 'recentVisitors' },
];

interface VisitorSelectorProps {
  onSelectionChange?: (visibleSections: string[]) => void;
}

export function VisitorSelector({ onSelectionChange }: VisitorSelectorProps) {
  const [options, setOptions] = useState(visitorOptions);
  const [isOpen, setIsOpen] = useState(false);

  // Initialize with current visible sections
  useEffect(() => {
    const visibleSections = options
      .filter(opt => opt.checked)
      .map(opt => opt.chartSection);
    onSelectionChange?.(visibleSections);
  }, []);

  const toggleOption = (id: string) => {
    setOptions(prev => {
      const newOptions = prev.map(option => 
        option.id === id ? { ...option, checked: !option.checked } : option
      );
      
      // Get visible chart sections
      const visibleSections = newOptions
        .filter(opt => opt.checked)
        .map(opt => opt.chartSection);
      
      // Notify parent component
      onSelectionChange?.(visibleSections);
      
      return newOptions;
    });
  };

  const selectedCount = options.filter(opt => opt.checked).length;

  return (
    <Popover open={isOpen} onOpenChange={setIsOpen}>
      <PopoverTrigger asChild>
        <Button 
          variant="ghost"
          className="flex h-10 min-w-[220px] items-center justify-between gap-2 rounded-xl border border-[rgba(26,26,24,0.09)] bg-white px-4 text-[13px] font-medium text-[#1A1A18] hover:bg-[#F7F6F2]"
        >
          <span className="flex items-center gap-2">
            <SlidersHorizontal className="h-4 w-4 text-[rgba(26,26,24,0.68)]" />
            {selectedCount} Analytics Selected
          </span>
          <ChevronDown className="h-4 w-4 text-[rgba(26,26,24,0.68)]" />
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-72 rounded-xl border border-[rgba(26,26,24,0.08)] bg-white p-0 shadow-[0_8px_28px_rgba(26,26,24,0.12)] z-50" align="end">
        <div className="bg-white rounded-xl">
          <div className="p-3 border-b border-gray-200">
            <h3 className="text-[10.5px] font-bold uppercase tracking-[0.09em] text-[rgba(26,26,24,0.48)]">Select Visitors</h3>
          </div>
          <div className="max-h-64 overflow-y-auto">
            {options.map((option) => (
              <div 
                key={option.id}
                className="flex items-center p-3 hover:bg-gray-50 cursor-pointer"
                onClick={() => toggleOption(option.id)}
              >
                <div className={`flex items-center justify-center w-4 h-4 mr-3 rounded-[4px] border ${option.checked ? 'border-[#1A1A18] bg-[#1A1A18]' : 'border-gray-300 bg-white'}`}>
                  {option.checked && <Check className="h-3 w-3 text-white" />}
                </div>
                <span className="text-[12.5px] font-medium text-[rgba(26,26,24,0.68)]">{option.label}</span>
              </div>
            ))}
          </div>
        </div>
      </PopoverContent>
    </Popover>
  );
}