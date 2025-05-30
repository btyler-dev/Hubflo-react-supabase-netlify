import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Check } from 'lucide-react';
import { ColorPicker } from '@/components/settings/ColorPicker';
import ImageUpload from '@/components/common/ImageUpload';

interface Option {
  value: string;
  label: string;
}

interface ResponseOptionsProps {
  type: 'buttons' | 'select' | 'multi-select' | 'text' | 'branding' | 'ai-pitch';
  options?: Option[];
  onSelect: (value: string | string[] | { website?: string; brand_color?: string; logo_file?: File | null; continue?: boolean; logo_preview_url?: string; textValue?: string }) => void;
  selectedValues?: string[];
  selectedValue?: string;
  placeholder?: string;
  className?: string;
  // New props for text and branding types
  textValue?: string;
  brandingData?: {
    brand_color?: string;
    logo_file?: File | null;
    logo_url?: string;
    logo_preview_url?: string;
  };
}

export function ResponseOptions({ 
  type, 
  options, 
  onSelect, 
  selectedValues = [], 
  selectedValue,
  placeholder,
  className = "",
  textValue,
  brandingData
}: ResponseOptionsProps) {
  const [localTextValue, setLocalTextValue] = useState(textValue || '');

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
          {options?.map((option) => {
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
          {options?.map((option) => {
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
          {options?.map((option) => {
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

  if (type === 'text') {
    return (
      <div className={`flex justify-end animate-in slide-in-from-bottom-4 duration-500 ${className}`}>
        <div className="space-y-3 max-w-md w-full">
          <Input
            type="text"
            value={localTextValue}
            onChange={(e) => {
              setLocalTextValue(e.target.value);
              onSelect(e.target.value);
            }}
            placeholder={placeholder}
            className="w-full p-4 rounded-lg border-2 text-left transition-all duration-200 font-normal"
          />
          <button 
            className="w-full bg-[#ecb22d] hover:bg-[#d9a429] text-white font-normal p-3 rounded-lg transition-all duration-200"
            onClick={() => onSelect({ continue: true, textValue: localTextValue })}
          >
            Continue
          </button>
        </div>
      </div>
    );
  }

  if (type === 'branding') {
    return (
      <div className={`flex justify-end animate-in slide-in-from-bottom-4 duration-500 ${className}`}>
        <div className="space-y-6 max-w-md w-full">
          <div className="space-y-2">
            <label className="text-sm font-medium text-gray-700">Brand Color</label>
            <ColorPicker
              color={brandingData?.brand_color || '#3b82f6'}
              onChange={(color) => onSelect({ brand_color: color })}
            />
          </div>
          <div className="space-y-2">
            <label className="text-sm font-medium text-gray-700">Logo</label>
            <ImageUpload
              onFileSelect={(file) => onSelect({ logo_file: file })}
              previewUrl={brandingData?.logo_preview_url || brandingData?.logo_url || null}
              maxSize={2}
              className="h-40 w-40 rounded-full overflow-hidden"
            />
          </div>
          <button 
            className="w-full bg-[#ecb22d] hover:bg-[#d9a429] text-white font-normal p-3 rounded-lg transition-all duration-200"
            onClick={() => onSelect({ continue: true })}
          >
            Continue
          </button>
        </div>
      </div>
    );
  }

  if (type === 'ai-pitch') {
    return (
      <div className={`flex justify-center animate-in slide-in-from-bottom-4 duration-500 ${className}`}>
        <button 
          className="bg-[#ecb22d] hover:bg-[#d9a429] text-white font-semibold px-8 py-4 rounded-lg transition-all duration-200 text-lg transform hover:scale-105"
          onClick={() => onSelect('continue')}
        >
          Let's go 🚀
        </button>
      </div>
    );
  }

  return null;
} 