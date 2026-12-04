import React, { useState, useEffect, useRef } from 'react';
import { ChevronDown, SlidersHorizontal } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';

const attendanceOptions = [
  { id: 'status', label: 'Attendance Status', checked: true, chartSection: 'statusChart' },
  { id: 'department', label: 'Department-wise Attendance', checked: true, chartSection: 'departmentChart' },
  { id: 'trends', label: 'Attendance Trends', checked: true, chartSection: 'trendsChart' },
  { id: 'matrix', label: 'Attendance Matrix', checked: true, chartSection: 'matrixChart' },
  // { id: 'overtime', label: 'Overtime Analysis', checked: false, chartSection: 'overtimeChart' },
  // { id: 'shifts', label: 'Shift-wise Attendance', checked: false, chartSection: 'shiftsChart' },
  // { id: 'monthly', label: 'Monthly Performance', checked: false, chartSection: 'monthlyChart' },
  // { id: 'leave', label: 'Leave Patterns', checked: false, chartSection: 'leaveChart' },
];

interface AttendanceSelectorProps {
  onSelectionChange?: (visibleSections: string[]) => void;
}

export function AttendanceSelector({ onSelectionChange }: AttendanceSelectorProps) {
  const [options, setOptions] = useState(attendanceOptions);
  const [isOpen, setIsOpen] = useState(false);
  const wrapperRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target as Node)) setIsOpen(false);
    };
    if (isOpen) document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [isOpen]);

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
  const label =
    selectedCount === 0
      ? 'Select Charts'
      : selectedCount === options.length
        ? 'All Charts Selected'
        : `${selectedCount} Charts Selected`;

  return (
    <div ref={wrapperRef} className="relative w-full sm:w-auto">
      <Button
        variant="outline"
        onClick={() => setIsOpen(prev => !prev)}
        className="flex h-10 items-center gap-2 min-w-[220px] justify-between rounded-xl border border-[rgba(26,26,24,0.09)] bg-white px-4 text-[13px] font-medium text-[#1A1A18] hover:bg-[#F7F6F2] [&_svg]:text-[rgba(26,26,24,0.68)]"
      >
        <div className="flex items-center gap-2">
          <SlidersHorizontal className="h-4 w-4" />
          <span>{label}</span>
        </div>
        <ChevronDown className={`h-4 w-4 transition-transform duration-200 ${isOpen ? 'rotate-180' : ''}`} />
      </Button>

      {isOpen && (
        <div
          className="absolute right-0 mt-1.5 w-72 rounded-xl border border-[rgba(26,26,24,0.08)] bg-white shadow-[0_8px_28px_rgba(26,26,24,0.12)]"
          style={{ zIndex: 10 }}
        >
          <div className="p-4 space-y-3">
            <h3 className="text-[10.5px] font-bold uppercase tracking-[0.09em] text-[rgba(26,26,24,0.48)]">
              Select Attendance Charts
            </h3>
            <div className="space-y-3 max-h-[300px] overflow-y-auto pr-1">
              {options.map((option) => (
                <div key={option.id} className="flex items-center space-x-2">
                  <Checkbox
                    id={`attendance-opt-${option.id}`}
                    checked={option.checked}
                    onCheckedChange={() => toggleOption(option.id)}
                    className="data-[state=checked]:bg-[#1A1A18] data-[state=checked]:border-[#1A1A18]"
                  />
                  <label
                    htmlFor={`attendance-opt-${option.id}`}
                    className="cursor-pointer text-[12.5px] font-medium text-[#1A1A18]"
                  >
                    {option.label}
                  </label>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
