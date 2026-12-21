# Spring Ride

**A ride booking travels through a real Spring Boot app, and you watch it happen on a Hyderabad map.**

Booking an auto or bike taxi is the same journey as an HTTP request in Spring Boot:

| On the road | In Spring Boot | Real file |
|---|---|---|
| Gachibowli, OTP check | `OncePerRequestFilter` | `OtpFilter.java` |
| Hitech City, dispatch | `@RestController` | `RideController.java` |
| Jubilee Hills, captain matching | `@Service` | `RideService.java` |
| Banjara Hills, map lookup | Spring Data JPA repository | `CaptainRepository.java` |
| Charminar | Database (H2) | `DataSeeder.java` |

## Two parts

1. **`api/`** is a real Spring Boot 3 (Java 21) ride-booking API with 9 automated tests.
   Every response includes a `trace` of the layers it passed through and how long each took.
2. **`index.html`** is the animation. In **Live** mode, *Book ride* sends a real HTTP call to the API
   and replays the real trace. Without the API it falls back to **Demo** mode.

## Run it

```bash
# terminal 1: the API
cd spring-ride/api
mvn spring-boot:run          # http://localhost:8080

# terminal 2: the page (from the portfolio-room folder)
python3 -m http.server 8000  # open http://localhost:8000/spring-ride/
```

Run the tests: `cd spring-ride/api && mvn test`

## Scenarios (all real requests in Live mode)

- **Happy ride**: 200, nearest free captain (busy captains are skipped).
- **Wrong OTP**: the filter answers 401 and the controller never runs.
- **No captain nearby** (pickup Miyapur): repository finds nobody, the service throws `NoCaptainException`, Spring answers 404.
- **Traffic jam**: header `X-Traffic: jam` makes the query take 3.2 s, and you see which layer waited.

## For the meeting

Press **P** (or *Present*) for big text and full screen. **Space** books a ride, **1-4** pick a scenario.
