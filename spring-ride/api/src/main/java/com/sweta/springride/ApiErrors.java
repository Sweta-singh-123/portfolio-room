package com.sweta.springride;

import jakarta.servlet.http.HttpServletRequest;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;

/** Turns exceptions into clean JSON answers. */
@RestControllerAdvice
public class ApiErrors {
    private Trace trace(HttpServletRequest r) {
        Trace t = (Trace) r.getAttribute(Trace.ATTR);
        return t == null ? new Trace() : t;
    }

    @ExceptionHandler(NoCaptainException.class)
    public ResponseEntity<RideResponse> noCaptain(NoCaptainException e, HttpServletRequest r) {
        Trace t = trace(r);
        t.add("service", "No captain found, throwing 404");
        return ResponseEntity.status(HttpStatus.NOT_FOUND)
                .body(new RideResponse(404, e.getMessage(), null, null, t.steps()));
    }

    @ExceptionHandler(MethodArgumentNotValidException.class)
    public ResponseEntity<RideResponse> invalid(MethodArgumentNotValidException e, HttpServletRequest r) {
        return ResponseEntity.badRequest()
                .body(new RideResponse(400, "Pickup and drop are required.", null, null, trace(r).steps()));
    }
}
