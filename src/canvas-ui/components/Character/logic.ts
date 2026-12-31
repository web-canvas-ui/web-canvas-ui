import type { CharacterAnimation, CharacterHand } from './character';

export interface CharacterPlayback {
    action: string;
    elapsed: number;
    animationAction?: CharacterAnimation['action'];
    animationHand?: CharacterHand;
    animationTrigger?: string | number;
    animationElapsed: number;
    pendingSwing?: boolean;
    swingRate?: number;
    sinceSwingTrigger?: number;
    swingDuration?: number;
}

const SWING_RATE_DECAY_MS = 1000;
const NORMAL_TRIGGER_INTERVAL_MS = 450;

export function canBufferCharacterSwing(
    playback: CharacterPlayback,
    request: CharacterAnimation | undefined,
    duration: number,
): boolean {
    return (
        request !== undefined &&
        duration > 0 &&
        playback.animationAction === request.action &&
        playback.animationHand === (request.hand ?? 'right') &&
        playback.animationElapsed < duration
    );
}

export function syncCharacterAnimation(
    playback: CharacterPlayback,
    request: CharacterAnimation | undefined,
    duration: number,
): void {
    if (playback.swingDuration !== undefined && playback.swingDuration !== duration) {
        playback.animationElapsed =
            playback.animationElapsed >= playback.swingDuration
                ? duration
                : Math.min(playback.animationElapsed, duration);
        playback.pendingSwing = false;
        playback.swingRate = 1;
        playback.sinceSwingTrigger = undefined;
    }
    playback.swingDuration = duration;
    const hand = request ? (request.hand ?? 'right') : undefined;
    if (
        playback.animationAction === request?.action &&
        playback.animationHand === hand &&
        playback.animationTrigger === request?.trigger
    )
        return;

    const buffer = canBufferCharacterSwing(playback, request, duration);
    playback.animationAction = request?.action;
    playback.animationHand = hand;
    playback.animationTrigger = request?.trigger;
    if (buffer) {
        playback.pendingSwing = true;
        const interval = playback.sinceSwingTrigger;
        if (interval !== undefined)
            playback.swingRate = Math.max(
                1,
                Math.min(3, NORMAL_TRIGGER_INTERVAL_MS / Math.max(interval, 1)),
            );
        playback.sinceSwingTrigger = 0;
    } else {
        playback.animationElapsed = 0;
        playback.pendingSwing = false;
        playback.swingRate = 1;
        playback.sinceSwingTrigger = request && duration > 0 ? 0 : undefined;
    }
}

export function advanceCharacterSwing(
    playback: CharacterPlayback,
    duration: number,
    delta: number,
    speed: number,
): void {
    if (playback.animationAction === undefined || duration <= 0 || playback.animationElapsed >= duration) return;
    const rate = playback.swingRate ?? 1;
    const decay = Math.exp(-delta / SWING_RATE_DECAY_MS);
    const elapsed =
        playback.animationElapsed +
        speed * (delta + (rate - 1) * SWING_RATE_DECAY_MS * (1 - decay));
    playback.swingRate = 1 + (rate - 1) * decay;
    if (playback.sinceSwingTrigger !== undefined) playback.sinceSwingTrigger += delta;
    if (elapsed >= duration && playback.pendingSwing) {
        playback.animationElapsed = Math.min(duration, elapsed - duration);
        playback.pendingSwing = false;
    } else {
        playback.animationElapsed = Math.min(duration, elapsed);
    }
    if (playback.animationElapsed >= duration) {
        playback.swingRate = 1;
        playback.sinceSwingTrigger = undefined;
    }
}
