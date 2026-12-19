# UIU EEE QBank: project notes for Claude

## Commands
- `npm install`, `npm run dev`, `npm run build` (static export to `out/`), `npm run typecheck`

## Architecture
- Next.js App Router, TypeScript strict (no `any`), Tailwind, lucide-react, Zod. No other state or data libraries.
- Static export for GitHub Pages: no server code, no dynamic route segments. The course page is `/course?code=...`.
- `src/lib/store.ts` is the ONLY data layer (localStorage, SSR-safe: call it inside useEffect). Replace its function bodies with Supabase later without touching components. Save functions return false when storage fails.
- `src/lib/schemas.ts` (Zod) validates admin input and stored data. `src/types/index.ts` holds the shared types.
- `src/lib/importance.ts`: importance score derives from repetition count (count x 30, max 100).
- Routes: `/` browse, `/course` papers, `/exam` timed exam, `/admin` passcode-gated management.

## Rules
- No student login, signup or public upload. Uploads only in `/admin`.
- EEE department only. Mobile-first, 44px touch targets, respect reduced motion.
- The admin passcode is a convenience gate, not security. Real protection needs Supabase Auth and row-level security.
