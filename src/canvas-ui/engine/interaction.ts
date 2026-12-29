import { sceneNodesByType, type SceneNode } from '../scene';
import { stepGlassHover } from '../glass-components/spring';
import type { CanvasEventTarget, CanvasPointerEvent, CanvasWheelEvent } from '../types';
import type { CustomDrawClickEvent } from '../components/CustomDraw';
import { number, measureTextWidth } from '../components/draw-utils';
import { toggleSwitch } from '../components/Switch';
import { activateButton, setButtonPressed } from '../components/Button';
import {
    isButtonKind,
    isSliderKind,
    isSwitchKind,
    isRadioKind,
    isCheckboxKind,
} from '../components/shared';
import { glassSliderThumbContains } from '../glass-components/GlassSlider';
import { closeAlert } from '../components/Alert';
import {
    choiceAt,
    choiceIndexAt,
    checkboxSelection,
    choiceOptions,
    radioSelection,
} from '../components/ChoiceGroup';
import { glassTabAt, glassTabsSize, selectGlassTab } from '../glass-components/GlassTabs';
import { tabKeyAt } from '../components/Tabs';
import { clearDropdown, dropdownMetrics, selectDropdownOption } from '../components/Dropdown';
import { sliderValueAt } from '../components/Slider';
import { tableCellHeight } from '../components/Table';
import { chooseUploadFiles, removeUploadFile, uploadRowAt } from './uploads';
import { toggleCollapseKeys } from '../components/Collapse';
import {
    menuItemAt,
    menuMetrics,
    menuScrollbarMetrics,
    toggleMenuKeys,
} from '../components/Menu/logic';
import type { MenuDrawProps, MenuItemData } from '../components/Menu';
import {
    formatVideoTime,
    seekVideoTime,
    toggleVideoPlayback,
    videoControlsLayout,
    videoControlsRegion,
    videoSeekRatio,
    VIDEO_CONTROLS_FONT,
    type VideoControlsLayout,
} from '../components/Video';
import { controlSize, eventTarget, setTreeVisibility } from './nodes';
import { nodeTransform } from './transform';
import { gridScrollbarMetrics } from './vnodes';
import {
    canvasPoint,
    findCarouselControlHit,
    findGridScrollbarHit,
    findHit,
    popupLayer,
    localPoint,
} from './hit-test';
import { emitCanvasViewPointerEvent, emitPointerEvent } from './events';
import { changeCarousel } from './carousel';
import { updateTextControlVisibility } from './text-controls';
import { activeCollapseKeys, layoutCollapseNodes } from './layout';
import { enterVideoFullscreen } from './videos';
import type { EngineCore, EngineState } from './state';

/**
 * Turns raw pointer/wheel events into state mutations on the scene graph: routes a
 * press to the correct component, drives sliders, buttons, tabs, collapses, dropdowns,
 * dialogs and grid scrolling, and emits the public event stream.
 */

