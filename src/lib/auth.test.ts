import { afterAll, beforeAll, describe, expect, it } from "vitest";
import {
  hashPassword,
  signAuthToken,
  verifyAuthToken,
  verifyPassword,
} from "./auth";

describe("auth helpers", () => {
  const originalSecret = process.env.JWT_SECRET;

  beforeAll(() => {
    process.env.JWT_SECRET = "test-secret-key-with-at-least-32-chars";
  });

  afterAll(() => {
    process.env.JWT_SECRET = originalSecret;
  });

  it("hashes and verifies passwords correctly", async () => {
    const hash = await hashPassword("my-secret-password");
    expect(hash).not.toBe("my-secret-password");
    expect(await verifyPassword("my-secret-password", hash)).toBe(true);
    expect(await verifyPassword("wrong-password", hash)).toBe(false);
  });

  it("signs and verifies JWT session tokens", async () => {
    const user = {
      id: "11111111-1111-4111-8111-111111111111",
      email: "alice@example.com",
      name: "Alice",
    };

    const token = await signAuthToken(user);
    const verified = await verifyAuthToken(token);
    expect(verified).toEqual(user);
  });

  it("rejects tampered or malformed tokens", async () => {
    const token = await signAuthToken({
      id: "11111111-1111-4111-8111-111111111111",
      email: "alice@example.com",
      name: "Alice",
    });

    const tampered = `${token.slice(0, -4)}xxxx`;
    expect(await verifyAuthToken(tampered)).toBeNull();
    expect(await verifyAuthToken("not-a-jwt")).toBeNull();
  });
});
