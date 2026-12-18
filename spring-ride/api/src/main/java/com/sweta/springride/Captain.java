package com.sweta.springride;

import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.Id;

@Entity
public class Captain {
    @Id @GeneratedValue
    private Long id;
    private String name;
    private String area;
    private String vehicle;      // AUTO or BIKE
    private boolean available;
    private int etaMinutes;

    protected Captain() {}

    public Captain(String name, String area, String vehicle, boolean available, int etaMinutes) {
        this.name = name; this.area = area; this.vehicle = vehicle;
        this.available = available; this.etaMinutes = etaMinutes;
    }

    public Long getId() { return id; }
    public String getName() { return name; }
    public String getArea() { return area; }
    public String getVehicle() { return vehicle; }
    public boolean isAvailable() { return available; }
    public int getEtaMinutes() { return etaMinutes; }
}
