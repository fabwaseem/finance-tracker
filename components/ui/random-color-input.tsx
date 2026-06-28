"use client";

import { ActionIcon, ColorInput, type ColorInputProps } from "@mantine/core";
import { IconDice } from "@tabler/icons-react";
import { randomHexColor } from "@/lib/utils/color";

type RandomColorInputProps = Omit<ColorInputProps, "value" | "onChange"> & {
  value?: string;
  onChange: (value: string) => void;
};

export function RandomColorInput({
  value = "#868e96",
  onChange,
  rightSectionWidth = 36,
  ...props
}: RandomColorInputProps) {
  return (
    <ColorInput
      {...props}
      value={value}
      onChange={onChange}
      rightSectionWidth={rightSectionWidth}
      rightSectionPointerEvents="auto"
      rightSection={
        <ActionIcon
          variant="subtle"
          color="gray"
          size="sm"
          aria-label="Random color"
          onClick={(event) => {
            event.preventDefault();
            event.stopPropagation();
            onChange(randomHexColor());
          }}
        >
          <IconDice size={16} stroke={1.5} />
        </ActionIcon>
      }
    />
  );
}
