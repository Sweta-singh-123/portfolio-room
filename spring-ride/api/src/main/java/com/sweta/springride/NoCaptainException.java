package com.sweta.springride;

public class NoCaptainException extends RuntimeException {
    public NoCaptainException(String area) {
        super("No captain is free near " + area + " right now.");
    }
}
