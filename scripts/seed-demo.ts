import crypto from "node:crypto";
import { createServiceClient } from "./env";

interface DemoSpec {
  email: string;
  username: string;
  fullName: string;
  bio: string;
  teachSkillName: string;
  learnSkillName: string;
  offeringTitle: string;
  offeringDescription: string;
  durationMinutes: 30 | 60 | 90;
}

const DEMO_USERS: DemoSpec[] = [
  {
    email: "demo.teacher.one@skillswap.local",
    username: "demo_teacher_one",
    fullName: "Demo Teacher One",
    bio: "Computer science student who loves helping beginners write their first Python scripts.",
    teachSkillName: "Python",
    learnSkillName: "Watercolor Painting",
    offeringTitle: "Beginner Python Basics: Variables, Loops & Functions",
    offeringDescription:
      "A friendly 1-on-1 introduction to Python. No prior coding experience needed—we will write a small interactive script together.",
    durationMinutes: 60,
  },
  {
    email: "demo.teacher.two@skillswap.local",
    username: "demo_teacher_two",
    fullName: "Demo Teacher Two",
    bio: "Illustration enthusiast sharing simple sketching and shading techniques.",
    teachSkillName: "Pencil Sketching",
    learnSkillName: "Python",
    offeringTitle: "Beginner Pencil Sketching: Shapes, Shading & Perspective",
    offeringDescription:
      "Bring any pencil and paper! We will practice basic proportions, light and shadow, and simple everyday objects.",
    durationMinutes: 60,
  },
];

async function main() {
  const supabase = createServiceClient();

  const { data: skills, error: skillsErr } = await supabase
    .from("skills")
    .select("id, name");
  if (skillsErr || !skills) {
    throw new Error(`Failed to load skills: ${skillsErr?.message}`);
  }
  const skillByName = new Map(skills.map((s) => [s.name, s.id as string]));

  const { data: userList, error: listErr } =
    await supabase.auth.admin.listUsers({ page: 1, perPage: 1000 });
  if (listErr) {
    throw new Error(`Failed to list users: ${listErr.message}`);
  }

  for (const spec of DEMO_USERS) {
    const existingAuth = userList.users.find(
      (u) => u.email?.toLowerCase() === spec.email.toLowerCase()
    );

    let userId: string;
    if (existingAuth) {
      userId = existingAuth.id;
      console.log(`Skipping auth create for ${spec.fullName} (already exists).`);
    } else {
      const randomPassword = crypto.randomBytes(18).toString("base64url");
      const { data: created, error: createErr } =
        await supabase.auth.admin.createUser({
          email: spec.email,
          password: randomPassword,
          email_confirm: true,
          user_metadata: { full_name: spec.fullName },
        });
      if (createErr || !created.user) {
        throw new Error(
          `Failed to create ${spec.fullName}: ${createErr?.message}`
        );
      }
      userId = created.user.id;
      console.log(`Created demo user: ${spec.fullName}`);
    }

    const { error: profileErr } = await supabase
      .from("profiles")
      .update({
        username: spec.username,
        full_name: spec.fullName,
        bio: spec.bio,
        is_demo: true,
        onboarded: true,
      })
      .eq("id", userId);

    if (profileErr) {
      throw new Error(`Failed to update profile for ${spec.fullName}: ${profileErr.message}`);
    }

    const teachId = skillByName.get(spec.teachSkillName);
    const learnId = skillByName.get(spec.learnSkillName);

    if (teachId) {
      await supabase.from("user_skills").upsert(
        {
          user_id: userId,
          skill_id: teachId,
          kind: "teach",
          level: "Intermediate",
        },
        { onConflict: "user_id,skill_id,kind" }
      );
    }

    if (learnId) {
      await supabase.from("user_skills").upsert(
        {
          user_id: userId,
          skill_id: learnId,
          kind: "learn",
          level: "Beginner",
        },
        { onConflict: "user_id,skill_id,kind" }
      );
    }

    if (teachId) {
      const { data: existingOffering } = await supabase
        .from("offerings")
        .select("id")
        .eq("teacher_id", userId)
        .eq("title", spec.offeringTitle)
        .maybeSingle();

      if (!existingOffering) {
        const { error: offErr } = await supabase.from("offerings").insert({
          teacher_id: userId,
          skill_id: teachId,
          title: spec.offeringTitle,
          description: spec.offeringDescription,
          duration_minutes: spec.durationMinutes,
          status: "active",
        });
        if (offErr) {
          throw new Error(
            `Failed to create offering for ${spec.fullName}: ${offErr.message}`
          );
        }
        console.log(`Created offering for ${spec.fullName}`);
      }
    }
  }

  console.log("Demo data seeding complete.");
}

main().catch((err) => {
  console.error(err instanceof Error ? err.message : err);
  process.exit(1);
});
