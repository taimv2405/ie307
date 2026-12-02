import type { ReactElement } from "react";
import { View } from "react-native";
import { entries } from "remeda";

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

export type SimpleSelectOption = {
  label: string;
  icon?: ReactElement;
};

type SimpleSelectProps<T extends string> = {
  value: T;
  label: string;
  options: Readonly<Record<T, SimpleSelectOption>>;
  onValueChange: (value: T) => void;
};

export function SimpleSelect<T extends string>({
  label,
  value,
  options,
  onValueChange,
}: SimpleSelectProps<T>) {
  const selected = options[value];
  const isOptionValue = (candidate: string | undefined): candidate is T =>
    candidate !== undefined && Object.hasOwn(options, candidate);

  return (
    <Select
      value={{ value, label: selected.label }}
      onValueChange={(picked) => {
        if (isOptionValue(picked?.value)) {
          onValueChange(picked.value);
        }
      }}
    >
      <SelectTrigger aria-label={label} aria-valuetext={selected.label}>
        <View className="flex-row items-center gap-2">
          {selected.icon && <View aria-hidden>{selected.icon}</View>}
          <SelectValue placeholder={label} />
        </View>
      </SelectTrigger>
      <SelectContent>
        {entries(options).map(([optionValue, option]) => (
          <SelectItem
            key={optionValue}
            label={option.label}
            value={optionValue}
            icon={option.icon && <View aria-hidden>{option.icon}</View>}
          />
        ))}
      </SelectContent>
    </Select>
  );
}
