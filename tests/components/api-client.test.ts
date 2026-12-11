import { afterEach, describe, expect, it, vi } from "vitest";
import { apiGet, apiSend } from "@/components/api-client";

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("客户端 401 响应", () => {
  it("登录失败时把错误交给表单显示", async () => {
    const replace = vi.fn();
    vi.stubGlobal("window", { location: { replace } });
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(
      Response.json(
        { ok: false, error: { code: "INVALID_CREDENTIALS", message: "密码错误" } },
        { status: 401 },
      ),
    ));

    await expect(apiSend("/api/auth/login", "POST", { password: "incorrect" }))
      .rejects.toMatchObject({ code: "INVALID_CREDENTIALS", message: "密码错误" });
    expect(replace).not.toHaveBeenCalled();
  });

  it("访问受保护接口时将过期会话重定向到登录页", async () => {
    const replace = vi.fn();
    vi.stubGlobal("window", { location: { replace } });
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(
      Response.json(
        { ok: false, error: { code: "UNAUTHORIZED", message: "需要登录" } },
        { status: 401 },
      ),
    ));

    await expect(apiGet("/api/status")).rejects.toMatchObject({ status: 401 });
    expect(replace).toHaveBeenCalledExactlyOnceWith("/login");
  });
});
