
import React from "react";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { FormControl, FormItem, FormLabel } from "@/components/ui/form";
import { Input } from "@/components/ui/input";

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
  const [customColor, setCustomColor] = React.useState(isCustomColor ? value : "#3B82F6");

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

  // Handle click on the custom color box
  const handleCustomColorClick = () => {
    handleColorChange("custom");
  };

  return (
    <div className="space-y-4">
      <RadioGroup
        value={isCustomColor ? "custom" : value}
        onValueChange={handleColorChange}
        className="flex flex-wrap gap-3"
        disabled={disabled}
      >
        {DEFAULT_COLORS.map((color) => (
          <FormItem key={color} className="flex items-center space-x-0 space-y-0">
            <FormControl>
              <RadioGroupItem
                value={color}
                id={color}
                className="sr-only peer"
                disabled={disabled}
              />
            </FormControl>
            <label
              htmlFor={color}
              className="h-10 w-10 rounded-md border-2 cursor-pointer peer-focus-visible:ring-2 peer-focus-visible:ring-ring peer-disabled:cursor-not-allowed peer-disabled:opacity-50"
              style={{ 
                backgroundColor: color,
                borderColor: value === color ? "hsl(var(--primary))" : "transparent"
              }}
            />
          </FormItem>
        ))}

        <FormItem className="flex items-center space-x-0 space-y-0">
          <FormControl>
            <RadioGroupItem
              value="custom"
              id="custom-color"
              className="sr-only peer"
              disabled={disabled}
            />
          </FormControl>
          <label
            htmlFor="custom-color"
            className="h-10 w-10 rounded-md border-2 relative overflow-hidden cursor-pointer peer-focus-visible:ring-2 peer-focus-visible:ring-ring peer-disabled:cursor-not-allowed peer-disabled:opacity-50"
            style={{ 
              borderColor: isCustomColor ? "hsl(var(--primary))" : "transparent",
              backgroundImage: "linear-gradient(45deg, #ccc 25%, transparent 25%), linear-gradient(-45deg, #ccc 25%, transparent 25%), linear-gradient(45deg, transparent 75%, #ccc 75%), linear-gradient(-45deg, transparent 75%, #ccc 75%)",
              backgroundSize: "10px 10px",
              backgroundPosition: "0 0, 0 5px, 5px -5px, -5px 0px"
            }}
            onClick={handleCustomColorClick}
          >
            <div className="absolute inset-1 rounded" style={{ backgroundColor: customColor }}></div>
          </label>
        </FormItem>
      </RadioGroup>

      {(isCustomColor || value === "custom") && (
        <div className="pt-2">
          <FormLabel className="text-[14px]">Custom Color</FormLabel>
          <Input 
            type="text" 
            value={customColor} 
            onChange={handleCustomColorChange}
            placeholder="#3B82F6" 
            className="w-full max-w-xs" 
            disabled={disabled}
          />
          <div className="text-xs mt-1 text-muted-foreground">
            Enter a valid hex color code (e.g., #3B82F6)
          </div>
        </div>
      )}
    </div>
  );
};

export default BrandColorSelector;