export function pointerDown(core: EngineCore, state: EngineState, event: CanvasPointerEvent): void {
    const directHit = findHit(core, event.currentTarget, event.clientX, event.clientY);
    const carouselControl = findCarouselControlHit(
        core,
        event.currentTarget,
        event.clientX,
        event.clientY,
    );
    const scrollbar = findGridScrollbarHit(core, event.currentTarget, event.clientX, event.clientY);
    const requestedSpecial = carouselControl?.node ?? scrollbar?.node;
    const specialNode =
        directHit && requestedSpecial && popupLayer(directHit.node) > popupLayer(requestedSpecial)
            ? undefined
            : requestedSpecial;
    const specialPoint = specialNode
        ? localPoint(core, event.currentTarget, event.clientX, event.clientY, specialNode)
        : null;
    const hit = specialNode
        ? { node: specialNode, x: specialPoint?.x ?? 0, y: specialPoint?.y ?? 0 }
        : directHit;
    const point = canvasPoint(core, event.currentTarget, event.clientX, event.clientY);
    if (point) {
        state.pointerSequences.set(event.pointerId, {
            target: hit?.node ?? null,
            x: point.x,
            y: point.y,
            eligible: hit?.node.props.disabled !== true,
        });
        emitPointerEvent(core, 'pointerdown', event, hit, point);
        if (hit?.node.type === 'canvasView') {
            emitCanvasViewPointerEvent('pointerdown', hit.node, hit.x, hit.y, event);
        }
    }
    if (event.pointerType === 'touch') {
        const target =
            hit?.node.type === 'video' &&
            hit.node.props.controls === true &&
            hit.node.props.controlsOnHover === true &&
            !hit.node.props.disabled
                ? hit.node
                : null;
        if (target !== state.hoveredVideo) {
            setHoveredVideo(state, target);
            if (target) {
                event.preventDefault();
                return;
            }
        } else if (
            target &&
            !videoControlsRegion(videoControlsLayoutFor(state, target), hit?.x ?? 0, hit?.y ?? 0)
        ) {
            setHoveredVideo(state, null);
            event.preventDefault();
            return;
        }
    } else if (!state.activeVideo) {
        updateVideoHover(state, hit?.node ?? null);
    }
    if (carouselControl && specialNode === carouselControl.node) {
        changeCarousel(core, state, carouselControl.node, carouselControl.index);
        event.currentTarget.setPointerCapture(event.pointerId);
        event.preventDefault();
        return;
    }
    if (scrollbar && specialNode === scrollbar.node) {
        if (event.pointerType !== 'touch' || event.touchDragEnabled !== false) {
            if (state.activeGridScroll) {
                event.preventDefault();
                return;
            }
            state.activeGridScroll = { ...scrollbar, pointerId: event.pointerId };
            if (event.pointerType === 'touch') setScrollbarDragging(scrollbar.node, true);
            event.currentTarget.setPointerCapture(event.pointerId);
        }
        event.preventDefault();
        return;
    }
    closeOpenDropdowns(core.scene, hit?.node, state);
    if (event.pointerType !== 'touch') {
        state.glassTabsPointer = hit?.node.type === 'glassTabs' ? hit : null;
        updateGlassButtonHover(state, hit?.node ?? null, hit?.x, hit?.y);
    } else {
        state.glassTabsPointer = null;
        updateGlassButtonHover(state, null);
    }
    if (!hit || hit.node.props.disabled) return;

    const { node, x, y } = hit;
    if (node.type === 'alert') {
        closeAlert(node, state.closedAlerts, core.refreshVirtualGrids);
        event.preventDefault();
        return;
    } else if (isSliderKind(node.type)) {
        if (state.activeSlider && state.activeSliderPointerId !== event.pointerId) return;
        if (event.pointerType === 'touch' && event.touchDragEnabled === false) {
            updateSlider(node, x);
            event.currentTarget.setPointerCapture(event.pointerId);
            event.preventDefault();
            return;
        }
        state.activeSlider = node;
        state.activeSliderPointerId = event.pointerId;
        node.setProps({ _dragging: true });
        if (node.type === 'glassSlider') setGlassSliderDragging(state, node, true);
        updateSlider(node, x);
        if (node.type === 'glassSlider' && event.pointerType !== 'touch')
            updateGlassButtonHover(state, node, x, y);
    } else if (node.type === 'video' && node.props.controls === true) {
        const region = videoControlsRegion(videoControlsLayoutFor(state, node), x, y);
        if (region === 'play') {
            toggleVideoNode(state, node);
        } else if (region === 'fullscreen') {
            const managed = state.videoElements.get(node);
            if (managed) enterVideoFullscreen(managed, node);
        } else if (region === 'track') {
            state.activeVideo = node;
            previewVideoSeek(state, node, x);
        } else {
            return;
        }
    } else if (isSwitchKind(node.type)) {
        toggleSwitch(node);
    } else if (isRadioKind(node.type)) {
        const option = choiceAt(node.props, x, y);
        const value =
            option && !option.disabled ? radioSelection(node.props.value, option) : undefined;
        if (value === undefined) return;
        if (node.props._controlledValue !== true) node.setProps({ value });
        (node.props.onChange as ((value: string) => void) | undefined)?.(value);
    } else if (node.type === 'glassTabs') {
        const option = glassTabAt(node.props, x, y);
        if (!option || option.disabled || state.activeGlassTabs) return;
        state.activeGlassTabs = { node, pointerId: event.pointerId, x, moved: false };
        setGlassButtonHoverTarget(state, node, 1);
        const count = choiceOptions(node.props.options).length;
        const { width } = glassTabsSize(node.props);
        const index = Math.max(0, Math.min(count - 1, (x / width) * count - 0.5));
        node.setProps({
            _glassPosition: index,
            _glassDragPosition: index,
            _glassVelocity: 0,
        });
    } else if (isCheckboxKind(node.type)) {
        const option = choiceAt(node.props, x, y);
        if (!option || option.disabled) return;
        const next = checkboxSelection(node.props.value, option);
        if (node.props._controlledValue !== true) node.setProps({ value: next });
        (node.props.onChange as ((value: string[]) => void) | undefined)?.(next);
    } else if (node.type === 'upload') {
        const row = uploadRowAt(node, x, y);
        if (row !== undefined) removeUploadFile(node, core, row);
        else if (y <= number(node.props.height, 40)) chooseUploadFiles(node, core);
    } else if (isButtonKind(node.type)) {
        state.activeButton = node;
        setButtonPressed(node, true);
    } else if (node.type === 'tabs') {
        const items = node.children.filter((child) => child.type === 'tabItem');
        const width = number(node.props.width, 300);
        const headerHeight = number(node.props.headerHeight, 40);
        const key = tabKeyAt(items, x, y, width, headerHeight);
        if (key === undefined) return;
        selectTab(core, state, node, key);
    } else if (node.type === 'collapse') {
        const headerHeight = number(node.props.headerHeight, 40);
        const item = [...node.children].reverse().find((child) => {
            const top = number(child.props.y, 0);
            return y >= top && y <= top + headerHeight;
        });
        if (item && !item.props.disabled && typeof item.props.id === 'string') {
            toggleCollapseItem(core, state, node, item);
        } else {
            return;
        }
    } else if (node.type === 'menu') {
        const metrics = menuMetrics(node.props as unknown as MenuDrawProps);
        const scrollbar = menuScrollbarMetrics(metrics, node.props);
        const onScrollbar = !!scrollbar && x >= metrics.width - scrollbar.width;
        const draggingThumb =
            onScrollbar &&
            y >= scrollbar.thumbTop &&
            y <= scrollbar.thumbTop + scrollbar.thumbHeight;
        if (state.activeMenuScroll) return;
        const scrollRatio =
            scrollbar && scrollbar.trackRange > 0 ? metrics.maxScroll / scrollbar.trackRange : 0;
        let scrollTop = metrics.scrollTop;
        if (
            onScrollbar &&
            !draggingThumb &&
            scrollbar?.trackRange &&
            (event.pointerType !== 'touch' || event.touchDragEnabled !== false)
        ) {
            scrollTop = Math.max(
                0,
                Math.min(
                    metrics.maxScroll,
                    ((y - scrollbar.thumbHeight / 2) / scrollbar.trackRange) * metrics.maxScroll,
                ),
            );
            setMenuScroll(state, node, scrollTop);
        }
        state.activeMenuScroll = {
            node,
            pointerId: event.pointerId,
            pointerY: y,
            scrollTop,
            scrollRatio,
            onScrollbar,
            moved: onScrollbar && !draggingThumb,
        };
        if (draggingThumb && event.pointerType === 'touch' && event.touchDragEnabled !== false)
            setScrollbarDragging(node, true);
    } else if (node.type === 'dialog') {
        handleDialogPointer(node, x, y);
        event.preventDefault();
        return;
    } else if (node.type === 'dropdown') {
        const height = number(node.props.height, 36);
        const width = number(node.props.width, 200);
        if (
            node.props.clearable &&
            node.props.value &&
            y < height &&
            x >= width - 48 &&
            x < width - 24
        ) {
            clearDropdown(node);
            clearDropdownHover(state, node);
        } else if (node.props.open) {
            const metrics = dropdownMetrics(node.props);
            const offset = y - height - metrics.search;
            const row = Math.floor((offset + metrics.scroll) / metrics.rowHeight);
            const option = metrics.options[row];
            if (metrics.maxScroll > 0 && offset >= 0 && offset < metrics.listHeight) {
                state.activeDropdownScroll = {
                    node,
                    pointerId: event.pointerId,
                    pointerY: y,
                    scrollTop: metrics.scroll,
                    moved: false,
                };
            } else if (offset >= 0 && offset < metrics.listHeight && option && !option.disabled) {
                selectDropdownOption(node, option);
                clearDropdownHover(state, node);
            } else if (y < height) {
                node.setProps({
                    open: false,
                    _search: '',
                    _optionScroll: 0,
                    _activeOption: -1,
                    _hoverOption: -1,
                });
                clearDropdownHover(state, node);
            }
        } else {
            node.setProps({
                open: true,
                _search: '',
                _optionScroll: 0,
                _activeOption: -1,
                _hoverOption: -1,
            });
        }
    } else if (
        node.type !== 'customDraw' &&
        node.type !== 'canvasView' &&
        node.type !== 'text' &&
        node.type !== 'image' &&
        node.type !== 'icon'
    ) {
        return;
    }

    event.currentTarget.setPointerCapture(event.pointerId);
    event.preventDefault();
}

