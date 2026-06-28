"use client";

import { SimpleGrid, UnstyledButton, Text, Paper } from "@mantine/core";
import {
  IconTag,
  IconShoppingCart,
  IconHome,
  IconCar,
  IconBriefcase,
  IconGift,
  IconHeart,
  IconPlane,
  IconSchool,
  IconToolsKitchen2,
  IconDeviceGamepad2,
  IconCash,
  IconReceipt,
} from "@tabler/icons-react";

const ICONS = [
  { value: "tag", label: "Tag", Icon: IconTag },
  { value: "cart", label: "Shopping", Icon: IconShoppingCart },
  { value: "home", label: "Home", Icon: IconHome },
  { value: "car", label: "Transport", Icon: IconCar },
  { value: "briefcase", label: "Work", Icon: IconBriefcase },
  { value: "gift", label: "Gift", Icon: IconGift },
  { value: "heart", label: "Health", Icon: IconHeart },
  { value: "plane", label: "Travel", Icon: IconPlane },
  { value: "school", label: "Education", Icon: IconSchool },
  { value: "food", label: "Food", Icon: IconToolsKitchen2 },
  { value: "game", label: "Fun", Icon: IconDeviceGamepad2 },
  { value: "cash", label: "Cash", Icon: IconCash },
  { value: "receipt", label: "Bills", Icon: IconReceipt },
] as const;

type IconPickerProps = {
  value: string;
  onChange: (value: string) => void;
};

export function IconPicker({ value, onChange }: IconPickerProps) {
  return (
    <div>
      <Text size="sm" fw={500} mb="xs">
        Icon
      </Text>
      <SimpleGrid cols={6} spacing="xs">
        {ICONS.map(({ value: iconValue, label, Icon }) => {
          const selected = value === iconValue;
          return (
            <UnstyledButton
              key={iconValue}
              onClick={() => onChange(iconValue)}
              aria-label={label}
              aria-pressed={selected}
            >
              <Paper
                p="xs"
                radius="md"
                withBorder
                style={{
                  borderColor: selected ? "var(--mantine-color-teal-6)" : undefined,
                  background: selected ? "var(--mantine-color-teal-light)" : undefined,
                }}
              >
                <Icon size={20} style={{ display: "block", margin: "0 auto" }} />
              </Paper>
            </UnstyledButton>
          );
        })}
      </SimpleGrid>
    </div>
  );
}
