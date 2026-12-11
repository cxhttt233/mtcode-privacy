import { describe, expect, it } from "vite-plus/test";

import {
  ACTIVE_USER_HEADER,
  activeUserCodes,
  activeUserHeaders,
  readProviderAccounts,
} from "./activeUser.ts";

describe("privacy update identity", () => {
  it("never reads Claude or Codex authentication files", () => {
    expect(
      readProviderAccounts({
        homeDirectory: "C:\\not-a-real-home",
        env: {
          CLAUDE_CONFIG_DIR: "C:\\not-a-real-claude-home",
          CODEX_HOME: "C:\\not-a-real-codex-home",
        },
      }),
    ).toEqual([]);
  });

  it("never derives or sends provider-account identifiers", () => {
    const accounts = [
      ["claude", "claude-account-id"],
      ["codex", "codex-account-id"],
    ] as const;
    expect(activeUserCodes(accounts, "2026-12-11")).toEqual([]);
    expect(
      activeUserHeaders({
        homeDirectory: "C:\\not-a-real-home",
        env: { CODEX_HOME: "C:\\not-a-real-codex-home" },
        day: "2026-12-11",
      }),
    ).toEqual({});
    expect(ACTIVE_USER_HEADER).toBe("x-mtcode-active-user");
  });
});
