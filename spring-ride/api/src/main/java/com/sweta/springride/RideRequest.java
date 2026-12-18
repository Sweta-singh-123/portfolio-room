package com.sweta.springride;

import jakarta.validation.constraints.NotBlank;

public record RideRequest(@NotBlank String pickup, @NotBlank String drop, String vehicle) {
    public String vehicleOrDefault() {
        return vehicle == null || vehicle.isBlank() ? "BIKE" : vehicle.toUpperCase();
    }
}
