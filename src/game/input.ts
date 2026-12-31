import { LaneIndex } from './constants';

export type InputAction =
  | { type: 'left' }
  | { type: 'right' }
  | { type: 'lane'; lane: LaneIndex }
  | { type: 'jump' }
  | { type: 'dive' }
  | { type: 'attack' }
  | { type: 'pause' }
  | { type: 'mute' };

export interface SwipeTrail {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
}

export interface HeldControls {
  turnLeft: boolean;
  turnRight: boolean;
  forward: boolean;
  backward: boolean;
  ascend: boolean;
  descend: boolean;
  mouseAscend: boolean;
  mouseDescend: boolean;
  mouseTurnRate: number; // -1..+1 (0 inside center deadzone)
  controlMode: 'keyboard' | 'mouse';
}

export class InputController {
  private targetEl: HTMLElement;
  private onAction: (action: InputAction) => void;
  private onSwipeVisual?: (trail: SwipeTrail) => void;

  private isPointerDown = false;
  private startX = 0;
  private startY = 0;
  private lastMoveX = 0;
  private lastMoveY = 0;
  private hasLastMove = false;
  private swipeTriggered = false;
  private lastWheelTime = 0;

  private held: HeldControls = {
    turnLeft: false,
    turnRight: false,
    forward: false,
    backward: false,
    ascend: false,
    descend: false,
    mouseAscend: false,
    mouseDescend: false,
    mouseTurnRate: 0,
    controlMode: 'keyboard',
  };

  private readonly SWIPE_THRESHOLD = 34;

  constructor(
    targetEl: HTMLElement,
    onAction: (action: InputAction) => void,
    onSwipeVisual?: (trail: SwipeTrail) => void
  ) {
    this.targetEl = targetEl;
    this.onAction = onAction;
    this.onSwipeVisual = onSwipeVisual;
    this.bindEvents();
  }

  public getHeld(): HeldControls {
    return this.held;
  }

  public resetHeld(): void {
    this.held.turnLeft = false;
    this.held.turnRight = false;
    this.held.forward = false;
    this.held.backward = false;
    this.held.ascend = false;
    this.held.descend = false;
    this.held.mouseAscend = false;
    this.held.mouseDescend = false;
    this.held.mouseTurnRate = 0;
    this.isPointerDown = false;
    this.swipeTriggered = false;
  }

  private bindEvents(): void {
    window.addEventListener('keydown', this.handleKeyDown);
    window.addEventListener('keyup', this.handleKeyUp);
    window.addEventListener('blur', this.handleWindowBlur);
    this.targetEl.addEventListener('pointerdown', this.handlePointerDown);
    window.addEventListener('pointermove', this.handlePointerMove);
    window.addEventListener('pointerup', this.handlePointerUp);
    this.targetEl.addEventListener('contextmenu', this.handleContextMenu);
    this.targetEl.addEventListener('wheel', this.handleWheel, { passive: false });
  }

  public destroy(): void {
    window.removeEventListener('keydown', this.handleKeyDown);
    window.removeEventListener('keyup', this.handleKeyUp);
    window.removeEventListener('blur', this.handleWindowBlur);
    this.targetEl.removeEventListener('pointerdown', this.handlePointerDown);
    window.removeEventListener('pointermove', this.handlePointerMove);
    window.removeEventListener('pointerup', this.handlePointerUp);
    this.targetEl.removeEventListener('contextmenu', this.handleContextMenu);
    this.targetEl.removeEventListener('wheel', this.handleWheel);
  }

  private isInteractiveTarget(target: EventTarget | null): boolean {
    return (
      target instanceof Element &&
      target.closest('button, input, textarea, #dev-panel, #overlay-dev-code') !== null
    );
  }

  private handleWindowBlur = (): void => {
    this.resetHeld();
  };

