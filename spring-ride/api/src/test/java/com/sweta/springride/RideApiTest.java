package com.sweta.springride;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;

@SpringBootTest(properties = "ride.jam-delay-ms=300")
@AutoConfigureMockMvc
class RideApiTest {
    @Autowired MockMvc mvc;

    private ResultActions book(String otp, String pickup, String vehicle, String traffic) throws Exception {
        var req = post("/api/rides").contentType(MediaType.APPLICATION_JSON)
                .content("{\"pickup\":\"" + pickup + "\",\"drop\":\"Charminar\",\"vehicle\":\"" + vehicle + "\"}");
        if (otp != null) req.header("X-OTP", otp);
        if (traffic != null) req.header("X-Traffic", traffic);
        return mvc.perform(req);
    }

    @Test void happyRideReturns200AndNearestCaptain() throws Exception {
        book("4821", "Gachibowli", "BIKE", null)
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.captain").value("Ravi"))      // Imran is closer but busy
            .andExpect(jsonPath("$.etaMinutes").value(4))
            .andExpect(jsonPath("$.trace[0].layer").value("filter"))
            .andExpect(jsonPath("$.trace[1].layer").value("controller"))
            .andExpect(jsonPath("$.trace[2].layer").value("service"))
            .andExpect(jsonPath("$.trace[3].layer").value("repository"))
            .andExpect(jsonPath("$.trace[4].layer").value("database"));
    }

    @Test void autoIsChosenWhenAskedFor() throws Exception {
        book("4821", "Madhapur", "AUTO", null)
            .andExpect(status().isOk()).andExpect(jsonPath("$.captain").value("Venkat"));
    }

    @Test void wrongOtpIsRejectedByTheFilter() throws Exception {
        book("0000", "Gachibowli", "BIKE", null)
            .andExpect(status().isUnauthorized())
            .andExpect(jsonPath("$.trace.length()").value(1))
            .andExpect(jsonPath("$.trace[0].layer").value("filter"));
    }

    @Test void missingOtpIsRejected() throws Exception {
        book(null, "Gachibowli", "BIKE", null).andExpect(status().isUnauthorized());
    }

    @Test void noCaptainGives404() throws Exception {
        book("4821", "Miyapur", "BIKE", null)
            .andExpect(status().isNotFound())
            .andExpect(jsonPath("$.message").value("No captain is free near Miyapur right now."));
    }

    @Test void blankPickupGives400() throws Exception {
        book("4821", "", "BIKE", null).andExpect(status().isBadRequest());
    }

    @Test void trafficJamMakesTheServiceSlow() throws Exception {
        long t0 = System.currentTimeMillis();
        book("4821", "Gachibowli", "BIKE", "jam").andExpect(status().isOk());
        long took = System.currentTimeMillis() - t0;
        org.junit.jupiter.api.Assertions.assertTrue(took >= 300, "expected a slow request, took " + took + "ms");
    }

    @Test void healthEndpointNeedsNoOtp() throws Exception {
        mvc.perform(org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get("/api/health"))
            .andExpect(status().isOk());
    }

    @Test void captainListShowsSeededCaptains() throws Exception {
        mvc.perform(org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get("/api/captains"))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.length()").value(6))
            .andExpect(jsonPath("$[0].name").value("Ravi"));
    }
}
