/**
 * Creates (or resets the password of) an admin account.
 *   npm run admin:create -- --email you@example.com --name "Your name" [--role owner|staff]
 * You are asked for the password (it is never passed on the command line).
 * For automated setups you can set ADMIN_PASSWORD in the environment instead.
 */
import bcrypt from "bcryptjs";
import { eq } from "drizzle-orm";
import readline from "node:readline";
import { db, pool, schema } from "./db";

function arg(name: string) {
  const i = process.argv.indexOf(`--${name}`);
  return i > -1 ? process.argv[i + 1] : undefined;
}

function askHidden(q: string): Promise<string> {
  return new Promise((resolve) => {
    const rl = readline.createInterface({ input: process.stdin, output: process.stdout, terminal: true });
    const out = rl as unknown as { _writeToOutput: (s: string) => void; output: NodeJS.WriteStream };
    let muted = false;
    out._writeToOutput = (s: string) => (muted ? out.output.write("*") : out.output.write(s));
    rl.question(q, (a) => {
      rl.close();
      process.stdout.write("\n");
      resolve(a);
    });
    muted = true;
  });
}

async function main() {
  const email = arg("email")?.trim().toLowerCase();
  const name = arg("name")?.trim() || "Owner";
  const role = arg("role") === "staff" ? "staff" : "owner";
  if (!email || !/^\S+@\S+\.\S+$/.test(email)) throw new Error("Pass --email you@example.com");
  let password = process.env.ADMIN_PASSWORD ?? "";
  if (!password) {
    password = await askHidden("Password (12+ characters): ");
    const again = await askHidden("Repeat password: ");
    if (password !== again) throw new Error("Passwords do not match");
  }
  if (password.length < 12) throw new Error("Use at least 12 characters");
  const passwordHash = await bcrypt.hash(password, 12);
  const existing = await db.query.adminUsers.findFirst({ where: eq(schema.adminUsers.email, email) });
  if (existing) {
    await db.update(schema.adminUsers).set({ passwordHash, name, role }).where(eq(schema.adminUsers.id, existing.id));
    console.log(`Updated admin ${email} (${role}).`);
  } else {
    await db.insert(schema.adminUsers).values({ email, name, role, passwordHash });
    console.log(`Created admin ${email} (${role}). Sign in at /admin/login`);
  }
}

main()
  .catch((e) => {
    console.error(e instanceof Error ? e.message : e);
    process.exitCode = 1;
  })
  .finally(() => pool.end());