export function pointerMove(core: EngineCore, state: EngineState, event: CanvasPointerEvent): void {
    const hit = findHit(core, event.currentTarget, event.clientX, event.clientY);
    if (event.pointerType !== 'touch') {
        state.glassTabsPointer = hit?.node.type === 'glassTabs' ? hit : null;
        updateGlassButtonHover(state, hit?.node ?? null, hit?.x, hit?.y);
        updateDropdownHover(state, hit);
        updateMenuHover(state, hit);
        updateTableHover(core, state, event.currentTarget, event.clientX, event.clientY, hit);
    } else {
        state.glassTabsPointer = null;
        updateGlassButtonHover(state, null);
        clearMenuHover(state);
        clearTableHover(state);
    }
    if (event.pointerType !== 'touch' && !state.activeVideo)
        updateVideoHover(state, hit?.node ?? null);
    const canvasPosition = canvasPoint(core, event.currentTarget, event.clientX, event.clientY);
    if (canvasPosition) emitPointerEvent(core, 'pointermove', event, hit, canvasPosition);
    const sequence = state.pointerSequences.get(event.pointerId);
    const canvasView =
        sequence?.target?.type === 'canvasView'
            ? sequence.target
            : hit?.node.type === 'canvasView'
              ? hit.node
              : null;
    if (canvasView) {
        const local =
            canvasView === hit?.node
                ? hit
                : localPoint(core, event.currentTarget, event.clientX, event.clientY, canvasView);
        if (local) {
            emitCanvasViewPointerEvent('pointermove', canvasView, local.x, local.y, event);
        }
    }
    if (state.activeGlassTabs?.pointerId === event.pointerId) {
        const active = state.activeGlassTabs;
        const position = localPoint(
            core,
            event.currentTarget,
            event.clientX,
            event.clientY,
            active.node,
        );
        if (position) {
            if (Math.abs(position.x - active.x) > 4) active.moved = true;
            if (
                active.moved &&
                (event.pointerType !== 'touch' || event.touchDragEnabled !== false)
            ) {
                const count = choiceOptions(active.node.props.options).length;
                const { width } = glassTabsSize(active.node.props);
                if (count && width > 0) {
                    const index = Math.max(
                        0,
                        Math.min(count - 1, (position.x / width) * count - 0.5),
                    );
                    active.node.setProps({
                        _glassPosition: index,
                        _glassDragPosition: index,
                        _glassVelocity: 0,
                    });
                }
            }
        }
        return;
    }
    if (state.activeMenuScroll?.pointerId === event.pointerId) {
        const active = state.activeMenuScroll;
        const position = localPoint(
            core,
            event.currentTarget,
            event.clientX,
            event.clientY,
            active.node,
        );
        if (position) {
            const delta = position.y - active.pointerY;
            if (Math.abs(delta) > 5) active.moved = true;
            if (
                active.moved &&
                (event.pointerType !== 'touch' || event.touchDragEnabled !== false)
            ) {
                setMenuScroll(
                    state,
                    active.node,
                    active.onScrollbar
                        ? active.scrollTop + delta * active.scrollRatio
                        : active.scrollTop - delta,
                );
            }
        }
        return;
    }
    if (state.activeDropdownScroll && state.activeDropdownScroll.pointerId === event.pointerId) {
        const active = state.activeDropdownScroll;
        const position = localPoint(
            core,
            event.currentTarget,
            event.clientX,
            event.clientY,
            active.node,
        );
        if (position) {
            const delta = position.y - active.pointerY;
            if (Math.abs(delta) > 5) active.moved = true;
            if (
                active.moved &&
                (event.pointerType !== 'touch' || event.touchDragEnabled !== false)
            ) {
                const metrics = dropdownMetrics(active.node.props);
                active.node.setProps({
                    _optionScroll: Math.max(
                        0,
                        Math.min(metrics.maxScroll, active.scrollTop - delta),
                    ),
                });
            }
        }
        return;
    }
    if (state.activeGridScroll?.pointerId === event.pointerId) {
        const active = state.activeGridScroll;
        const localPosition = localPoint(
            core,
            event.currentTarget,
            event.clientX,
            event.clientY,
            active.node,
        );
        if (localPosition) {
            const metrics = gridScrollbarMetrics(active.node.props);
            const trackRange = metrics.height - metrics.thumbHeight;
            if (trackRange > 0) {
                setGridScroll(
                    core,
                    state,
                    active.node,
                    active.scrollTop +
                        ((localPosition.y - active.pointerY) * metrics.maxScroll) / trackRange,
                );
                if (event.pointerType !== 'touch')
                    updateTableHover(
                        core,
                        state,
                        event.currentTarget,
                        event.clientX,
                        event.clientY,
                        findHit(core, event.currentTarget, event.clientX, event.clientY),
                    );
            }
        }
        return;
    }
    if (state.activeVideo) {
        if (event.pointerType === 'touch' && event.touchDragEnabled === false) return;
        const activeVideo = state.activeVideo;
        const localPosition = localPoint(
            core,
            event.currentTarget,
            event.clientX,
            event.clientY,
            activeVideo,
        );
        if (localPosition) previewVideoSeek(state, activeVideo, localPosition.x);
        return;
    }
    if (!state.activeSlider || state.activeSliderPointerId !== event.pointerId) return;
    if (state.activeSlider.props.disabled === true) {
        state.activeSlider.setProps({ _dragging: false });
        if (state.activeSlider.type === 'glassSlider')
            setGlassSliderDragging(state, state.activeSlider, false);
        return;
    }
    const localPosition = localPoint(
        core,
        event.currentTarget,
        event.clientX,
        event.clientY,
        state.activeSlider,
    );
    if (localPosition) {
        updateSlider(state.activeSlider, localPosition.x);
        if (state.activeSlider.type === 'glassSlider' && event.pointerType !== 'touch')
            updateGlassButtonHover(state, state.activeSlider, localPosition.x, localPosition.y);
    }
}

