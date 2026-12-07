package com.galaxydefender;

import javax.sound.sampled.AudioFormat;
import javax.sound.sampled.AudioInputStream;
import javax.sound.sampled.AudioSystem;
import javax.sound.sampled.Clip;
import javax.sound.sampled.DataLine;
import javax.sound.sampled.FloatControl;
import java.io.ByteArrayInputStream;
import java.io.File;
import java.util.HashMap;

/**
 * Manages sound effects and background music using the Java Sound API.
 * Attempts to load external WAV files from resources/sounds/ first,
 * and falls back to synthesized PCM audio clips if WAV files are absent.
 */
public class SoundManager {
    private static final float SAMPLE_RATE = 22050f;
    private final HashMap<String, byte[]> soundBuffers = new HashMap<>();
    private final AudioFormat format = new AudioFormat(SAMPLE_RATE, 16, 1, true, false);
    private Clip bgmClip;
    private boolean muted = false;

    public SoundManager() {
        soundBuffers.put("shoot", loadOrSynth("resources/sounds/shoot.wav", 880, 320, 0.09, 0.22));
        soundBuffers.put("explosion", loadOrSynthNoise("resources/sounds/explosion.wav", 0.26, 0.35));
        soundBuffers.put("powerup", loadOrSynth("resources/sounds/powerup.wav", 440, 990, 0.22, 0.28));
        soundBuffers.put("coin", loadOrSynth("resources/sounds/coin.wav", 988, 1319, 0.12, 0.24));
        soundBuffers.put("hit", loadOrSynth("resources/sounds/hit.wav", 240, 110, 0.14, 0.32));
        initBackgroundMusic("resources/sounds/bgm.wav");
    }

    private byte[] loadOrSynth(String path, double startFreq, double endFreq, double durationSec, double volume) {
        byte[] external = tryLoadWavBytes(path);
        if (external != null) {
            return external;
        }
        return synthesizeSweep(startFreq, endFreq, durationSec, volume);
    }

    private byte[] loadOrSynthNoise(String path, double durationSec, double volume) {
        byte[] external = tryLoadWavBytes(path);
        if (external != null) {
            return external;
        }
        int samples = (int) (SAMPLE_RATE * durationSec);
        byte[] pcm = new byte[samples * 2];
        double seed = 0.5;
        for (int i = 0; i < samples; i++) {
            double env = 1.0 - (double) i / samples;
            seed = (seed * 9301 + 49297) % 233280;
            double noise = (seed / 233280.0) * 2.0 - 1.0;
            short sample = (short) (noise * env * env * volume * Short.MAX_VALUE);
            pcm[i * 2] = (byte) (sample & 0xFF);
            pcm[i * 2 + 1] = (byte) ((sample >> 8) & 0xFF);
        }
        return pcm;
    }

    private byte[] synthesizeSweep(double startFreq, double endFreq, double durationSec, double volume) {
        int samples = (int) (SAMPLE_RATE * durationSec);
        byte[] pcm = new byte[samples * 2];
        double phase = 0.0;
        for (int i = 0; i < samples; i++) {
            double t = (double) i / samples;
            double freq = startFreq + (endFreq - startFreq) * t;
            double env = 1.0 - t;
            phase += 2.0 * Math.PI * freq / SAMPLE_RATE;
            double wave = Math.sin(phase) * 0.7 + Math.signum(Math.sin(phase)) * 0.3;
            short sample = (short) (wave * env * volume * Short.MAX_VALUE);
            pcm[i * 2] = (byte) (sample & 0xFF);
            pcm[i * 2 + 1] = (byte) ((sample >> 8) & 0xFF);
        }
        return pcm;
    }

    private byte[] tryLoadWavBytes(String path) {
        File f = new File(path);
        if (!f.exists()) {
            return null;
        }
        try (AudioInputStream ais = AudioSystem.getAudioInputStream(f);
             AudioInputStream converted = AudioSystem.getAudioInputStream(format, ais)) {
            return converted.readAllBytes();
        } catch (Exception ignored) {
            return null;
        }
    }

