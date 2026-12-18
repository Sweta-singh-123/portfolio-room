package com.sweta.springride;

import com.fasterxml.jackson.databind.ObjectMapper;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import java.io.IOException;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.Ordered;
import org.springframework.core.annotation.Order;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

/** Filter layer: the security guard. Rejects the request unless the OTP is right. */
@Component
@Order(Ordered.HIGHEST_PRECEDENCE + 10)
public class OtpFilter extends OncePerRequestFilter {
    private final String otp;
    private final ObjectMapper mapper;

    public OtpFilter(@Value("${ride.otp}") String otp, ObjectMapper mapper) {
        this.otp = otp; this.mapper = mapper;
    }

    @Override
    protected boolean shouldNotFilter(HttpServletRequest req) {
        return !req.getRequestURI().startsWith("/api/rides") || "OPTIONS".equals(req.getMethod());
    }

    @Override
    protected void doFilterInternal(HttpServletRequest req, HttpServletResponse res, FilterChain chain)
            throws ServletException, IOException {
        Trace trace = new Trace();
        req.setAttribute(Trace.ATTR, trace);
        if (!otp.equals(req.getHeader("X-OTP"))) {
            trace.add("filter", "OTP check failed");
            res.setStatus(401);
            res.setContentType(MediaType.APPLICATION_JSON_VALUE);
            mapper.writeValue(res.getWriter(),
                    new RideResponse(401, "Wrong OTP. The captain will not start the ride.", null, null, trace.steps()));
            return;
        }
        trace.add("filter", "OTP verified");
        chain.doFilter(req, res);
    }
}