export function pointerUp(
    core: EngineCore,
    state: EngineState,
    event: CanvasPointerEvent,
    cancelled = false,
): void {
    const hit = cancelled ? null : findHit(core, event.currentTarget, event.clientX, event.clientY);
    const point = canvasPoint(core, event.currentTarget, event.clientX, event.clientY);
    const sequence = state.pointerSequences.get(event.pointerId);
    state.pointerSequences.delete(event.pointerId);
    const glassTabs = state.activeGlassTabs;
    if (glassTabs?.pointerId === event.pointerId) {
        state.activeGlassTabs = null;
        setGlassButtonHoverTarget(state, glassTabs.node, 0);
        glassTabs.node.setProps({ _glassDragPosition: undefined });
        if (
            !cancelled &&
            hit?.node === glassTabs.node &&
            (event.pointerType !== 'touch' || event.touchDragEnabled !== false || !glassTabs.moved)
        ) {
            const option = glassTabAt(glassTabs.node.props, hit.x, hit.y);
            if (option) selectGlassTab(glassTabs.node, option);
        }
    }
    const dropdownScroll = state.activeDropdownScroll;
    if (dropdownScroll && dropdownScroll.pointerId === event.pointerId) {
        state.activeDropdownScroll = null;
        if (!cancelled && !dropdownScroll.moved && hit?.node === dropdownScroll.node) {
            const metrics = dropdownMetrics(dropdownScroll.node.props);
            const offset = hit.y - metrics.rowHeight - metrics.search;
            const option =
                metrics.options[Math.floor((offset + metrics.scroll) / metrics.rowHeight)];
            if (offset >= 0 && offset < metrics.listHeight && option && !option.disabled) {
                selectDropdownOption(dropdownScroll.node, option);
                clearDropdownHover(state, dropdownScroll.node);
            }
        }
    }
    const menuScroll = state.activeMenuScroll;
    if (menuScroll && menuScroll.pointerId === event.pointerId) {
        state.activeMenuScroll = null;
        if (menuScroll.onScrollbar) setScrollbarDragging(menuScroll.node, false);
        if (
            !cancelled &&
            !menuScroll.onScrollbar &&
            !menuScroll.moved &&
            hit?.node === menuScroll.node
        ) {
            const row = menuItemAt(menuScroll.node.props as unknown as MenuDrawProps, hit.x, hit.y);
            if (row) activateMenuRow(state, menuScroll.node, row.item);
        }
    }
    if (point) {
        emitPointerEvent(core, cancelled ? 'pointercancel' : 'pointerup', event, hit, point);
        const canvasView =
            sequence?.target?.type === 'canvasView'
                ? sequence.target
                : hit?.node.type === 'canvasView'
                  ? hit.node
                  : null;
        if (canvasView) {
            const local = localPoint(
                core,
                event.currentTarget,
                event.clientX,
                event.clientY,
                canvasView,
            );
            if (local) {
                emitCanvasViewPointerEvent(
                    cancelled ? 'pointercancel' : 'pointerup',
                    canvasView,
                    local.x,
                    local.y,
                    event,
                );
            }
        }
        if (
            !cancelled &&
            sequence?.eligible &&
            sequence.target === (hit?.node ?? null) &&
            Math.hypot(point.x - sequence.x, point.y - sequence.y) <= 8
        ) {
            core.onEvent?.({
                type: 'click',
                target: hit ? eventTarget(hit.node) : null,
                x: point.x,
                y: point.y,
                localX: hit?.x,
                localY: hit?.y,
                pointerId: event.pointerId,
            });
            if (hit?.node.type === 'canvasView') {
                emitCanvasViewPointerEvent('click', hit.node, hit.x, hit.y, event);
            }
            if (
                hit &&
                hit.node.props.disabled !== true &&
                (hit.node.type === 'text' || hit.node.type === 'image' || hit.node.type === 'icon')
            ) {
                const onClick = hit.node.props.onClick;
                if (typeof onClick === 'function') onClick();
            }
            if (hit?.node.type === 'customDraw') {
                const onClick = hit.node.props.onClick;
                if (typeof onClick === 'function') {
                    const size = controlSize(hit.node);
                    (onClick as (event: CustomDrawClickEvent) => void)({
                        x: hit.x,
                        y: hit.y,
                        canvasX: point.x,
                        canvasY: point.y,
                        width: size.width,
                        height: size.height,
                        pointerId: event.pointerId,
                    });
                }
            }
        }
    }
    if (state.activeVideo) {
        const activeVideo = state.activeVideo;
        // A cancelled gesture drops the pending seek preview without touching the element;
        // a normal release commits the preview as the one real seek of the gesture.
        if (cancelled) activeVideo.setProps({ _videoScrubRatio: undefined });
        else commitVideoSeek(state, activeVideo);
    }
    if (state.activeSlider && state.activeSliderPointerId === event.pointerId) {
        const slider = state.activeSlider;
        if (!cancelled && slider.props.disabled !== true) {
            const position = localPoint(
                core,
                event.currentTarget,
                event.clientX,
                event.clientY,
                slider,
            );
            if (position) updateSlider(slider, position.x);
        }
        slider.setProps({ _dragging: false });
        if (slider.type === 'glassSlider') setGlassSliderDragging(state, slider, false);
        state.activeSlider = null;
        state.activeSliderPointerId = null;
    }
    state.activeVideo = null;
    if (state.activeGridScroll?.pointerId === event.pointerId) {
        setScrollbarDragging(state.activeGridScroll.node, false);
        state.activeGridScroll = null;
    }
    if (event.pointerType !== 'touch') {
        const rect = event.currentTarget.getBoundingClientRect();
        const inside =
            !cancelled &&
            event.clientX >= rect.left &&
            event.clientX <= rect.left + rect.width &&
            event.clientY >= rect.top &&
            event.clientY <= rect.top + rect.height;
        state.glassTabsPointer = inside && hit?.node.type === 'glassTabs' ? hit : null;
        updateGlassButtonHover(state, inside ? (hit?.node ?? null) : null, hit?.x, hit?.y);
        updateVideoHover(state, inside ? (hit?.node ?? null) : null);
    }
    if (state.activeButton) {
        const button = state.activeButton;
        setButtonPressed(button, false);
        if (hit?.node === button) activateButton(button);
        state.activeButton = null;
    }
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
        event.currentTarget.releasePointerCapture(event.pointerId);
    }
}

function setHoveredVideo(state: EngineState, node: SceneNode | null): void {
    if (state.hoveredVideo === node) return;
    state.hoveredVideo?.setProps({ _videoControlsVisible: false });
    state.hoveredVideo = node;
    node?.setProps({ _videoControlsVisible: true });
}

