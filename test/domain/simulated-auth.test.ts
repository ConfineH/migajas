import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("next/navigation", () => ({ redirect: vi.fn() }));
vi.mock("next/headers", () => ({ headers: vi.fn() }));
vi.mock("@/lib/auth-session", () => ({ finalizeAuthenticatedSession: vi.fn() }));
vi.mock("@/lib/supabase/server", () => ({ createClient: vi.fn() }));

import { finalizeAuthenticatedSession } from "@/lib/auth-session";
import { createClient } from "@/lib/supabase/server";
import {
  requestPasswordReset,
  signInWithEmail,
  updatePassword,
} from "@/app/login/actions";

describe("simulated auth without a configured project", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "");
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_ANON_KEY", "");
  });

  it("does not send a synthetic sign-in to Supabase", async () => {
    const form = new FormData();
    form.set("email", "guest@example.invalid");
    form.set("password", "unused-test-password");
    form.set("next", "https://evil.example/phish");

    const result = await signInWithEmail({}, form);

    expect(result.error).toBe("Supabase no está configurado.");
    expect(createClient).not.toHaveBeenCalled();
    expect(finalizeAuthenticatedSession).not.toHaveBeenCalled();
  });

  it("does not request a password reset without a project", async () => {
    const form = new FormData();
    form.set("email", "guest@example.invalid");

    const result = await requestPasswordReset({}, form);

    expect(result.error).toBe("Supabase no está configurado.");
    expect(createClient).not.toHaveBeenCalled();
  });

  it("does not update a password without a project", async () => {
    const form = new FormData();
    form.set("password", "unused-test-password");
    form.set("confirmPassword", "unused-test-password");

    const result = await updatePassword({}, form);

    expect(result.error).toBe("Supabase no está configurado.");
    expect(createClient).not.toHaveBeenCalled();
  });
});
