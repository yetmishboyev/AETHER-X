/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export interface Point {
  x: number;
  y: number;
  z?: number;
}

export interface HandData {
  points: Point[];
  gesture: GestureType;
  id: number;
  side: 'left' | 'right';
}

export interface Star {
  x: number;
  y: number;
  z: number;
  targetX: number;
  targetY: number;
  targetZ: number;
  vx: number;
  vy: number;
  vz: number;
  baseSize: number;
  hue: number;
  brightness: number;
  opacity: number;
  history: { x: number; y: number; z: number }[];
  connectedTo?: number[];
}

export type GestureType = 'none' | 'point' | 'fist' | 'open' | 'peace' | 'ok' | 'rock' | 'spiderman';

export interface CosmicTheme {
  name: string;
  primaryHue: number;
  secondaryHue: number;
  nebulaColors: string[];
  starCount: number;
}
