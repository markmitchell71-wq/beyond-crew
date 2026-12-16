# Beyond Crew

An invite-only trip planner for five friends. GitHub Pages serves the public app shell and public sailing information. Supabase holds the crew list, schedule overrides, photos, expenses, announcements, personal tasks and replies. Never commit private images, personal booking details, passwords or secret keys.

## Launch

1. Create a fresh Supabase project. In SQL Editor run setup.sql once. It creates the tables, membership and row policies, realtime publication entries and a private storage bucket. Use a dedicated project. Existing permissive storage policies can grant unintended access.
2. Under Authentication disable public signups. Enable email links. Configure a transactional SMTP provider for guest delivery. Use your exact final Pages URL with trailing slash as the Site URL and allowed redirect. Invite only authorized people from Authentication. Each person also needs a crew record. From SQL Editor replace the example UUID with the matching Authentication user ID. Set admin true only for the trip organizer.
   
       insert into public.crew(id,name,admin) values ('00000000-0000-0000-0000-000000000000','Organizer',true);

   Repeat with each invited user's ID, first name and false. To pause access while keeping history, set active to false on that person’s crew row in Supabase and revoke their Auth sessions. Previously downloaded copies remain on devices.
3. Copy this folder including .github to the root of a new GitHub repository. Under Settings → Pages choose GitHub Actions. In Actions repository variables add VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY from Supabase. Use the public sb_publishable_ key only. Push to main or run Publish Beyond Crew. Use a dedicated Pages origin if other apps under the same GitHub account are untrusted because browser storage is shared by origin.
4. Open the resulting URL, request an email link and open it on the same device. Upload the crew picture in Photos and choose Use as crew photo. Enter cabin and fare in Admin. The payment amount starts blank.
5. Test with a second invited account before sharing. Confirm crew can RSVP but cannot see Admin. Change a port time and verify it appears on both devices. On a personal phone, visit while online then reload offline to verify cached plans. The cache contains names, itinerary and announcements. Sign out to clear it. Photos and edits require internet. The preview has separate browser-only data and no access controls.

## Keep plans current

Use the pencil on each day for port changes. Use Things to do to copy ideas into your itinerary and customize the details. Changing time, location or booking links on an existing event retains its RSVPs. Only an organizer can change the official itinerary or post an announcement. Links open booking providers. No reservation is placed by adding a plan. Use the Board for outfit and excursion ideas. Updates shows current changes since the last press of Mark read on this browser. It is not a permanent audit log.

## Engineering

Use Node 24 and npm ci. npm test runs PostgreSQL policy tests with simulated auth and storage tables and checks expense rounding. npm run build creates the production static bundle and offline worker. npm run dev starts a local demonstration. Do not deploy the demo. Catalog content is in fun.tsx. Public defaults are in data.ts. The crew planner reads the latest 1,000 records, appropriate for one small trip. Change that query to pagination before larger reuse. The offline copy is read only and can be cleared by the browser. The current site does not import local preview edits.

## Excursions
Edit excursions.tsx to maintain prices and links. The three port selectors use February 16–18. Saved plans retain their original notes and links. No database changes are needed.

## Before sharing

- The production site shows the sailing name and dates before sign-in. Crew names and saved records require an active membership. Each person needs only a browser and the invited email inbox.
- Test using the organizer and one guest first. Use Share trip → Share website link. Never forward the personal email sign-in link. The separate text export includes selected trip details.
- Verify that a guest post survives a refresh on the organizer’s device. Check that a personal checklist change stays private and that removing access blocks new reads. Sign out on shared devices.
- Set up [outbound mail](https://supabase.com/docs/guides/auth/auth-smtp) before inviting guests. Check the [Pages deployment settings](https://docs.github.com/en/pages/getting-started-with-github-pages/using-custom-workflows-with-github-pages). Keep the preview HTML outside the repository.
