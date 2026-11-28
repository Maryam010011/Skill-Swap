import { createServiceClient } from "./env";

const E2E_EMAIL_PATTERN = /^e2e\.(teacher|learner|third|banned)\.\d+@example\.com$/i;

async function main() {
  const supabase = createServiceClient();

  const { data: listed, error: listErr } = await supabase.auth.admin.listUsers({
    page: 1,
    perPage: 1000,
  });

  if (listErr) {
    throw new Error(`Failed to list users: ${listErr.message}`);
  }

  const e2eUsers = listed.users.filter(
    (u) => u.email && E2E_EMAIL_PATTERN.test(u.email)
  );

  if (e2eUsers.length === 0) {
    console.log("No E2E test users found to clean up.");
    return;
  }

  const e2eIds = e2eUsers.map((u) => u.id);

  // Mark as is_demo = true first, then delete test users cleanly so no test clutter remains
  await supabase
    .from("profiles")
    .update({ is_demo: true })
    .in("id", e2eIds);

  let deletedCount = 0;
  for (const user of e2eUsers) {
    const { error: delErr } = await supabase.auth.admin.deleteUser(user.id);
    if (delErr) {
      console.error(`Failed to delete ${user.email}: ${delErr.message}`);
    } else {
      deletedCount++;
    }
  }

  console.log(`Cleaned up ${deletedCount}/${e2eUsers.length} E2E test users.`);
}

main().catch((err) => {
  console.error(err instanceof Error ? err.message : err);
  process.exitCode = 1;
});
