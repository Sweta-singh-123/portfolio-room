package com.sweta.springride;

import java.util.ArrayList;
import java.util.List;

/** Records which layer handled the request and how long it took. The animation replays this. */
public class Trace {
    public static final String ATTR = "ride.trace";

    public record Step(String layer, String note, long ms) {}

    private final List<Step> steps = new ArrayList<>();
    private long last = System.nanoTime();

    public void add(String layer, String note) {
        long now = System.nanoTime();
        steps.add(new Step(layer, note, (now - last) / 1_000_000));
        last = now;
    }

    public List<Step> steps() { return steps; }
}