function updateVideoHover(state: EngineState, node: SceneNode | null): void {
    setHoveredVideo(
        state,
        node?.type === 'video' &&
            node.props.controls === true &&
            node.props.controlsOnHover === true &&
            node.props.disabled !== true
            ? node
            : null,
    );
}

function updateGlassButtonHover(
    state: EngineState,
    node: SceneNode | null,
    x?: number,
    y?: number,
): void {
    let glassChoiceHovered = false;
    if (
        (node?.type === 'glassRadio' || node?.type === 'glassCheckbox') &&
        x !== undefined &&
        y !== undefined
    ) {
        const index = choiceIndexAt(node.props, x, y);
        const option = index === undefined ? undefined : choiceOptions(node.props.options)[index];
        if (option && !option.disabled && node.props.disabled !== true) {
            node.setProps({ _glassHoverIndex: index });
            glassChoiceHovered = true;
        }
    }
    const next =
        node?.props.disabled !== true &&
        (node?.type === 'glassButton' ||
            node?.type === 'glassSwitch' ||
            glassChoiceHovered ||
            (node?.type === 'glassSlider' &&
                x !== undefined &&
                y !== undefined &&
                (state.activeSlider === node || glassSliderThumbContains(node.props, x, y))))
            ? node
            : null;
    if (state.hoveredGlassButton === next) return;
    if (state.hoveredGlassButton) setGlassButtonHoverTarget(state, state.hoveredGlassButton, 0);
    state.hoveredGlassButton = next;
    if (next) setGlassButtonHoverTarget(state, next, 1);
}

function setGlassButtonHoverTarget(state: EngineState, node: SceneNode, target: number): void {
    let spring = state.glassButtonHoverSprings.get(node);
    if (!spring) {
        spring = {
            value: number(node.props._hoverProgress, 0),
            velocity: number(node.props._hoverVelocity, 0),
            target,
        };
        state.glassButtonHoverSprings.set(node, spring);
    } else {
        spring.target = target;
    }
}

function setGlassSliderDragging(state: EngineState, node: SceneNode, dragging: boolean): void {
    const target = dragging ? 1 : 0;
    const spring = state.glassSliderDragSprings.get(node);
    if (spring) spring.target = target;
    else {
        state.glassSliderDragSprings.set(node, {
            value: number(node.props._dragProgress, 0),
            velocity: number(node.props._dragVelocity, 0),
            target,
        });
    }
}

function setScrollbarDragging(node: SceneNode, dragging: boolean): void {
    if (dragging || number(node.props._scrollbarDragProgress, 0) > 0)
        node.setProps({ _scrollbarDragProgress: dragging ? 1 : 0 });
}

export function advanceGlassButtonHover(state: EngineState, deltaTime: number): void {
    const dt = Math.min(Math.max(deltaTime, 0) / 1000, 1 / 30);
    if (dt === 0) return;

    for (const [node, spring] of state.glassButtonHoverSprings) {
        if (node.props.disabled === true) spring.target = 0;
        if (
            (node.type === 'glassTabs' ||
                node.type === 'glassSlider' ||
                node.type === 'glassSwitch' ||
                node.type === 'glassRadio' ||
                node.type === 'glassCheckbox') &&
            state.reducedMotion
        ) {
            node.setProps({ _hoverProgress: spring.target, _hoverVelocity: 0 });
            state.glassButtonHoverSprings.delete(node);
            continue;
        }
        if (stepGlassHover(spring, dt)) {
            state.glassButtonHoverSprings.delete(node);
        }
        node.setProps({ _hoverProgress: spring.value, _hoverVelocity: spring.velocity });
    }
    for (const [node, spring] of state.glassSliderDragSprings) {
        if (node.props.disabled === true) {
            spring.target = 0;
            if (node.props._dragging === true) node.setProps({ _dragging: false });
        }
        if (state.reducedMotion) {
            node.setProps({ _dragProgress: spring.target, _dragVelocity: 0 });
            state.glassSliderDragSprings.delete(node);
            continue;
        }
        spring.velocity += ((spring.target - spring.value) * 280 - spring.velocity * 24) * dt;
        spring.value += spring.velocity * dt;
        if (Math.abs(spring.target - spring.value) < 0.001 && Math.abs(spring.velocity) < 0.01) {
            node.setProps({ _dragProgress: spring.target, _dragVelocity: 0 });
            state.glassSliderDragSprings.delete(node);
        } else {
            node.setProps({ _dragProgress: spring.value, _dragVelocity: spring.velocity });
        }
    }
}

export function advanceGlassSwitches(
    core: EngineCore,
    state: EngineState,
    deltaTime: number,
): void {
    const dt = Math.min(Math.max(deltaTime, 0) / 1000, 1 / 30);
    for (const node of sceneNodesByType(core.scene, 'glassSwitch')) {
        const target = node.props.checked ? 1 : 0;
        const position = number(node.props._glassPosition, target);
        const velocity = number(node.props._glassVelocity, 0);
        if (
            state.reducedMotion ||
            (Math.abs(position - target) < 0.001 && Math.abs(velocity) < 0.01)
        ) {
            if (node.props._glassPosition !== target || velocity !== 0)
                node.setProps({ _glassPosition: target, _glassVelocity: 0 });
        } else if (dt) {
            const nextVelocity = velocity + ((target - position) * 280 - velocity * 20) * dt;
            node.setProps({
                _glassPosition: Math.max(0, Math.min(1, position + nextVelocity * dt)),
                _glassVelocity: nextVelocity,
            });
        }
    }
}

export function advanceGlassTabs(core: EngineCore, state: EngineState, deltaTime: number): void {
    const dt = Math.min(Math.max(deltaTime, 0) / 1000, 1 / 30);
    for (const node of sceneNodesByType(core.scene, 'glassTabs')) {
        if (node.props._glassDragPosition !== undefined) continue;
        const options = choiceOptions(node.props.options);
        const target = options.findIndex((option) => option.value === node.props.value);
        const position = node.props._glassPosition;
        if (target < 0) {
            if (position !== undefined)
                node.setProps({ _glassPosition: undefined, _glassVelocity: 0 });
            continue;
        }
        if (typeof position !== 'number' || state.reducedMotion) {
            if (position !== target || number(node.props._glassVelocity, 0) !== 0)
                node.setProps({ _glassPosition: target, _glassVelocity: 0 });
            continue;
        }
        if (!dt) continue;
        const velocity = number(node.props._glassVelocity, 0);
        if (Math.abs(position - target) < 0.001 && Math.abs(velocity) < 0.01) {
            if (position !== target || velocity !== 0)
                node.setProps({ _glassPosition: target, _glassVelocity: 0 });
            continue;
        }
        const nextVelocity = velocity + ((target - position) * 280 - velocity * 20) * dt;
        const next = Math.max(0, Math.min(options.length - 1, position + nextVelocity * dt));
        node.setProps({ _glassPosition: next, _glassVelocity: nextVelocity });
    }
    const pointer = state.glassTabsPointer;
    if (pointer) updateGlassButtonHover(state, pointer.node, pointer.x, pointer.y);
}

