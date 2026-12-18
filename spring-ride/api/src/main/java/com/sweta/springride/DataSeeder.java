package com.sweta.springride;

import org.springframework.boot.CommandLineRunner;
import org.springframework.stereotype.Component;

/** Puts a few captains into the in-memory database at start-up. */
@Component
public class DataSeeder implements CommandLineRunner {
    private final CaptainRepository repo;
    public DataSeeder(CaptainRepository repo) { this.repo = repo; }

    @Override
    public void run(String... args) {
        repo.save(new Captain("Ravi", "Gachibowli", "BIKE", true, 4));
        repo.save(new Captain("Imran", "Gachibowli", "BIKE", false, 2));
        repo.save(new Captain("Suresh", "Gachibowli", "AUTO", true, 6));
        repo.save(new Captain("Lakshmi", "Madhapur", "BIKE", true, 5));
        repo.save(new Captain("Venkat", "Madhapur", "AUTO", true, 3));
        repo.save(new Captain("Anil", "Kondapur", "BIKE", true, 7));
        // nobody is seeded for Miyapur, so a booking from there finds no captain
    }
}
