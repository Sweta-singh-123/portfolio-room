# Project plan

Goal: build projects that are mine, modern and useful, then show them in the portfolio room.
Rules: one-time spend only (no monthly costs), static hosting (GitHub + Vercel), push a real commit every day.

## Done
- **CodeReel** (`codereel/`): paste Java, watch it run line by line. Own interpreter in JavaScript, 19 tests.
- **Spring Ride** (`spring-ride/`): a ride booking travels through a real Spring Boot API on a Hyderabad map.
  - `api/`: Spring Boot 3, Java 21, filter, controller, service, JPA repository, 9 tests.
  - Page: Live mode replays the real server trace, Demo mode works offline, presentation mode for meetings.
- Room (`config.js`) now shows Spring Ride and CodeReel instead of the old placeholder projects.
- `MEETING.md`: 5-minute talk script.

## Next
- Decorate the room (objects that link to each project).
- Deploy to Vercel (Spring Ride runs in Demo mode there; Live mode needs the Java API locally).
- Optional: Hyderabad Trail, a 3D view for CodeReel, Postgres instead of H2.
