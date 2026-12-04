
import React, { useState, useEffect } from 'react';
import { ChevronDown, Check, SlidersHorizontal } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover';

const ticketOptions = [
  { id: 'tickets', label: 'Overall Tickets First 2 chart', checked: true, chartSection: 'statusChart' },
  { id: 'reactive-proactive', label: 'Tickets Categorywise Proactive', checked: true, chartSection: 'reactiveChart' },
  { id: 'unitCategoryWise', label: 'Unit Category Wise', checked: true, chartSection: 'unitCategoryWise' },
  { id: 'statusChart', label: 'Status Chart', checked: true, chartSection: 'statusChart' },
  { id: 'response-tat', label: 'Response TAT', checked: true, chartSection: 'responseTat' },
  { id: 'category-wise-proactive-reactive', label: 'Category-wise Proactive/Reactive', checked: true, chartSection: 'categoryWiseProactiveReactive' },
  { id: 'category-wise', label: 'Unit Category-wise Tickets', checked: true, chartSection: 'categoryChart' },
  { id: 'aging-matrix', label: 'Ticket ageing matrix', checked: true, chartSection: 'agingMatrix' },
  { id: 'resolutionTat', label: 'Resolution TAT', checked: true, chartSection: 'resolutionTat' },
  { id: 'issueBreakdown', label: 'Issue Breakdown Category Wise', checked: true, chartSection: 'issueBreakdown' },
  { id: 'siteWiseSummary', label: 'Site / Project-wise Issue Summary', checked: true, chartSection: 'siteWiseSummary' },
];

interface SelectorOption {
  id: string;
  label: string;
  checked: boolean;
  chartSection: string;
}

interface TicketSelectorProps {
  onSelectionChange?: (visibleSections: string[]) => void;
  customOptions?: SelectorOption[];
  title?: string;
}

export function TicketSelector({ onSelectionChange, customOptions, title }: TicketSelectorProps) {
  const defaultOptions = customOptions ?? ticketOptions;
  const [options, setOptions] = useState(defaultOptions);
  const [isOpen, setIsOpen] = useState(false);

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
      const visibleSections = newOptions
        .filter(opt => opt.checked)
        .map(opt => opt.chartSection);
      onSelectionChange?.(visibleSections);
      return newOptions;
    });
  };

  const selectedCount = options.filter(opt => opt.checked).length;
  const displayTitle = title ?? 'Ticket Selector';

  return (
    <Popover open={isOpen} onOpenChange={setIsOpen}>
      <PopoverTrigger asChild>
        <Button
          variant="ghost"
          className="flex h-10 min-w-[220px] items-center justify-between gap-2 rounded-xl border border-[rgba(26,26,24,0.09)] bg-white px-4 text-[13px] font-medium text-[#1A1A18] hover:bg-[#F7F6F2]"
        >
          <span className="flex items-center gap-2">
            <SlidersHorizontal className="h-4 w-4 text-[rgba(26,26,24,0.68)]" />
            {title ? `${displayTitle} (${selectedCount})` : `${selectedCount} Analytics Selected`}
          </span>
          <ChevronDown className="h-4 w-4 text-[rgba(26,26,24,0.68)]" />
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-72 rounded-xl border border-[rgba(26,26,24,0.08)] p-1.5 shadow-[0_8px_28px_rgba(26,26,24,0.12)]" align="end" sideOffset={6}>
        <div className="bg-white">
          <div className="px-2.5 pb-1 pt-1.5">
            <h3 className="text-[10.5px] font-bold uppercase tracking-[0.09em] text-[rgba(26,26,24,0.48)]">{displayTitle}</h3>
          </div>
          <div className="max-h-64 overflow-y-auto">
            {options.map((option) => (
              <div
                key={option.id}
                className="flex cursor-pointer items-center rounded-lg px-2.5 py-2 hover:bg-[#F7F6F2]"
                onClick={() => toggleOption(option.id)}
              >
                <div className={`mr-2.5 flex h-4 w-4 items-center justify-center rounded border ${option.checked ? "border-[#1A1A18] bg-[#1A1A18]" : "border-[rgba(26,26,24,0.28)] bg-white"}`}>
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
