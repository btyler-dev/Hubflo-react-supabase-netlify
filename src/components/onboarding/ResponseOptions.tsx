import React from 'react';
import { Button } from '@/components/ui/button';
import { Check } from 'lucide-react';

interface Option {
  value: string;
  label: string;
}

interface ResponseOptionsProps {
  type: 'buttons' | 'select' | 'multi-select';
  options: Option[];
  onSelect: (value: string | string[]) => void;
  selectedValues?: string[];
  selectedValue?: string;
  placeholder?: string;
  className?: string;
}

export function ResponseOptions({ 
  type, 
  options, 
  onSelect, 
  selectedValues = [], 
  selectedValue,
  placeholder,
  className = ""
}: ResponseOptionsProps) {
  const handleButtonSelect = (value: string) => {
    onSelect(value);
  };

  const handleMultiSelect = (value: string) => {
    const newSelection = selectedValues.includes(value)
      ? selectedValues.filter(v => v !== value)
      : [...selectedValues, value];
    onSelect(newSelection);
  };

  const handleSingleSelect = (value: string) => {
    onSelect(value);
  };

  if (type === 'buttons') {
    return (
      <div className={`flex justify-end animate-in slide-in-from-bottom-4 duration-500 ${className}`}>
        <div className="grid grid-cols-2 gap-3 max-w-md">
          {options.map((option) => {
            const isSelected = selectedValue === option.value;
            return (
              <button
                key={option.value}
                onClick={() => handleButtonSelect(option.value)}
                className={`h-12 p-4 rounded-lg border-2 text-left transition-all duration-200 font-normal text-sm
                  ${isSelected 
                    ? 'border-[#ecb22d] bg-[#ecb22d]/10 text-gray-900' 
                    : 'border-gray-200 bg-white hover:border-[#ecb22d] hover:bg-[#ecb22d]/10 text-gray-700'
                  }`}
              >
                {option.label}
              </button>
            );
          })}
        </div>
      </div>
    );
  }

  if (type === 'select') {
    return (
      <div className={`flex justify-end animate-in slide-in-from-bottom-4 duration-500 ${className}`}>
        <div className="space-y-3 max-w-md w-full">
          {options.map((option) => {
            const isSelected = selectedValue === option.value;
            return (
              <button
                key={option.value}
                onClick={() => handleSingleSelect(option.value)}
                className={`w-full p-4 rounded-lg border-2 text-left transition-all duration-200 font-normal
                  ${isSelected 
                    ? 'border-[#ecb22d] bg-[#ecb22d]/10 text-gray-900' 
                    : 'border-gray-200 bg-white hover:border-[#ecb22d] hover:bg-[#ecb22d]/10 text-gray-700'
                  }`}
              >
                {option.label}
              </button>
            );
          })}
        </div>
      </div>
    );
  }

  if (type === 'multi-select') {
    return (
      <div className={`flex justify-end animate-in slide-in-from-bottom-4 duration-500 ${className}`}>
        <div className="space-y-3 max-w-md w-full">
          {options.map((option) => {
            const isSelected = selectedValues.includes(option.value);
            return (
              <button
                key={option.value}
                onClick={() => handleMultiSelect(option.value)}
                className={`
                  w-full p-4 rounded-lg border-2 text-left transition-all duration-200 
                  flex items-center justify-between font-normal
                  ${isSelected 
                    ? 'border-[#ecb22d] bg-[#ecb22d]/10 text-gray-900' 
                    : 'border-gray-200 bg-white hover:border-[#ecb22d] hover:bg-[#ecb22d]/10 text-gray-700'
                  }
                `}
              >
                <span>{option.label}</span>
                {isSelected && (
                  <div className="w-5 h-5 bg-[#ecb22d] rounded-full flex items-center justify-center">
                    <Check className="w-3 h-3 text-white" />
                  </div>
                )}
              </button>
            );
          })}
          {selectedValues.length > 0 && (
            <button 
              className="mt-4 w-full bg-[#ecb22d] hover:bg-[#d9a429] text-white font-normal p-3 rounded-lg transition-all duration-200"
              onClick={() => onSelect(selectedValues)}
            >
              Continue
            </button>
          )}
        </div>
      </div>
    );
  }

  return null;
} 