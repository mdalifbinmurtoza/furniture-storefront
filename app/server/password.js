import { randomBytes, scryptSync, timingSafeEqual } from "node:crypto";

export function hashPassword(password, salt = randomBytes(24).toString("hex")) {
  return { salt, hash: scryptSync(password, salt, 64).toString("hex") };
}

export function matchesPassword(password, salt, hash) {
  return timingSafeEqual(Buffer.from(hashPassword(password, salt).hash, "hex"), Buffer.from(hash, "hex"));
}
