import React from 'react';
import { Composition } from 'remotion';
import { DURATION, FPS, HEIGHT, WIDTH } from './theme';
import { Film } from './Film';

export const RemotionRoot: React.FC = () => (
  <Composition
    id="MarrowDemo"
    component={Film}
    durationInFrames={DURATION}
    fps={FPS}
    width={WIDTH}
    height={HEIGHT}
  />
);
