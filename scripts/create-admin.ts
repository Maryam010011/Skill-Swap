import readline from "node:readline";
import { createServiceClient } from "./env";

function promptLine(question: string): Promise<string> {
  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout,
  });
  return new Promise((resolve) => {
    rl.question(question, (answer) => {
      rl.close();
      resolve(answer.trim());
    });
  });
}

function promptHidden(question: string): Promise<string> {
  return new Promise((resolve) => {
    const stdin = process.stdin;
    const stdout = process.stdout;
    stdout.write(question);

    if (!stdin.isTTY) {
      const rl = readline.createInterface({ input: stdin });
      rl.question("", (answer) => {
        rl.close();
        stdout.write("\n");
        resolve(answer.trim());
      });
      return;
    }

    stdin.setRawMode(true);
    stdin.resume();
    stdin.setEncoding("utf8");

    let value = "";
    const onData = (ch: string) => {
      if (ch === "\n" || ch === "\r" || ch === "\u0004") {
        stdin.setRawMode(false);
        stdin.pause();
        stdin.removeListener("data", onData);
        stdout.write("\n");
        resolve(value);
      } else if (ch === "\u0003") {
        process.exit(1);
      } else if (ch === "\u007f" || ch === "\b") {
        if (value.length > 0) {
          value = value.slice(0, -1);
        }
      } else {
        value += ch;
      }
    };
    stdin.on("data", onData);
  });
}

async function main() {
  const force = process.argv.includes("--force");
  const supabase = createServiceClient();

  const { data: existingAdmins, error: adminCheckError } = await supabase
    .from("profiles")
    .select("id, username")
    .eq("role", "admin");

  if (adminCheckError) {
    throw new Error(`Failed to check existing admins: ${adminCheckError.message}`);
  }

  if (existingAdmins && existingAdmins.length > 0 && !force) {
    console.error(
      "An admin account already exists. Pass --force to overwrite or update."
    );
    process.exit(1);
  }

  const email =
    process.env.ADMIN_EMAIL?.trim() || (await promptLine("Admin email: "));
  if (!email || !email.includes("@")) {
    console.error("Please provide a valid email address.");
    process.exit(1);
  }

  const password =
    process.env.ADMIN_PASSWORD ||
    (await promptHidden("Admin password (min 12 characters): "));
  if (password.length < 12) {
    console.error("Password must be at least 12 characters long.");
    process.exit(1);
  }

  const { data: userList, error: listError } =
    await supabase.auth.admin.listUsers({ page: 1, perPage: 1000 });
  if (listError) {
    throw new Error(`Failed to list users: ${listError.message}`);
  }

  const existingUser = userList.users.find(
    (u) => u.email?.toLowerCase() === email.toLowerCase()
  );

  let userId: string;

  if (existingUser) {
    const { data: updated, error: updateAuthErr } =
      await supabase.auth.admin.updateUserById(existingUser.id, {
        password,
        email_confirm: true,
      });
    if (updateAuthErr || !updated.user) {
      throw new Error(
        `Failed to update existing user: ${updateAuthErr?.message ?? "Unknown error"}`
      );
    }
    userId = updated.user.id;
  } else {
    const { data: created, error: createAuthErr } =
      await supabase.auth.admin.createUser({
        email,
        password,
        email_confirm: true,
        user_metadata: { full_name: "SkillSwap Admin" },
      });
    if (createAuthErr || !created.user) {
      throw new Error(
        `Failed to create admin user: ${createAuthErr?.message ?? "Unknown error"}`
      );
    }
    userId = created.user.id;
  }

  // Demote any previous admins if --force was used with a different user
  if (force && existingAdmins && existingAdmins.length > 0) {
    for (const prev of existingAdmins) {
      if (prev.id !== userId) {
        await supabase
          .from("profiles")
          .update({ role: "user" })
          .eq("id", prev.id);
      }
    }
  }

  const { error: profileErr } = await supabase
    .from("profiles")
    .update({
      role: "admin",
      onboarded: true,
      username: "admin",
    })
    .eq("id", userId);

  if (profileErr) {
    throw new Error(`Failed to update admin profile: ${profileErr.message}`);
  }

  console.log(`Admin account ready for ${email} (username: admin).`);
}

main().catch((err) => {
  console.error(err instanceof Error ? err.message : err);
  process.exitCode = 1;
});
