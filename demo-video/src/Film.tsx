import React from 'react';
import { AbsoluteFill, Sequence } from 'remotion';
import { SCENES, sceneFrame, DURATION, C, Ground } from './theme';
import { CaptionPlate, FontFaces, Grain, Instrument } from './components/ui';
import { Scene1, Scene2, Scene3, Scene4 } from './scenes/scenesA';
import { Scene5, Scene6, Scene7, Scene8 } from './scenes/scenesB';
import captions from '../assets/audio/captions.json';

const VO_OFFSET = 0.35; // seconds of air before the first word of each scene

const SCENE_COMPONENTS: Record<number, React.FC> = {
  1: Scene1, 2: Scene2, 3: Scene3, 4: Scene4, 5: Scene5, 6: Scene6, 7: Scene7, 8: Scene8,
};

export const Film: React.FC = () => {
  const captionFor = (sceneId: number) => captions.filter((c) => c.scene === sceneId);
  return (
    <AbsoluteFill style={{ background: C.dark }}>
      <FontFaces />
      {SCENES.map((scene) => {
        const Component = SCENE_COMPONENTS[scene.id];
        const { from, durationInFrames } = sceneFrame(scene);
        return (
          <Sequence key={scene.id} from={from} durationInFrames={durationInFrames} name={`scene-${scene.id}`}>
            <Component />
          </Sequence>
        );
      })}
      {SCENES.map((scene) => {
        const { from } = sceneFrame(scene);
        return captionFor(scene.id).map((caption) => (
          <Sequence
            key={`${scene.id}-${caption.index}`}
            from={from + Math.round((VO_OFFSET + caption.startSec) * 30)}
            durationInFrames={Math.max(1, Math.round((caption.endSec - caption.startSec) * 30))}
            name={`caption-${scene.id}-${caption.index}`}
          >
            <CaptionPlate
              text={(caption as unknown as { display?: string }).display ?? caption.text}
              from={0}
              to={Math.round((caption.endSec - caption.startSec) * 30)}
              ground={'dark'}
              accent={scene.accent === 'amber' ? C.amber : scene.accent === 'crimson' ? C.crimson : C.emerald}
            />
          </Sequence>
        ));
      })}
      {SCENES.map((scene) => {
        const { from, durationInFrames } = sceneFrame(scene);
        return (
          <Sequence key={`inst-${scene.id}`} from={from} durationInFrames={durationInFrames} name={`instrument-${scene.id}`}>
            <Instrument ground="dark" fade={scene.id === 8 ? 0 : 1} />
          </Sequence>
        );
      })}
      <Grain />
    </AbsoluteFill>
  );
};
