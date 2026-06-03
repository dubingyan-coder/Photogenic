import { beforeEach, describe, expect, it, vi } from "vitest";

import {
  clearStoredErrorReports,
  getStoredErrorReports,
  registerWindowErrorMonitoring,
  reportClientError,
} from "../lib/error-monitoring";

beforeEach(() => {
  const store = new Map<string, string>();
  Object.defineProperty(window, "localStorage", {
    configurable: true,
    value: {
      getItem: (key: string) => store.get(key) ?? null,
      setItem: (key: string, value: string) => store.set(key, value),
      removeItem: (key: string) => store.delete(key),
      clear: () => store.clear(),
    },
  });
  vi.stubGlobal("crypto", { randomUUID: () => "error-1" });
  window.history.replaceState(null, "", "/plan?tab=main");
});

describe("error monitoring", () => {
  it("stores sanitized client error reports", () => {
    const report = reportClientError(new Error("方案详情渲染失败"), { source: "plan-page" });

    expect(report.id).toBe("error-1");
    expect(report.page).toBe("/plan?tab=main");
    expect(report.source).toBe("plan-page");
    expect(getStoredErrorReports()[0].message).toBe("方案详情渲染失败");
  });

  it("registers and removes window error listeners", () => {
    const remove = registerWindowErrorMonitoring();

    window.dispatchEvent(new ErrorEvent("error", { message: "组件异常" }));
    expect(getStoredErrorReports()[0]).toMatchObject({
      message: "组件异常",
      source: "window.error",
    });

    clearStoredErrorReports();
    remove();
    window.dispatchEvent(new ErrorEvent("error", { message: "不会继续记录" }));
    expect(getStoredErrorReports()).toEqual([]);
  });

  it("keeps the newest fifty reports", () => {
    for (let index = 0; index < 55; index += 1) {
      reportClientError(`错误 ${index}`);
    }

    const reports = getStoredErrorReports();
    expect(reports).toHaveLength(50);
    expect(reports[0].message).toBe("错误 5");
    expect(reports[49].message).toBe("错误 54");
  });
});