function updateDropdownHover(
    state: EngineState,
    hit: { node: SceneNode; x: number; y: number } | null,
): void {
    const node = hit?.node.type === 'dropdown' && hit.node.props.open ? hit.node : null;
    let hoverOption = -1;
    if (node && hit) {
        const metrics = dropdownMetrics(node.props);
        const offset = hit.y - metrics.rowHeight - metrics.search;
        if (offset >= 0 && offset < metrics.listHeight) {
            const index = Math.floor((offset + metrics.scroll) / metrics.rowHeight);
            if (metrics.options[index] && !metrics.options[index].disabled) hoverOption = index;
        }
    }

    if (state.hoveredDropdown && state.hoveredDropdown !== node) {
        clearDropdownHover(state, state.hoveredDropdown);
    }
    if (node && node.props._hoverOption !== hoverOption)
        node.setProps({ _hoverOption: hoverOption });
    state.hoveredDropdown = node && hoverOption >= 0 ? node : null;
}

function clearDropdownHover(state: EngineState, node = state.hoveredDropdown): void {
    if (!node) return;
    if (node.props._hoverOption !== -1) node.setProps({ _hoverOption: -1 });
    if (state.hoveredDropdown === node) state.hoveredDropdown = null;
}

function updateMenuHover(
    state: EngineState,
    hit: { node: SceneNode; x: number; y: number } | null,
): void {
    const node = hit?.node.type === 'menu' ? hit.node : null;
    if (state.hoveredMenu && state.hoveredMenu !== node) {
        state.hoveredMenu.setProps({ _menuHoveredKey: undefined });
        state.hoveredMenu = null;
    }
    if (!node || !hit) {
        clearMenuHover(state);
        return;
    }

    const props = node.props as unknown as MenuDrawProps;
    const metrics = menuMetrics(props);
    const scrollbar = menuScrollbarMetrics(metrics, props);
    const row =
        scrollbar && hit.x >= metrics.width - scrollbar.width
            ? undefined
            : menuItemAt(props, hit.x, hit.y);
    const key = !node.props.disabled && !row?.item.disabled ? row?.item.key : undefined;
    if (node.props._menuHoveredKey !== key) node.setProps({ _menuHoveredKey: key });
    state.hoveredMenu = key ? node : null;
}

function clearMenuHover(state: EngineState): void {
    if (!state.hoveredMenu) return;
    if (state.hoveredMenu.props._menuHoveredKey !== undefined)
        state.hoveredMenu.setProps({ _menuHoveredKey: undefined });
    state.hoveredMenu = null;
}

function clearTableHover(state: EngineState): void {
    state.hoveredTable?.background.setProps({ color: 'transparent' });
    state.hoveredTable = null;
}

function updateTableHover(
    core: EngineCore,
    state: EngineState,
    canvas: CanvasEventTarget,
    clientX: number,
    clientY: number,
    hit: { node: SceneNode; x: number; y: number } | null,
): void {
    let body = hit?.node ?? null;
    while (body && !(body.type === 'scrollView' && body.parent?.type === 'table'))
        body = body.parent;
    const point = body ? localPoint(core, canvas, clientX, clientY, body) : null;
    const metrics = body ? gridScrollbarMetrics(body.props) : null;
    const rowHeight = tableCellHeight(body?.parent?.props.compact);
    const row =
        body &&
        point &&
        metrics &&
        point.x >= 0 &&
        point.x < (metrics.maxScroll > 0 ? metrics.trackX : metrics.width) &&
        point.y >= 0 &&
        point.y < metrics.height
            ? body.children.find((child) => {
                  const y = number(child.props.y, 0);
                  return child.type === 'group' && point.y >= y && point.y < y + rowHeight;
              })
            : undefined;
    const background = row?.children.find((child) => child.props._tablePart === 'hover');
    if (state.hoveredTable?.background !== background) clearTableHover(state);
    if (background) {
        if (background.props.color !== undefined) background.setProps({ color: undefined });
        state.hoveredTable = { background, canvas, clientX, clientY };
    }
}

export function refreshTableHover(core: EngineCore, state: EngineState): void {
    const hover = state.hoveredTable;
    if (!hover) return;
    updateTableHover(
        core,
        state,
        hover.canvas,
        hover.clientX,
        hover.clientY,
        findHit(core, hover.canvas, hover.clientX, hover.clientY),
    );
}

export function pointerLeave(state: EngineState, pointerType: string): void {
    if (pointerType !== 'touch') {
        state.glassTabsPointer = null;
        updateGlassButtonHover(state, null);
        clearDropdownHover(state);
        clearMenuHover(state);
        clearTableHover(state);
        if (!state.activeVideo) setHoveredVideo(state, null);
    }
}

export function wheel(core: EngineCore, state: EngineState, event: CanvasWheelEvent): void {
    const hit = findHit(core, event.currentTarget, event.clientX, event.clientY);
    const canvasPosition = canvasPoint(core, event.currentTarget, event.clientX, event.clientY);
    if (canvasPosition) {
        core.onEvent?.({
            type: 'wheel',
            target: hit ? eventTarget(hit.node) : null,
            x: canvasPosition.x,
            y: canvasPosition.y,
            localX: hit?.x,
            localY: hit?.y,
            deltaY: event.deltaY,
        });
    }
    if (hit?.node.type === 'dropdown' && hit.node.props.open) {
        const point = localPoint(core, event.currentTarget, event.clientX, event.clientY, hit.node);
        const metrics = dropdownMetrics(hit.node.props);
        if (
            point &&
            point.y >= metrics.rowHeight + metrics.search &&
            point.y < metrics.rowHeight + metrics.popupHeight &&
            metrics.maxScroll > 0
        ) {
            const rect = event.currentTarget.getBoundingClientRect();
            const [a, b, c, d] = nodeTransform(hit.node);
            const determinant = a * d - b * c;
            if (rect.height && determinant) {
                const delta =
                    (event.deltaY * event.currentTarget.height) / rect.height / core.pixelRatio;
                hit.node.setProps({
                    _optionScroll: Math.max(
                        0,
                        Math.min(metrics.maxScroll, metrics.scroll + (delta * a) / determinant),
                    ),
                });
                updateDropdownHover(state, hit);
                event.preventDefault();
                return;
            }
        }
    }
    if (hit?.node.type === 'menu') {
        const point = localPoint(core, event.currentTarget, event.clientX, event.clientY, hit.node);
        const metrics = menuMetrics(hit.node.props as unknown as MenuDrawProps);
        if (
            point &&
            point.x >= 0 &&
            point.x <= metrics.width &&
            point.y >= 0 &&
            point.y <= metrics.height &&
            metrics.maxScroll > 0
        ) {
            const rect = event.currentTarget.getBoundingClientRect();
            const [a, b, c, d] = nodeTransform(hit.node);
            const determinant = a * d - b * c;
            if (rect.height && determinant) {
                const delta =
                    (event.deltaY * event.currentTarget.height) / rect.height / core.pixelRatio;
                setMenuScroll(state, hit.node, metrics.scrollTop + (delta * a) / determinant);
                event.preventDefault();
                return;
            }
        }
    }
    scrollContent(core, state, event, hit?.node ?? null, true);
}

