# Spring Ride

A ride booking travels through a Spring Boot app, stop by stop, on a map of Hyderabad.
Each stop is a real Spring layer, and the real code for it appears as the ride passes.

| Ride step | Spring layer |
|---|---|
| Tap **Book** | HTTP request (`POST /rides`) |
| OTP check | `OncePerRequestFilter` |
| Dispatch | `@RestController` |
| Captain matching | `@Service` |
| Map lookup | JPA repository |
| Destination | Database |

Then break it and see what happens:

- **Wrong OTP**: the filter rejects the request (401), later layers never run.
- **No captain nearby**: the service throws and Spring returns 404.
- **Traffic jam**: a slow query makes every layer wait.

## Status

Preview. The animation is working. Next: a real Spring Boot ride-booking API with tests,
so the animation runs on code that has actually been executed.

## Run

Static page, no build step:

    python3 -m http.server 8000     # from the repo root
    open http://localhost:8000/spring-ride/
