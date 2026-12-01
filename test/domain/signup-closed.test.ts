import { describe, expect, it, vi } from "vitest";

vi.mock("next/navigation", () => ({ redirect: vi.fn() }));
vi.mock("@/lib/auth-session", () => ({ finalizeAuthenticatedSession: vi.fn() }));
vi.mock("@/lib/supabase/server", () => ({ createClient: vi.fn() }));
vi.mock("@/lib/supabase/client", () => ({ isSupabaseConfigured: () => true }));

import { signUpWithEmail } from "@/app/login/actions";
import { createClient } from "@/lib/supabase/server";

describe("closed registration", () => {
  it("rejects direct action calls before connecting to Supabase", async () => {
    const form = new FormData();
    form.set("email", "test@example.invalid");
    form.set("password", "unused-test-password");
    const result = await signUpWithEmail({}, form);
    expect(result.error).toContain("registro de nuevas cuentas está cerrado");
    expect(createClient).not.toHaveBeenCalled();
  });
});
