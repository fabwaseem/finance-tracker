"use client";

import {
  ActionIcon,
  Badge,
  Box,
  Group,
  Menu,
  ScrollArea,
  Text,
} from "@mantine/core";
import { IconBell } from "@tabler/icons-react";
import { useNotifications, useMarkNotificationsRead } from "@/hooks/use-finance";
import { formatDate } from "@/lib/utils/format";

export function NotificationBell() {
  const { data } = useNotifications();
  const markRead = useMarkNotificationsRead();

  const notifications = data?.notifications ?? [];
  const unreadCount = data?.unreadCount ?? 0;

  const handleOpen = () => {
    if (unreadCount > 0) {
      markRead.mutate(undefined);
    }
  };

  return (
    <Menu shadow="md" width={320} position="bottom-end" onOpen={handleOpen}>
      <Menu.Target>
        <ActionIcon
          variant="subtle"
          color="gray"
          size="lg"
          aria-label={
            unreadCount > 0
              ? `${unreadCount} unread notifications`
              : "Notifications"
          }
          style={{ position: "relative" }}
        >
          <IconBell size={20} />
          {unreadCount > 0 && (
            <Badge
              component="span"
              size="xs"
              circle
              color="red"
              aria-hidden
              style={{
                position: "absolute",
                top: 4,
                right: 4,
                pointerEvents: "none",
                minWidth: 16,
                height: 16,
                padding: 0,
              }}
            >
              {unreadCount > 9 ? "9+" : unreadCount}
            </Badge>
          )}
        </ActionIcon>
      </Menu.Target>
      <Menu.Dropdown p={0}>
        <Box px="md" py="sm">
          <Text fw={600} size="sm">
            Notifications
          </Text>
        </Box>
        <ScrollArea.Autosize mah={320}>
          {notifications.length === 0 ? (
            <Text c="dimmed" size="sm" ta="center" py="xl" px="md">
              No notifications yet
            </Text>
          ) : (
            notifications.map((notification) => (
              <Menu.Item key={notification.id} closeMenuOnClick={false}>
                <Box>
                  <Group gap="xs" mb={4}>
                    <Text size="sm" fw={600} lineClamp={1}>
                      {notification.title}
                    </Text>
                    {!notification.read && (
                      <Badge size="xs" color="blue" variant="filled">
                        New
                      </Badge>
                    )}
                  </Group>
                  <Text size="xs" c="dimmed" lineClamp={2}>
                    {notification.message}
                  </Text>
                  <Text size="xs" c="dimmed" mt={4}>
                    {formatDate(notification.createdAt)}
                  </Text>
                </Box>
              </Menu.Item>
            ))
          )}
        </ScrollArea.Autosize>
      </Menu.Dropdown>
    </Menu>
  );
}
