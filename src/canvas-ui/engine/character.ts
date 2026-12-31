import { sceneNodesByType, type SceneNode } from '../scene';
import { characterAnimationDuration } from '../components/Character';
import { advanceCharacterSwing, syncCharacterAnimation } from '../components/Character/logic';
import type {
    CharacterAnimation,
    CharacterWeapons,
} from '../components/Character';
import type { EngineState } from './state';

export function advanceCharacters(root: SceneNode, state: EngineState, deltaTime: number): void {
    for (const node of sceneNodesByType(root, 'character')) {
        const action = typeof node.props.action === 'string' ? node.props.action : 'idle';
        const request = node.props.animation as CharacterAnimation | undefined;
        const weapons = node.props.weapons as CharacterWeapons | undefined;
        const duration = characterAnimationDuration(weapons, request);
        let playback = state.characterAnimations.get(node);
        if (!playback) {
            playback = { action, elapsed: 0, animationElapsed: 0 };
            state.characterAnimations.set(node, playback);
        } else if (playback.action !== action) {
            playback.action = action;
            playback.elapsed = 0;
        }
        syncCharacterAnimation(playback, request, duration);
        if (node.props.visible !== false && node.props.paused !== true) {
            const speed = typeof node.props.speed === 'number' ? node.props.speed : 1;
            if (action === 'walk' || action === 'run')
                playback.elapsed = (playback.elapsed + deltaTime * speed) % (Math.PI * 1000);
            advanceCharacterSwing(playback, duration, deltaTime, speed);
        }
        node.setProps({
            _characterTime: playback.elapsed,
            _characterAnimationTime: playback.animationElapsed,
        });
    }
}
