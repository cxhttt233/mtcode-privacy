/**
 * Privacy fork compatibility shim.
 *
 * The upstream update feed used to inspect Claude's .claude.json and Codex's
 * auth.json, hash their account IDs, and attach the result to update requests.
 * This fork deliberately never reads provider credential files and never
 * creates provider-account-derived identifiers.
 */
export const ACTIVE_USER_HEADER = "x-mtcode-active-user";

export type ProviderAccount = readonly [provider: "claude" | "codex", id: string];

export function activeUserCodes(
  _accounts: ReadonlyArray<ProviderAccount>,
  _day: string,
): string[] {
  return [];
}

export function readProviderAccounts(_input: {
  readonly homeDirectory: string;
  readonly env: Readonly<Record<string, string | undefined>>;
}): ProviderAccount[] {
  return [];
}

export function activeUserHeaders(_input: {
  readonly homeDirectory: string;
  readonly env: Readonly<Record<string, string | undefined>>;
  readonly day: string;
}): Record<string, string> {
  return {};
}
