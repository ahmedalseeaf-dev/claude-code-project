import { Composition } from "remotion";
import { Reel, reelLength } from "./Reel";
import { ReelProps } from "./types";
import { FPS } from "./theme";
import { KidRun, KidRunProps, kidRunLength } from "./KidRun";

const empty: ReelProps = { scenes: [], info: { hours: "", address: "", phone: "" }, endCardSeconds: 3 };

export const Root = () => (
  <>
  <Composition
    id="KidRun"
    component={KidRun}
    width={1080}
    height={1920}
    fps={FPS}
    durationInFrames={90}
    defaultProps={{} as KidRunProps}
    calculateMetadata={({ props }) => ({ durationInFrames: kidRunLength(props).total })}
  />
  <Composition
    id="Reel"
    component={Reel}
    width={1080}
    height={1920}
    fps={FPS}
    durationInFrames={90}
    defaultProps={empty}
    calculateMetadata={({ props }) => ({ durationInFrames: Math.max(30, reelLength(props).total) })}
  />
  </>
);