    private void initBackgroundMusic(String path) {
        try {
            byte[] external = tryLoadWavBytes(path);
            byte[] bgmData = external != null ? external : synthesizeAmbientLoop();
            DataLine.Info info = new DataLine.Info(Clip.class, format);
            bgmClip = (Clip) AudioSystem.getLine(info);
            try (AudioInputStream ais = new AudioInputStream(new ByteArrayInputStream(bgmData), format, bgmData.length / 2)) {
                bgmClip.open(ais);
            }
            if (bgmClip.isControlSupported(FloatControl.Type.MASTER_GAIN)) {
                FloatControl gain = (FloatControl) bgmClip.getControl(FloatControl.Type.MASTER_GAIN);
                gain.setValue(-14.0f);
            }
        } catch (Exception ignored) {
            bgmClip = null;
        }
    }

    private byte[] synthesizeAmbientLoop() {
        double[] notes = {130.81, 164.81, 196.00, 246.94, 196.00, 164.81, 146.83, 196.00};
        double noteDur = 0.35;
        int noteSamples = (int) (SAMPLE_RATE * noteDur);
        byte[] pcm = new byte[notes.length * noteSamples * 2];

        for (int n = 0; n < notes.length; n++) {
            double freq = notes[n];
            for (int i = 0; i < noteSamples; i++) {
                double t = (double) i / noteSamples;
                double env = Math.sin(Math.PI * t);
                double sampleVal = Math.sin(2.0 * Math.PI * freq * (i / SAMPLE_RATE)) * 0.55
                        + Math.sin(2.0 * Math.PI * (freq * 2.0) * (i / SAMPLE_RATE)) * 0.25;
                short s = (short) (sampleVal * env * 0.16 * Short.MAX_VALUE);
                int idx = (n * noteSamples + i) * 2;
                pcm[idx] = (byte) (s & 0xFF);
                pcm[idx + 1] = (byte) ((s >> 8) & 0xFF);
            }
        }
        return pcm;
    }

    private void playBuffer(String key) {
        if (muted) return;
        byte[] pcm = soundBuffers.get(key);
        if (pcm == null) return;
        try {
            DataLine.Info info = new DataLine.Info(Clip.class, format);
            Clip clip = (Clip) AudioSystem.getLine(info);
            try (AudioInputStream ais = new AudioInputStream(new ByteArrayInputStream(pcm), format, pcm.length / 2)) {
                clip.open(ais);
            }
            clip.addLineListener(event -> {
                if (event.getType() == javax.sound.sampled.LineEvent.Type.STOP) {
                    clip.close();
                }
            });
            clip.start();
        } catch (Exception ignored) {
            // Audio device unavailable in headless environments
        }
    }

    public void playShoot() { playBuffer("shoot"); }
    public void playExplosion() { playBuffer("explosion"); }
    public void playPowerUp() { playBuffer("powerup"); }
    public void playCoin() { playBuffer("coin"); }
    public void playHit() { playBuffer("hit"); }

    public void startBackgroundMusic() {
        if (bgmClip != null && !muted && !bgmClip.isRunning()) {
            bgmClip.setFramePosition(0);
            bgmClip.loop(Clip.LOOP_CONTINUOUSLY);
        }
    }

    public void stopBackgroundMusic() {
        if (bgmClip != null && bgmClip.isRunning()) {
            bgmClip.stop();
        }
    }

    public void setMuted(boolean muted) {
        this.muted = muted;
        if (muted) {
            stopBackgroundMusic();
        } else {
            startBackgroundMusic();
        }
    }

    public boolean isMuted() {
        return muted;
    }

    public void dispose() {
        if (bgmClip != null) {
            bgmClip.stop();
            bgmClip.close();
        }
    }
}