export function scrollNodeAt(
    core: EngineCore,
    state: EngineState,
    event: CanvasWheelEvent,
    target: SceneNode,
): void {
    scrollContent(core, state, event, target, false);
}

function scrollContent(
    core: EngineCore,
    state: EngineState,
    event: CanvasWheelEvent,
    target: SceneNode | null,
    updateHover: boolean,
): void {
    const rect = event.currentTarget.getBoundingClientRect();
    if (!rect.height) return;
    const deltaY = (event.deltaY * event.currentTarget.height) / rect.height / core.pixelRatio;
    let grid = target;
    while (grid) {
        if (
            (grid.type === 'grid' || grid.type === 'scrollView') &&
            typeof grid.props.height === 'number'
        ) {
            const point = localPoint(core, event.currentTarget, event.clientX, event.clientY, grid);
            const width = number(grid.props._gridWidth, number(grid.props.width, 0));
            const height = number(grid.props.height, 0);
            const [a, b, c, d] = nodeTransform(grid);
            const determinant = a * d - b * c;
            if (
                point &&
                point.x >= 0 &&
                point.x <= width &&
                point.y >= 0 &&
                point.y <= height &&
                number(grid.props._gridContentHeight, height) > height &&
                determinant
            ) {
                const scrollTop = number(grid.props._scrollTop, 0) + (deltaY * a) / determinant;
                const moved = setGridScroll(core, state, grid, scrollTop);
                if (moved || grid.type === 'grid') {
                    if (
                        updateHover &&
                        moved &&
                        grid.type === 'scrollView' &&
                        grid.parent?.type === 'table'
                    )
                        updateTableHover(
                            core,
                            state,
                            event.currentTarget,
                            event.clientX,
                            event.clientY,
                            findHit(core, event.currentTarget, event.clientX, event.clientY),
                        );
                    event.preventDefault();
                    return;
                }
            }
        }
        grid = grid.parent;
    }
}

export function setGridScroll(
    core: EngineCore,
    state: EngineState,
    grid: SceneNode,
    nextScrollTop: number,
): boolean {
    const id = String(grid.props._gridStateKey ?? '');
    const animationKey =
        grid.type === 'scrollView' && grid.props._tableVirtual === true
            ? `table:${String(grid.parent?.props._tableStateKey)}`
            : `${grid.type}:${id}`;
    if (state.scrollAnimations.has(animationKey)) return true;
    const maxScroll = Math.max(
        0,
        number(grid.props._gridContentHeight, 0) - number(grid.props.height, 0),
    );
    const scrollTop = Math.max(0, Math.min(maxScroll, nextScrollTop));
    if (scrollTop === grid.props._scrollTop) return false;
    grid.setProps({ _scrollTop: scrollTop });
    if (grid.type === 'scrollView') state.scrollViewPositions.set(id, scrollTop);
    else state.gridScrollPositions.set(id, scrollTop);
    if (grid.props._tableVirtual === true && core.refreshTableWindow) {
        core.refreshTableWindow(grid);
        (grid.props.onScroll as ((scrollTop: number) => void) | undefined)?.(scrollTop);
        return true;
    }
    if (grid.props.virtual === true) {
        if (!core.refreshVirtualGrid?.(grid)) core.refreshVirtualGrids();
        (grid.props.onScroll as ((scrollTop: number) => void) | undefined)?.(scrollTop);
        return true;
    }
    for (const child of grid.children) {
        child.setProps({ y: number(child.props._gridBaseY, number(child.props.y, 0)) - scrollTop });
    }
    updateTextControlVisibility(core, state, true, grid);
    (grid.props.onScroll as ((scrollTop: number) => void) | undefined)?.(scrollTop);
    return true;
}

function selectTab(core: EngineCore, state: EngineState, node: SceneNode, key: string): void {
    const stateKey = String(node.props._stateKey ?? '');
    if (node.props.activeKey === undefined) {
        state.tabSelections.set(stateKey, key);
        node.setProps({
            _activeKey: key,
            _tabItems: node.children.map((item) => ({
                title: item.props.title,
                icon: item.props.icon,
                disabled: item.props.disabled,
                selected: item.props.id === key,
            })),
        });
        node.children.forEach((item) => {
            if (item.type === 'tabItem') setTreeVisibility(item, item.props.id === key);
        });
        updateTextControlVisibility(core, state);
    }
    (node.props.onChange as ((key: string) => void) | undefined)?.(key);
}

export function activateMenuRow(state: EngineState, node: SceneNode, item: MenuItemData): void {
    if (node.props.disabled === true || item.disabled) return;
    const stateKey = String(node.props._menuStateKey ?? '');
    if (item.children?.length) {
        const current = Array.isArray(node.props._menuExpandedKeys)
            ? node.props._menuExpandedKeys.filter((key): key is string => typeof key === 'string')
            : [];
        const next = toggleMenuKeys(current, item.key);
        if (node.props.expandedKeys === undefined) {
            state.menuExpandedKeys.set(stateKey, new Set(next));
            const metrics = menuMetrics({
                ...(node.props as unknown as MenuDrawProps),
                _menuExpandedKeys: next,
            });
            state.menuScrollPositions.set(stateKey, metrics.scrollTop);
            node.setProps({ _menuExpandedKeys: next, _menuScrollTop: metrics.scrollTop });
        }
        (node.props.onExpandedChange as ((keys: string[]) => void) | undefined)?.(next);
        return;
    }

    if (node.props.selectedKey === undefined) {
        state.menuSelectedKeys.set(stateKey, item.key);
        node.setProps({ _menuSelectedKey: item.key });
    }
    (node.props.onSelect as ((key: string, item: MenuItemData) => void) | undefined)?.(
        item.key,
        item,
    );
}

