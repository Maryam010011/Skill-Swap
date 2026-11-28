import { requireOnboardedUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { BookingCard, type BookingCardData } from "@/components/bookings/booking-card";

type SupabaseBookingRow = {
  id: string;
  status: string;
  scheduled_at: string;
  credits: number;
  teacher_id: string;
  learner_id: string;
  meeting_room: string | null;
  offerings: { title: string; skills: { name: string } | { name: string }[] | null } | { title: string; skills: { name: string } | { name: string }[] | null }[] | null;
  teacher: { username: string; full_name: string | null } | { username: string; full_name: string | null }[] | null;
  learner: { username: string; full_name: string | null } | { username: string; full_name: string | null }[] | null;
};

function normalizeBooking(row: SupabaseBookingRow, viewerId: string): BookingCardData {
  const offering = Array.isArray(row.offerings) ? row.offerings[0] : row.offerings;
  const skillRel = offering?.skills;
  const skillName = Array.isArray(skillRel) ? skillRel[0]?.name ?? "Skill" : skillRel?.name ?? "Skill";
  const isTeacher = row.teacher_id === viewerId;
  const otherRaw = isTeacher
    ? (Array.isArray(row.learner) ? row.learner[0] : row.learner)
    : (Array.isArray(row.teacher) ? row.teacher[0] : row.teacher);

  return {
    id: row.id,
    status: row.status,
    scheduled_at: row.scheduled_at,
    credits: row.credits,
    teacher_id: row.teacher_id,
    learner_id: row.learner_id,
    meeting_room: row.meeting_room,
    offering_title: offering?.title ?? "Session",
    skill_name: skillName,
    other_username: otherRaw?.username ?? "unknown",
    other_full_name: otherRaw?.full_name ?? null,
  };
}

function EmptyState({ label }: { label: string }) {
  return (
    <div className="rounded-lg border border-dashed border-border p-8 text-center text-sm text-foreground/70">
      {label}
    </div>
  );
}

export default async function BookingsPage() {
  const { authUser } = await requireOnboardedUser();
  const supabase = await createClient();

  const { data: bookingsRaw } = await supabase
    .from("bookings")
    .select(`
      id, status, scheduled_at, credits, teacher_id, learner_id, meeting_room,
      offerings(title, skills(name)),
      teacher:profiles!teacher_id(username, full_name),
      learner:profiles!learner_id(username, full_name)
    `)
    .or(`teacher_id.eq.${authUser.id},learner_id.eq.${authUser.id}`)
    .order("scheduled_at", { ascending: false });

  const all = (bookingsRaw ?? []) as SupabaseBookingRow[];
  const asLearner = all
    .filter((b) => b.learner_id === authUser.id)
    .map((b) => normalizeBooking(b, authUser.id));
  const asTeacher = all
    .filter((b) => b.teacher_id === authUser.id)
    .map((b) => normalizeBooking(b, authUser.id));

  const pendingCount = asTeacher.filter((b) => b.status === "requested").length;

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
      <div className="mb-6">
        <h1 className="text-3xl font-semibold">My bookings</h1>
        <p className="mt-1 text-sm text-foreground/80">
          Track sessions you are teaching and learning.
        </p>
      </div>

      <Tabs defaultValue="learner">
        <TabsList className="mb-4">
          <TabsTrigger value="learner">
            As learner ({asLearner.length})
          </TabsTrigger>
          <TabsTrigger value="teacher">
            As teacher
            {pendingCount > 0 && (
              <span className="ml-1.5 inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-highlight px-1.5 text-[11px] font-semibold text-foreground">
                {pendingCount}
              </span>
            )}
          </TabsTrigger>
        </TabsList>

        <TabsContent value="learner" className="space-y-4">
          {asLearner.length === 0 ? (
            <EmptyState label="You haven't requested any sessions yet. Browse teachers to get started." />
          ) : (
            asLearner.map((b) => (
              <BookingCard key={b.id} booking={b} viewerId={authUser.id} />
            ))
          )}
        </TabsContent>

        <TabsContent value="teacher" className="space-y-4">
          {asTeacher.length === 0 ? (
            <EmptyState label="You have no booking requests yet. Create an offering so learners can find you." />
          ) : (
            asTeacher.map((b) => (
              <BookingCard key={b.id} booking={b} viewerId={authUser.id} />
            ))
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}
