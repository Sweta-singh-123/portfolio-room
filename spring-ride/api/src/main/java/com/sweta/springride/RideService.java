package com.sweta.springride;

import java.util.List;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

/** Service layer: the business rules. Picks the closest free captain. */
@Service
public class RideService {
    private final CaptainRepository captains;
    private final long jamDelayMs;

    public RideService(CaptainRepository captains, @Value("${ride.jam-delay-ms}") long jamDelayMs) {
        this.captains = captains;
        this.jamDelayMs = jamDelayMs;
    }

    public RideResponse book(RideRequest req, boolean trafficJam, Trace trace) {
        trace.add("service", "Looking for a " + req.vehicleOrDefault().toLowerCase() + " captain near " + req.pickup());

        if (trafficJam) {                      // simulates a slow database query
            try { Thread.sleep(jamDelayMs); } catch (InterruptedException e) { Thread.currentThread().interrupt(); }
        }
        List<Captain> free = captains.findByAreaIgnoreCaseAndVehicleAndAvailableTrueOrderByEtaMinutesAsc(
                req.pickup(), req.vehicleOrDefault());
        trace.add("repository", "Query returned " + free.size() + " free captain(s)");

        if (free.isEmpty()) throw new NoCaptainException(req.pickup());

        Captain best = free.get(0);
        trace.add("database", "Captain " + best.getName() + " reserved");
        return new RideResponse(200, "Ride booked. Captain " + best.getName() + " is " + best.getEtaMinutes() + " min away.",
                best.getName(), best.getEtaMinutes(), trace.steps());
    }
}
