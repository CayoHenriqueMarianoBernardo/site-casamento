import { hash, verify } from "@node-rs/argon2";

const OPTIONS = { memoryCost: 19456, timeCost: 2, parallelism: 1 } as const;

export function hashPassword(password: string) {
  return hash(password, OPTIONS);
}

export async function verifyPassword(passwordHash: string, password: string) {
  try {
    return await verify(passwordHash, password);
  } catch {
    return false;
  }
}

/** Hash fixo usado para gastar o mesmo tempo quando o e-mail não existe (evita enumeração). */
export const DUMMY_HASH =
  "$argon2id$v=19$m=19456,t=2,p=1$6Z/Q5zyUyGKLRe4BLguc+g$B3kir+F8isLraJXOlW+cQOaouyTdy098VaM0l5ZX96c";
