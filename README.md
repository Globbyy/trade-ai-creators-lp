# Trade AI – Creator referral funnel

Landing page for the creator referral funnel (from the consulting call with Alex Olim, 25.11).
Creators post a story with a link to this page; their followers apply to work with us.

Design copied from gettrade.ai (same tokens, Inter, logo, CTA, background).
It's a single static file, `index.html`. No build step: deploy it anywhere (Vercel, Netlify, Cloudflare Pages).

## Sections
1. Hero: offer, perks, CTA, featured video slot
2. How it works: 3 steps
3. Qualification form (`#apply`): 3 steps, with Alex's questions
4. Video testimonials wall: 12 slots, as social proof under the form

## Things to edit (all in `index.html`)
| What | Where |
|---|---|
| Video testimonials (10–15) | `TESTIMONIALS` list in the `<script>`: `video` = .mp4 URL (vertical 9:16), `poster`, `stat`, `quote` |
| Featured hero video | `data-video` / `data-poster` on `.hero-media .vslot` |
| Stats in the hero ($4,000 / 100K+ / 40+ creators) | Search for `EDIT:` comments |
| Where form answers go | `FORM_ENDPOINT` = Google Apps Script web app (set; setup in `apps-script/README.md`) |
| Use Tally/Typeform instead | Replace the contents of `<div id="form-slot">` with the embed |

## Referral links (one per creator)
`https://<domain>/?ref=sarah` silently fills in the
"Who sent you here?" field. `utm_*` params are also sent with each application (`source` field).
This lets you see how many applications each creator's story brings in, and pay them for it.

## Form fields (sent as JSON)
`first_name, email, whatsapp, location, social_link, paid_before, paid_before_details, ugc_before,
lifetime_views, started_posting, on_camera, current_job, career, videos_per_day, referred_by, source,
submitted_at, page`

## Applications → Google Sheet + alert
Answers go to the Google Sheet "Trade AI - Candidatures créateurs" through `apps-script/Code.gs`,
which also emails/Slacks the head of setting on every new applicant and tracks speed to lead.
Setup in `apps-script/README.md`.
