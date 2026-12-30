import { sceneNodesByType, type SceneNode } from '../scene';
import { CHARACTER_SWING_DURATION } from '../components/Character';
import type { CharacterAnimation } from '../components/Character';
import type { EngineState } from './state';

export function advanceCharacters(root: SceneNode, state: EngineState, deltaTime: number): void {
    for (const node of sceneNodesByType(root, 'character')) {
        const action = typeof node.props.action === 'string' ? node.props.action : 'idle';
        const request = node.props.animation as CharacterAnimation | undefined;
        const animationHand = request?.hand ?? 'right';
        let playback = state.characterAnimations.get(node);
        if (!playback) {
            playback = { action, elapsed: 0, animationElapsed: 0 };
            state.characterAnimations.set(node, playback);
        } else if (playback.action !== action) {
            playback.action = action;
            playback.elapsed = 0;
        }
        if (
            playback.animationName !== request?.name ||
            playback.animationHand !== (request ? animationHand : undefined) ||
            playback.animationTrigger !== request?.trigger
        ) {
            playback.animationName = request?.name;
            playback.animationHand = request ? animationHand : undefined;
            playback.animationTrigger = request?.trigger;
            playback.animationElapsed = 0;
        }
        if (node.props.visible !== false && node.props.paused !== true) {
            const speed = typeof node.props.speed === 'number' ? node.props.speed : 1;
            if (action === 'walk' || action === 'run')
                playback.elapsed = (playback.elapsed + deltaTime * speed) % (Math.PI * 1000);
            if (request?.name === 'swing' && playback.animationElapsed < CHARACTER_SWING_DURATION)
                playback.animationElapsed = Math.min(
                    CHARACTER_SWING_DURATION,
                    playback.animationElapsed + deltaTime * speed,
                );
        }
        node.setProps({
            _characterTime: playback.elapsed,
            _characterAnimationTime: playback.animationElapsed,
        });
    }
}
