package com.sweta.springride;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import org.springframework.web.bind.annotation.*;

/** Controller layer: receives the HTTP request and hands it to the service. */
@RestController
@RequestMapping("/api")
public class RideController {
    private final RideService service;
    public RideController(RideService service) { this.service = service; }

    @PostMapping("/rides")
    public RideResponse book(@Valid @RequestBody RideRequest body,
                             @RequestHeader(value = "X-Traffic", required = false) String traffic,
                             HttpServletRequest request) {
        Trace trace = (Trace) request.getAttribute(Trace.ATTR);
        trace.add("controller", "POST /api/rides received");
        return service.book(body, "jam".equalsIgnoreCase(traffic), trace);
    }

    @GetMapping("/health")
    public String health() { return "ok"; }
}