function setMenuScroll(state: EngineState, node: SceneNode, scrollTop: number): void {
    const stateKey = String(node.props._menuStateKey ?? '');
    if (state.scrollAnimations.has(String(node.props._menuScrollRequestKey))) return;
    const metrics = menuMetrics(node.props as unknown as MenuDrawProps);
    const next = Math.max(0, Math.min(metrics.maxScroll, scrollTop));
    if (next === metrics.scrollTop) return;
    state.menuScrollPositions.set(stateKey, next);
    node.setProps({ _menuScrollTop: next });
}

function toggleCollapseItem(
    core: EngineCore,
    state: EngineState,
    parent: SceneNode,
    item: SceneNode,
): void {
    const stateKey = String(parent.props._stateKey ?? '');
    const active = new Set(
        Array.isArray(parent.props._activeKeys)
            ? parent.props._activeKeys.filter((key): key is string => typeof key === 'string')
            : activeCollapseKeys(state, stateKey, parent.props),
    );
    const key = String(item.props.id);
    const nextKeys = toggleCollapseKeys([...active], key, Boolean(parent.props.accordion));
    active.clear();
    nextKeys.forEach((activeKey) => active.add(activeKey));
    if (parent.props.activeKeys === undefined) {
        state.collapseSelections.set(stateKey, active);
        parent.setProps({ _activeKeys: [...active] });
        layoutCollapseNodes(parent, active);
        updateTextControlVisibility(core, state);
    }
    (parent.props.onChange as ((keys: string[]) => void) | undefined)?.([...active]);
}

function handleDialogPointer(node: SceneNode, x: number, y: number): void {
    if (node.props.footer === null) return;
    const width = number(node.props.width, 420);
    const height = number(node.props.height, 240);
    const panelX = number(node.props._dialogPanelX, 0);
    const panelY = number(node.props._dialogPanelY, 0);
    const localX = x;
    const localY = y;
    const inPanel =
        localX >= panelX &&
        localX <= panelX + width &&
        localY >= panelY &&
        localY <= panelY + height;
    if (!inPanel && node.props.closeOnBackdrop !== false) {
        (node.props.onCancel as (() => void) | undefined)?.();
        return;
    }
    const buttonY = panelY + height - 44;
    if (!inPanel || localY < buttonY || localY > buttonY + 32) return;
    if (localX >= panelX + width - 104 && localX <= panelX + width - 24) {
        (node.props.onConfirm as (() => void) | undefined)?.();
    } else if (
        node.props.hideCancelButton !== true &&
        localX >= panelX + width - 196 &&
        localX <= panelX + width - 116
    ) {
        (node.props.onCancel as (() => void) | undefined)?.();
    }
}

function closeOpenDropdowns(
    scene: SceneNode,
    except: SceneNode | undefined,
    state: EngineState,
): void {
    sceneNodesByType(scene, 'dropdown').forEach((node) => {
        if (node !== except && node.props.open) {
            node.setProps({ open: false, _hoverOption: -1 });
            if (state.hoveredDropdown === node) state.hoveredDropdown = null;
        }
    });
}

function updateSlider(node: SceneNode, localX: number): void {
    const { width } = controlSize(node);
    const value = sliderValueAt(node.props, width, localX);
    if (value === undefined) return;
    if (node.props.value === value) return;
    node.setProps({ value });
    (node.props.onChange as ((value: number) => void) | undefined)?.(value);
}

// The layout needs the measured time-text width, which itself needs the element's current
// time and duration, so it resolves per node from the engine's dedicated video elements.
function videoControlsLayoutFor(state: EngineState, node: SceneNode): VideoControlsLayout {
    const { width, height } = controlSize(node);
    const video = state.videoElements.get(node)?.video;
    // While a seek gesture is pending, the hit regions must match the bar the draw pass
    // paints, so the text is measured from the pending preview time, not the element's.
    const scrubRatio =
        typeof node.props._videoScrubRatio === 'number' ? node.props._videoScrubRatio : null;
    const time =
        scrubRatio !== null ? (video?.duration ?? 0) * scrubRatio : (video?.currentTime ?? 0);
    const timeText = `${formatVideoTime(time)} / ${formatVideoTime(video?.duration ?? 0)}`;
    return videoControlsLayout(width, height, measureTextWidth(timeText, VIDEO_CONTROLS_FONT));
}

function toggleVideoNode(state: EngineState, node: SceneNode): void {
    const managed = state.videoElements.get(node);
    if (!managed) return;
    toggleVideoPlayback(
        managed.video,
        node.props.onPausedChange as ((paused: boolean) => void) | undefined,
    );
    // Mirror the resulting state into the node so the per-frame advance pass agrees with what
    // the user just did instead of undoing it; an uncontrolled app never passes `paused` again,
    // so its next reconcile drops the mirror and leaves the element state intact.
    node.setProps({ paused: managed.video.paused });
}

// A seek gesture in progress never touches the element: assigning `currentTime` on every
// pointermove fires a network range request per move on unbuffered media, which looks like
// the video reloading itself over and over. Instead the pending ratio is mirrored into the
// node for the draw pass to preview, and the element is seeked exactly once, on release.
function previewVideoSeek(state: EngineState, node: SceneNode, localX: number): void {
    const ratio = videoSeekRatio(videoControlsLayoutFor(state, node), localX);
    node.setProps({ _videoScrubRatio: ratio });
}

function commitVideoSeek(state: EngineState, node: SceneNode): void {
    const ratio = node.props._videoScrubRatio;
    if (typeof ratio !== 'number') return;
    // Drop the preview and the declarative seek target first: a playing element's
    // `currentTime` moves on every frame, so a stale `currentTime` prop would make the
    // per-frame advance pass re-seek the element back to it forever, freezing playback after
    // the gesture. An app that owns `currentTime` restores its own target on the next
    // reconcile.
    node.setProps({ _videoScrubRatio: undefined, currentTime: undefined });
    const managed = state.videoElements.get(node);
    if (!managed) return;
    seekVideoTime(
        managed.video,
        ratio,
        node.props.onSeek as ((currentTime: number) => void) | undefined,
        () => {
            managed.captureFrame();
            node.props._videoFrame = managed.frame;
        },
    );
}
