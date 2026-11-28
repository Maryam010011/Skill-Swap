# SkillSwap — Project Context

You are a senior full-stack engineer. We are building SkillSwap, a production-ready web app, step by step. Do ONLY the current step, then stop and summarise what you did. Never build ahead.

## PRODUCT
SkillSwap is a time bank for skills for young people. Users register, teach skills to earn credits, and spend credits to learn other skills from other users. Example: someone who teaches coding earns credits and spends them to learn crochet or drawing. It is a student-led social-impact project (Millennium Fellowship), so it must be free to use, simple, safe and trustworthy.

## HARD CONSTRAINTS
- Total cost must be 0 dollars. Use only free tiers.
- Keep it simple and easy to maintain. No microservices, no extra queues, no paid APIs, no complex abstractions.
- Nothing hardcoded. Every list, number and rule shown in the UI comes from the database or from the `app_settings` table. The only static content is UI text.
- Production quality: real auth, input validation, error and loading states, empty states, responsive layout, accessible forms, no console errors.
- The app must build and deploy on Vercel without changes.

## STACK
- Next.js (latest stable, App Router) with TypeScript, deployed on Vercel.
- Tailwind CSS and shadcn/ui, `lucide-react` icons.
- Supabase: Postgres, Auth (email + password), Row Level Security, Realtime, Storage. Use the `@supabase/ssr` package for cookie-based sessions in server components, route handlers and middleware.
- Zod for validation, `react-hook-form` for forms.
- Video calls: a Jitsi Meet room link opened in a new tab (no API key, no embedding). Chat: Supabase Realtime. Files: Supabase Storage.

## PEOPLE AND PRIVACY (multi-tenancy = every user is isolated)
- Roles: `user` and `admin`. There is exactly ONE admin (the founder). The admin account is created only by a local CLI script, never through signup. A signup can never produce an admin.
- Public data (anyone can read): username, full name, bio, avatar, skills taught and wanted, offerings, average rating and review count.
- Private data (only the owner and the admin can read): phone or contact details, credit ledger, bookings, chat messages, shared files.
- Users must never see each other's private data. Enforce this with Row Level Security in Postgres, not only in the UI.
- Credits can only be changed by SQL functions (`security definer`). Clients can never insert, update or delete ledger rows directly.

## CREDIT RULES (all numbers live in `app_settings`, not in code)
- Each user gets a welcome bonus on signup.
- Daily top-up: once per day, on first visit, the user receives `daily_bonus` credits, but never above `daily_cap` total. Earned credits never expire.
- A session costs `session_cost` credits (default 1 credit for about 1 hour).
- Escrow: the learner's credit is held when they request a booking. It is paid to the teacher only after BOTH people confirm the session happened. If the booking is declined or cancelled, the learner is refunded.
- Balance = sum of the user's ledger rows. Never store a balance column.

## SESSION FLOW
Teacher posts an offering -> learner requests a booking (credit held) -> teacher accepts and the system creates a private Jitsi room name -> both use the Session Room (chat, Join call button, file sharing) -> both press Mark as completed -> credit released to the teacher -> both can leave a 1 to 5 rating.

## DESIGN SYSTEM
Formal, calm and welcoming. Use these colour tokens as CSS variables mapped into Tailwind and shadcn:
- background: `#D3F2E9` (mint)
- surface (cards, forms, chat): `#FFFFFF`
- primary: `#0A7B79` (teal) for buttons, links, active nav
- muted: `#7CA8A1` (sage) for borders, icons, disabled
- foreground text: `#0B3B3A` (deep green)
- highlight: `#F4A363` (orange) for credit balance and badges
- destructive: `#DB767D` (coral) for errors, cancel, warnings

Rules: white text on primary only. Orange, coral and sage are used for fills, borders and icons, never as text colour on light backgrounds; put deep green text on top of them. Headings use a serif font (`Fraunces`), body uses `Inter`, both from `next/font`. Rounded cards (`12px`), soft shadows, and primary buttons get a small solid offset shadow in a darker teal. Do not copy any other brand's logo or illustrations; draw simple original shapes if a decoration is needed.

## WORKING RULES
1. Before coding each step, give a short plan (files you will create or change).
2. After coding, run lint, type-check and build, and fix every error.
3. Keep code readable: small components, clear names, comments only where logic is non-obvious.
4. Never invent API keys. Read secrets only from environment variables and tell the user exactly which ones to set.
5. Never put the service role key in client code or in Vercel. It is used only by local scripts.
6. End every step with: what changed, how to test it, and anything the user must do manually.
