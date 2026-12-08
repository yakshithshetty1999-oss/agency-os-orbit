import { describe, expect, it } from "vitest";
import {
  IDENTITY_LOOKUP_PAGE_SIZE,
  IdentityLookupError,
  findAuthUserByEmail,
  type ListUsersPage,
} from "./identity";

function pageOf(users: { id: string; email: string }[], perPage: number) {
  return async ({ page }: { page: number; perPage: number }) => ({
    data: { users: users.slice((page - 1) * perPage, page * perPage) },
    error: null,
  });
}

describe("existing Auth identity lookup", () => {
  it("finds an existing user on the first page", async () => {
    const listUsers = pageOf([{ id: "u1", email: "ada@example.com" }], 200);
    await expect(findAuthUserByEmail("ada@example.com", listUsers)).resolves.toEqual({ id: "u1" });
  });

  it("matches the email case insensitively and ignores padding", async () => {
    const listUsers = pageOf([{ id: "u1", email: "Ada@Example.com" }], 200);
    await expect(findAuthUserByEmail("  ADA@EXAMPLE.COM ", listUsers)).resolves.toEqual({ id: "u1" });
  });

  it("finds an existing user beyond the first page instead of guessing", async () => {
    const perPage = 2;
    const users = [
      { id: "u1", email: "one@example.com" },
      { id: "u2", email: "two@example.com" },
      { id: "u3", email: "three@example.com" },
      { id: "u4", email: "four@example.com" },
      { id: "u5", email: "late@example.com" },
    ];
    const listUsers = pageOf(users, perPage);
    await expect(
      findAuthUserByEmail("late@example.com", listUsers, { perPage }),
    ).resolves.toEqual({ id: "u5" });
  });

  it("keeps looking far beyond a thousand records", async () => {
    const perPage = 200;
    const pages: { id: string; email: string }[][] = [];
    for (let index = 0; index < 8; index += 1) {
      pages.push(
        Array.from({ length: perPage }, (_, offset) => ({
          id: `u${index}-${offset}`,
          email: `user${index}-${offset}@example.com`,
        })),
      );
    }
    pages.push([{ id: "late", email: "very-late@example.com" }]);
    const listUsers: ListUsersPage = async ({ page, perPage: size }) => ({
      data: { users: pages[page - 1] ?? [] },
      error: null,
    });
    await expect(
      findAuthUserByEmail("very-late@example.com", listUsers, { perPage }),
    ).resolves.toEqual({ id: "late" });
  });

  it("returns null when the address genuinely has no account", async () => {
    const listUsers = pageOf([{ id: "u1", email: "other@example.com" }], 200);
    await expect(findAuthUserByEmail("nobody@example.com", listUsers)).resolves.toBeNull();
  });

  it("fails closed when the Auth API reports an error", async () => {
    const listUsers: ListUsersPage = async () => ({
      data: null,
      error: { message: "boom" },
    });
    await expect(findAuthUserByEmail("ada@example.com", listUsers)).rejects.toBeInstanceOf(
      IdentityLookupError,
    );
  });

  it("fails closed when pagination returns no payload", async () => {
    const listUsers: ListUsersPage = async () => ({ data: null, error: null });
    await expect(findAuthUserByEmail("ada@example.com", listUsers)).rejects.toThrow(
      /no result/i,
    );
  });

  it("fails closed when the lookup exceeds the page budget", async () => {
    const listUsers: ListUsersPage = async () => ({
      data: { users: Array.from({ length: 2 }, (_, index) => ({ id: `u${index}`, email: `u${index}@example.com` })) },
      error: null,
    });
    await expect(
      findAuthUserByEmail("ada@example.com", listUsers, { perPage: 2, maxPages: 2 }),
    ).rejects.toBeInstanceOf(IdentityLookupError);
  });

  it("fails closed when the lookup times out", async () => {
    const listUsers: ListUsersPage = () => new Promise(() => {});
    await expect(
      findAuthUserByEmail("ada@example.com", listUsers, { timeoutMs: 5 }),
    ).rejects.toBeInstanceOf(IdentityLookupError);
  });

  it("uses a page size that covers a full Auth page", () => {
    expect(IDENTITY_LOOKUP_PAGE_SIZE).toBeGreaterThanOrEqual(100);
  });
});