  private handleKeyDown = (e: KeyboardEvent): void => {
    if (
      e.target instanceof HTMLInputElement ||
      e.target instanceof HTMLTextAreaElement ||
      (e.target instanceof HTMLElement && e.target.isContentEditable)
    ) {
      return;
    }

    const key = e.key.toLowerCase();

    if (key === 'arrowleft' || key === 'a' || key === 'q') {
      e.preventDefault();
      this.held.turnLeft = true;
      this.held.controlMode = 'keyboard';
    } else if (key === 'arrowright' || key === 'd') {
      e.preventDefault();
      this.held.turnRight = true;
      this.held.controlMode = 'keyboard';
    } else if (key === 'arrowup' || key === 'w' || key === 'z') {
      e.preventDefault();
      this.held.forward = true;
    } else if (key === 'arrowdown') {
      e.preventDefault();
      this.held.backward = true;
    } else if (key === ' ') {
      e.preventDefault();
      this.held.ascend = true;
      if (!e.repeat) {
        this.onAction({ type: 'jump' });
      }
    } else if (key === 's' || key === 'control' || key === 'shift' || key === 'c') {
      e.preventDefault();
      this.held.descend = true;
      if (!e.repeat) {
        this.onAction({ type: 'dive' });
      }
    } else if (!e.repeat && key === 'f') {
      e.preventDefault();
      this.onAction({ type: 'attack' });
    } else if (!e.repeat && (key === 'p' || key === 'escape')) {
      e.preventDefault();
      this.onAction({ type: 'pause' });
    } else if (!e.repeat && key === 'm') {
      this.onAction({ type: 'mute' });
    }
  };

  private handleKeyUp = (e: KeyboardEvent): void => {
    const key = e.key.toLowerCase();

    if (key === 'arrowleft' || key === 'a' || key === 'q') {
      this.held.turnLeft = false;
    } else if (key === 'arrowright' || key === 'd') {
      this.held.turnRight = false;
    } else if (key === 'arrowup' || key === 'w' || key === 'z') {
      this.held.forward = false;
    } else if (key === 'arrowdown') {
      this.held.backward = false;
    } else if (key === ' ') {
      this.held.ascend = false;
    } else if (key === 's' || key === 'control' || key === 'shift' || key === 'c') {
      this.held.descend = false;
    }
  };

  private handleContextMenu = (e: MouseEvent): void => {
    e.preventDefault();
  };

  private handlePointerDown = (e: PointerEvent): void => {
    if (this.isInteractiveTarget(e.target)) return;

    if (e.button === 0) {
      this.held.mouseAscend = true;
      this.isPointerDown = true;
      this.swipeTriggered = false;
      this.startX = e.clientX;
      this.startY = e.clientY;
      this.onAction({ type: 'jump' });
    } else if (e.button === 2) {
      this.held.mouseDescend = true;
      this.onAction({ type: 'dive' });
    }
  };

  private handlePointerMove = (e: PointerEvent): void => {
    const rect = this.targetEl.getBoundingClientRect();
    if (rect.width > 0) {
      const movedDist = this.hasLastMove
        ? Math.hypot(e.clientX - this.lastMoveX, e.clientY - this.lastMoveY)
        : 999;

      if (movedDist > 5) {
        const raw = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
        const clamped = Math.max(-1, Math.min(1, raw));
        const deadzone = 0.14;
        if (Math.abs(clamped) < deadzone) {
          this.held.mouseTurnRate = 0;
        } else {
          this.held.mouseTurnRate =
            Math.sign(clamped) * ((Math.abs(clamped) - deadzone) / (1 - deadzone));
        }
        this.held.controlMode = 'mouse';
        this.lastMoveX = e.clientX;
        this.lastMoveY = e.clientY;
        this.hasLastMove = true;
      }
    }

    if (!this.isPointerDown || this.swipeTriggered) return;

    const dx = e.clientX - this.startX;
    const dy = e.clientY - this.startY;
    const dist = Math.hypot(dx, dy);

    if (dist >= this.SWIPE_THRESHOLD) {
      this.swipeTriggered = true;
      this.onSwipeVisual?.({
        x1: this.startX,
        y1: this.startY,
        x2: e.clientX,
        y2: e.clientY,
      });
    }
  };

  private handlePointerUp = (e: PointerEvent): void => {
    if (e.button === 0) {
      this.held.mouseAscend = false;
      this.isPointerDown = false;
      this.swipeTriggered = false;
    } else if (e.button === 2) {
      this.held.mouseDescend = false;
    }
  };

  private handleWheel = (e: WheelEvent): void => {
    e.preventDefault();
    const now = performance.now();
    if (now - this.lastWheelTime < 140) return;
    this.lastWheelTime = now;

    if (e.deltaY < 0) {
      this.onAction({ type: 'jump' });
    } else if (e.deltaY > 0) {
      this.onAction({ type: 'dive' });
    }
  };
}
