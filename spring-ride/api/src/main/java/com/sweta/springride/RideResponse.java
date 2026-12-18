package com.sweta.springride;

import java.util.List;

public record RideResponse(int status, String message, String captain, Integer etaMinutes,
                           List<Trace.Step> trace) {}
