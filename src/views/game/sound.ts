// ---------------------------------------------------------------
// Copyright (c) Hassan Habib All rights reserved.
// Licensed under the The Standard Software License (TSSL)
// ---------------------------------------------------------------

// Synthesized cues, so the Studio ships no audio files: a thud when a building lands, a ratchet
// while it rises, a two-note call when it comes online, a falling
// tone when one is scrapped, a chime for an objective and a chord for a new tier.
export type Cue = "build" | "construct" | "online" | "scrap" | "objective" | "tier" | "refused" | "click" | "lift" | "snap";

let context: AudioContext | null = null;
let muted = (() => {
    try {
        return localStorage.getItem("studio.muted") === "1";
    } catch {
        return false;
    }
})();

export const isMuted = () => muted;

export function setMuted(value: boolean): void {
    muted = value;

    try {
        localStorage.setItem("studio.muted", value ? "1" : "0");
    } catch {
        // A blocked storage only forgets the choice.
    }
}

function tone(at: number, frequency: number, duration: number, type: OscillatorType, gain: number, slideTo?: number): void {
    const audio = context!;
    const oscillator = audio.createOscillator();
    const envelope = audio.createGain();
    oscillator.type = type;
    oscillator.frequency.setValueAtTime(frequency, at);

    if (slideTo) {
        oscillator.frequency.exponentialRampToValueAtTime(slideTo, at + duration);
    }

    envelope.gain.setValueAtTime(0.0001, at);
    envelope.gain.exponentialRampToValueAtTime(gain, at + 0.012);
    envelope.gain.exponentialRampToValueAtTime(0.0001, at + duration);
    oscillator.connect(envelope).connect(audio.destination);
    oscillator.start(at);
    oscillator.stop(at + duration + 0.02);
}

export function play(cue: Cue): void {
    if (muted || typeof window === "undefined") {
        return;
    }

    try {
        context ??= new AudioContext();

        if (context.state === "suspended") {
            void context.resume();
        }

        const now = context.currentTime;

        switch (cue) {
            case "build":
                tone(now, 140, 0.25, "sine", 0.35, 60);
                tone(now + 0.04, 660, 0.18, "triangle", 0.08, 990);
                break;
            case "construct":
                for (let index = 0; index < 14; index++) {
                    tone(now + 0.25 + index * 0.1, 220 + index * 28, 0.05, "square", 0.022);
                }

                break;
            case "online":
                tone(now, 523, 0.16, "triangle", 0.08);
                tone(now + 0.11, 784, 0.32, "triangle", 0.09);
                tone(now, 90, 0.3, "sine", 0.25, 50);
                break;
            case "scrap":
                tone(now, 420, 0.35, "sawtooth", 0.06, 90);
                break;
            case "objective":
                [784, 1047, 1319].forEach((frequency, index) => tone(now + index * 0.08, frequency, 0.35, "triangle", 0.09));
                break;
            case "tier":
                [392, 494, 587, 784].forEach(frequency => tone(now, frequency, 1.4, "triangle", 0.07));
                [784, 988, 1175].forEach((frequency, index) => tone(now + 0.25 + index * 0.1, frequency, 0.9, "sine", 0.06));
                break;
            case "refused":
                tone(now, 160, 0.3, "square", 0.05, 110);
                break;
            case "lift":
                tone(now, 300, 0.12, "sine", 0.12, 520);
                break;
            case "snap":
                tone(now, 1200, 0.04, "square", 0.03);
                tone(now + 0.03, 1800, 0.06, "triangle", 0.05);
                break;
            case "click":
                tone(now, 900, 0.05, "square", 0.025);
                break;
        }
    } catch {
        // No audio device: the Studio is silent.
    }
}
