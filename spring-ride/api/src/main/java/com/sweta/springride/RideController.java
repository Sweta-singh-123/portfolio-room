package com.sweta.springride;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import java.util.List;
import org.springframework.web.bind.annotation.*;

/** Controller layer: receives the HTTP request and hands it to the service. */
@RestController
@RequestMapping("/api")
public class RideController {
    private final RideService service;
    private final CaptainRepository captains;
    public RideController(RideService service, CaptainRepository captains) { this.service = service; this.captains = captains; }

    @PostMapping("/rides")
    public RideResponse book(@Valid @RequestBody RideRequest body,
                             @RequestHeader(value = "X-Traffic", required = false) String traffic,
                             HttpServletRequest request) {
        Trace trace = (Trace) request.getAttribute(Trace.ATTR);
        trace.add("controller", "POST /api/rides received");
        return service.book(body, "jam".equalsIgnoreCase(traffic), trace);
    }

    /** Lists every captain, so you can see who is free. No OTP needed. */
    @GetMapping("/captains")
    public List<Captain> captains() { return captains.findAll(); }

    @GetMapping("/health")
    public String health() { return "ok"; }
}
