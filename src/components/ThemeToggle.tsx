"use client";

import { useSyncExternalStore } from "react";
import {
  Button,
  Menu,
  useMantineColorScheme,
  type MantineColorScheme,
} from "@mantine/core";
import { MonitorIcon, MoonIcon, SunIcon } from "@/components/ui/Icons";

const LABELS: Record<MantineColorScheme, string> = {
  auto: "跟随系统",
  light: "浅色",
  dark: "深色",
};

// 客户端挂载后才读取主题偏好，保证服务端与客户端的首帧一致。
const subscribe = () => () => {};
const getClientSnapshot = () => true;
const getServerSnapshot = () => false;

function SchemeIcon(props: { scheme: MantineColorScheme }) {
  if (props.scheme === "auto") return <MonitorIcon />;
  return props.scheme === "dark" ? <MoonIcon /> : <SunIcon />;
}

export function ThemeToggle() {
  const { colorScheme, setColorScheme } = useMantineColorScheme();
  const mounted = useSyncExternalStore(
    subscribe,
    getClientSnapshot,
    getServerSnapshot,
  );
  const current = mounted ? colorScheme : "auto";

  return (
    <Menu position="bottom-end" withinPortal>
      <Menu.Target>
        <Button
          className="theme-trigger"
          variant="subtle"
          size="sm"
          aria-label={`外观主题（${LABELS[current]}）`}
          leftSection={<SchemeIcon scheme={current} />}
        >
          外观
        </Button>
      </Menu.Target>
      <Menu.Dropdown>
        <Menu.RadioGroup value={current}>
          {(["auto", "light", "dark"] as const).map((scheme) => (
            <Menu.RadioItem
              key={scheme}
              value={scheme}
              onChange={() => setColorScheme(scheme)}
              closeMenuOnClick
            >
              {LABELS[scheme]}
            </Menu.RadioItem>
          ))}
        </Menu.RadioGroup>
      </Menu.Dropdown>
    </Menu>
  );
}
