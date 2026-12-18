package com.sweta.springride;

import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

/** Repository layer: talks to the database. */
public interface CaptainRepository extends JpaRepository<Captain, Long> {
    List<Captain> findByAreaIgnoreCaseAndVehicleAndAvailableTrueOrderByEtaMinutesAsc(String area, String vehicle);
}
