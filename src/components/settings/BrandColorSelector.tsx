
import React, { useState } from "react";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { FormControl, FormItem, FormLabel } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { cn } from "@/lib/utils";

interface BrandColorSelectorProps {
  value: string;
  onChange: (value: string) => void;
  disabled?: boolean;
}

const DEFAULT_COLORS = [
  "#3B82F6", // Blue
  "#10B981", // Green
  "#F59E0B", // Amber
  "#EF4444", // Red
  "#8B5CF6", // Purple
  "#EC4899", // Pink
  "#000000", // Black
];

const BrandColorSelector = ({ value, onChange, disabled = false }: BrandColorSelectorProps) => {
  const isCustomColor = !DEFAULT_COLORS.includes(value);
  const [customColor, setCustomColor] = useState(isCustomColor ? value : "#3B82F6");

  // Handle color change from presets or custom input
  const handleColorChange = (selectedValue: string) => {
    if (selectedValue === "custom") {
      onChange(customColor);
    } else {
      onChange(selectedValue);
    }
  };

  // Handle custom color input change
  const handleCustomColorChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const newColor = e.target.value;
    setCustomColor(newColor);
    if (isCustomColor || value === "custom") {
      onChange(newColor);
    }
  };

  // Handle direct click on color box
  const handleColorBoxClick = (color: string) => {
    onChange(color);
  };

  // Handle click on the custom color box
  const handleCustomColorClick = () => {
    handleColorChange("custom");
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-3">
        {DEFAULT_COLORS.map((color) => (
          <div key={color} className="flex items-center space-x-0 space-y-0">
            <button
              type="button"
              onClick={() => handleColorBoxClick(color)}
              className="h-10 w-10 rounded-md border-2 cursor-pointer focus:ring-2 focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
              style={{ 
                backgroundColor: color,
                borderColor: value === color ? "hsl(var(--primary))" : "transparent"
              }}
              disabled={disabled}
              aria-label={`Select color ${color}`}
            />
          </div>
        ))}

        <div className="flex items-center space-x-0 space-y-0">
          <Popover>
            <PopoverTrigger asChild>
              <button
                type="button"
                onClick={handleCustomColorClick}
                className="h-10 w-10 rounded-md border-2 relative overflow-hidden cursor-pointer focus:ring-2 focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                style={{ 
                  borderColor: isCustomColor ? "hsl(var(--primary))" : "transparent",
                  backgroundImage: "linear-gradient(45deg, #ccc 25%, transparent 25%), linear-gradient(-45deg, #ccc 25%, transparent 25%), linear-gradient(45deg, transparent 75%, #ccc 75%), linear-gradient(-45deg, transparent 75%, #ccc 75%)",
                  backgroundSize: "10px 10px",
                  backgroundPosition: "0 0, 0 5px, 5px -5px, -5px 0px"
                }}
                disabled={disabled}
                aria-label="Select custom color"
              >
                <div className="absolute inset-1 rounded" style={{ backgroundColor: customColor }}></div>
              </button>
            </PopoverTrigger>
            <PopoverContent className="w-auto p-3">
              <div className="space-y-2">
                <div className="flex gap-2">
                  <input 
                    type="color" 
                    value={customColor}
                    onChange={(e) => {
                      setCustomColor(e.target.value);
                      onChange(e.target.value);
                    }}
                    className="h-8 w-8 cursor-pointer"
                    id="color-picker"
                  />
                  <Input 
                    type="text" 
                    value={customColor} 
                    onChange={handleCustomColorChange}
                    placeholder="#3B82F6" 
                    className="w-24" 
                  />
                </div>
                <div className="text-xs text-muted-foreground">
                  Choose a custom color
                </div>
              </div>
            </PopoverContent>
          </Popover>
        </div>
      </div>

      {/* Hidden RadioGroup to maintain form control behavior */}
      <RadioGroup
        value={isCustomColor ? "custom" : value}
        onValueChange={handleColorChange}
        className="hidden"
        disabled={disabled}
      >
        {DEFAULT_COLORS.map((color) => (
          <FormItem key={color} className="hidden">
            <FormControl>
              <RadioGroupItem value={color} id={color} />
            </FormControl>
          </FormItem>
        ))}
        <FormItem className="hidden">
          <FormControl>
            <RadioGroupItem value="custom" id="custom-color" />
          </FormControl>
        </FormItem>
      </RadioGroup>

      {/* We don't need to show the custom color input here anymore since it's in the popover */}
    </div>
  );
};

export default BrandColorSelector;
