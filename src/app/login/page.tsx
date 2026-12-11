"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button, PasswordInput } from "@mantine/core";
import { apiSend, errorMessage } from "@/components/api-client";
import { Feedback } from "@/components/ui/Feedback";
import { ThemeToggle } from "@/components/ThemeToggle";
import { BrandMarkIcon } from "@/components/ui/Icons";

export default function LoginPage() {
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await apiSend("/api/auth/login", "POST", { password });
      router.push("/status");
      router.refresh();
    } catch (caught) {
      setError(errorMessage(caught));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="auth-shell">
      <header className="auth-header">
        <div className="admin-header-inner">
          <div className="brand-link">
            <span className="brand-mark" aria-hidden="true">
              <BrandMarkIcon size={20} />
            </span>
            <span className="brand-title">线报需求匹配</span>
          </div>
          <ThemeToggle />
        </div>
      </header>

      <main className="auth-main">
        <section className="auth-card" aria-labelledby="login-title">
          <header>
            <h1 id="login-title">管理员登录</h1>
            <p>使用部署时设置的管理密码登录。</p>
          </header>
          <form className="stack" onSubmit={submit}>
            <PasswordInput
              id="password"
              label="管理密码"
              autoComplete="current-password"
              visibilityToggleButtonProps={{ "aria-label": "切换密码可见性" }}
              value={password}
              onChange={(event) => setPassword(event.currentTarget.value)}
              required
            />
            {error ? <Feedback kind="error">{error}</Feedback> : null}
            <Button type="submit" fullWidth loading={busy}>
              登录
            </Button>
          </form>
        </section>
      </main>
    </div>
  );
}
