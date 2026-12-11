"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Button, Drawer } from "@mantine/core";
import { useMediaQuery } from "@mantine/hooks";
import { apiSend } from "@/components/api-client";
import { ThemeToggle } from "@/components/ThemeToggle";
import {
  ActivityIcon,
  BellIcon,
  BrandMarkIcon,
  BulletinIcon,
  ChannelsIcon,
  LogoutIcon,
  MenuIcon,
  NeedsIcon,
  SlidersIcon,
  StorageIcon,
} from "@/components/ui/Icons";

const NAV_ITEMS = [
  { href: "/status", label: "运行状态", icon: ActivityIcon },
  { href: "/bulletins", label: "线报记录", icon: BulletinIcon },
  { href: "/needs", label: "需求清单", icon: NeedsIcon },
  { href: "/channels", label: "采集频道", icon: ChannelsIcon },
  { href: "/jev", label: "模型配置", icon: SlidersIcon },
  { href: "/push", label: "推送渠道", icon: BellIcon },
  { href: "/storage", label: "存储设置", icon: StorageIcon },
];

function NavLinks(props: {
  className: string;
  pathname: string;
  onNavigate?: () => void;
}) {
  return (
    <nav className={props.className} aria-label="管理入口">
      {NAV_ITEMS.map(({ href, label, icon: Icon }) => {
        const isCurrent = props.pathname === href;
        const isSection = isCurrent || props.pathname.startsWith(`${href}/`);
        return (
          <Link
            key={href}
            href={href}
            className="nav-link"
            aria-current={isCurrent ? "page" : isSection ? "location" : undefined}
            onNavigate={props.onNavigate}
          >
            <Icon size={18} />
            <span>{label}</span>
          </Link>
        );
      })}
    </nav>
  );
}

export function AdminNav() {
  const pathname = usePathname();
  const router = useRouter();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const desktop = useMediaQuery("(min-width: 64em)");
  const drawerVisible = drawerOpen && !desktop;

  function closeDrawer() {
    setDrawerOpen(false);
  }

  async function logout() {
    closeDrawer();
    try {
      await apiSend("/api/auth/logout", "POST", {});
    } finally {
      router.push("/login");
      router.refresh();
    }
  }

  return (
    <header className="admin-header">
      <div className="admin-header-inner">
        <Link className="brand-link" href="/status">
          <span className="brand-mark" aria-hidden="true">
            <BrandMarkIcon size={20} />
          </span>
          <span className="brand-title">线报需求匹配</span>
        </Link>

        <NavLinks className="top-nav" pathname={pathname} />

        <div className="header-actions">
          <ThemeToggle />
          <Button
            className="desktop-logout"
            variant="subtle"
            size="sm"
            leftSection={<LogoutIcon />}
            onClick={() => void logout()}
          >
            退出登录
          </Button>
          <Button
            className="menu-trigger"
            variant="default"
            size="sm"
            leftSection={<MenuIcon />}
            aria-label="打开导航菜单"
            aria-expanded={drawerVisible}
            aria-haspopup="dialog"
            onClick={() => setDrawerOpen(true)}
          >
            <span className="menu-trigger-label">菜单</span>
          </Button>
        </div>
      </div>

      <Drawer
        opened={drawerVisible}
        onClose={closeDrawer}
        onExitTransitionEnd={desktop ? closeDrawer : undefined}
        title="管理导航"
        position="right"
        size="min(320px, 88vw)"
        classNames={{
          content: "nav-drawer",
          header: "nav-drawer-header",
          title: "nav-drawer-title",
        }}
        closeButtonProps={{ "aria-label": "关闭导航菜单" }}
      >
        <NavLinks
          className="drawer-nav"
          pathname={pathname}
          onNavigate={closeDrawer}
        />
        <div className="drawer-footer">
          <Button
            fullWidth
            variant="default"
            leftSection={<LogoutIcon />}
            onClick={() => void logout()}
          >
            退出登录
          </Button>
        </div>
      </Drawer>
    </header>
  );
}
