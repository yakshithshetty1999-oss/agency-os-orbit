import { act, renderHook } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";
import { clearSessionState, setSessionStateOwner, useSessionState } from "./useSessionState";

beforeEach(() => {
  sessionStorage.clear();
  setSessionStateOwner("user-1");
});

describe("remembered screen state", () => {
  it("keeps an unsaved draft after the page is reloaded", () => {
    const first = renderHook(() => useSessionState("comment", ""));
    act(() => first.result.current[1]("half written reply"));
    first.unmount();
    const reloaded = renderHook(() => useSessionState("comment", ""));
    expect(reloaded.result.current[0]).toBe("half written reply");
  });

  it("never shows one account's draft to another account", () => {
    const first = renderHook(() => useSessionState("comment", ""));
    act(() => first.result.current[1]("private note"));
    first.unmount();
    setSessionStateOwner("user-2");
    expect(renderHook(() => useSessionState("comment", "")).result.current[0]).toBe("");
  });

  it("keeps separate drafts per record and forgets everything on sign-out", () => {
    const hook = renderHook(({ id }) => useSessionState(`comment:${id}`, ""), { initialProps: { id: "a" } });
    act(() => hook.result.current[1]("for a"));
    hook.rerender({ id: "b" });
    expect(hook.result.current[0]).toBe("");
    hook.rerender({ id: "a" });
    expect(hook.result.current[0]).toBe("for a");
    clearSessionState();
    hook.unmount();
    expect(renderHook(() => useSessionState("comment:a", "")).result.current[0]).toBe("");
  });
});
