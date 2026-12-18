# Spring Ride: 5-minute meeting script

**Setup (before the meeting):** `cd spring-ride/api && mvn spring-boot:run`, serve the folder on port 8000 (`python3 -m http.server 8000`), open `http://localhost:8000/spring-ride/`, press `P`.

1. **Hook (20s)**: "Every time you book an auto, a request travels through layers. I built a Spring Boot app that shows that journey."
2. **Happy ride (60s)**: press `Space`. Walk the road: filter (OTP), controller, service, repository, database. Point at the real code on the right.
3. **Wrong OTP (45s)**: press `2`, `Space`. "The filter stops it. The controller never runs. That is what filters are for."
4. **No captain (45s)**: press `3`, `Space`. "Repository finds nobody, service throws, Spring turns it into a 404."
5. **Traffic jam (60s)**: press `4`, `Space`. "One slow query makes every layer wait. The per-layer timings show where the time went." This is the debugging story.
6. **Close (30s)**: "It is a real API with 8 automated tests, and the animation shows what the server actually did. The same idea works for any request in our services."

Likely questions: *Is it real?* Yes, `mvn test` runs the tests. *Why H2?* Keeps it zero-setup; swapping to Postgres is a config change.
