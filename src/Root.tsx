import { Composition } from "remotion";
import { MyComposition } from "./Composition";
import { DeletedDb } from "./DeletedDb";
import { DancingHead, DancingHeadWhite, DURATION, FPS } from "./DancingHead";
import { ParkWalk, PARK_FRAMES } from "./ParkWalk";
import { Avatar3D, AVATAR_H, AVATAR_W } from "./Avatar3D";
import { SamaPanjang, SAMA_FRAMES } from "./SamaPanjang";
import { MySwag, SWAG_FRAMES } from "./MySwag";
import { TheHell, HELL_FRAMES } from "./TheHell";
import { DiskoNeraka, DISKO_FRAMES } from "./DiskoNeraka";
import { Rockstar, ROCKSTAR_FRAMES } from "./Rockstar";
import { Makan, MAKAN_FRAMES } from "./Makan";
import { ThreePoint, THREEPOINT_FRAMES } from "./ThreePoint";
import { Enak, ENAK_FRAMES } from "./Enak";
import { Muria, MURIA_FRAMES } from "./Muria";
import { Sleting, SLETING_FRAMES } from "./Sleting";
import { Checklist, CHECKLIST_FRAMES } from "./Checklist";
import { Pfp } from "./Pfp";
import { ClayPortrait, PORTRAIT_H, PORTRAIT_W } from "./ClayPortrait";
import { StickerCard, STICKER_SIZE } from "./Stickers";
import { ParkReel, PARK_REEL_FRAMES, TriumphantReel, TRI_REEL_FRAMES, PabloReel, PABLO_FRAMES, SwingReel, SWING_FRAMES, MenaceReel, MENACE_FRAMES } from "./Reels";

export const RemotionRoot: React.FC = () => {
  return (
    <>
      <MyComposition />
      <Composition
        id="DeletedDb"
        component={DeletedDb}
        durationInFrames={330}
        fps={30}
        width={1080}
        height={1920}
      />
      <Composition
        id="DancingHead"
        component={DancingHead}
        durationInFrames={DURATION}
        fps={FPS}
        width={1080}
        height={1920}
      />
      <Composition
        id="DancingHeadYT"
        component={DancingHead}
        durationInFrames={DURATION}
        fps={FPS}
        width={1440}
        height={1080}
      />
      <Composition
        id="DancingHeadWhite"
        component={DancingHeadWhite}
        durationInFrames={DURATION}
        fps={FPS}
        width={1080}
        height={1920}
      />
      <Composition
        id="DancingHeadWhiteYT"
        component={DancingHeadWhite}
        durationInFrames={DURATION}
        fps={FPS}
        width={1440}
        height={1080}
      />
      <Composition
        id="ParkWalk"
        component={ParkWalk}
        durationInFrames={PARK_FRAMES}
        fps={FPS}
        width={1440}
        height={1080}
      />
      <Composition
        id="ParkWalkFront"
        component={ParkWalk}
        defaultProps={{ front: true }}
        durationInFrames={PARK_FRAMES}
        fps={FPS}
        width={1440}
        height={1080}
      />
      <Composition
        id="ParkWalkFrontVertical"
        component={ParkWalk}
        defaultProps={{ front: true }}
        durationInFrames={PARK_FRAMES}
        fps={FPS}
        width={1080}
        height={1920}
      />
      <Composition
        id="ParkWalkVertical"
        component={ParkWalk}
        durationInFrames={PARK_FRAMES}
        fps={FPS}
        width={1080}
        height={1920}
      />
      <Composition
        id="ParkReel"
        component={ParkReel}
        durationInFrames={PARK_REEL_FRAMES}
        fps={FPS}
        width={1080}
        height={1920}
      />
      <Composition
        id="TriumphantReel"
        component={TriumphantReel}
        durationInFrames={TRI_REEL_FRAMES}
        fps={FPS}
        width={1080}
        height={1920}
      />
      <Composition
        id="TriumphantJakarta"
        component={TriumphantReel}
        defaultProps={{ jakarta: true, music: false }}
        durationInFrames={TRI_REEL_FRAMES}
        fps={FPS}
        width={1080}
        height={1920}
      />
      <Composition
        id="PabloPicasso"
        component={PabloReel}
        defaultProps={{ jakarta: true, music: true }}
        durationInFrames={PABLO_FRAMES}
        fps={FPS}
        width={1080}
        height={1920}
      />
      <Composition
        id="SwingGibbs"
        component={SwingReel}
        defaultProps={{ jazz: true, music: true }}
        durationInFrames={SWING_FRAMES}
        fps={FPS}
        width={1080}
        height={1920}
      />
      <Composition
        id="Menace"
        component={MenaceReel}
        defaultProps={{ bronx: true, music: true }}
        durationInFrames={MENACE_FRAMES}
        fps={FPS}
        width={1080}
        height={1920}
      />
      <Composition
        id="SamaPanjang"
        component={SamaPanjang}
        durationInFrames={SAMA_FRAMES}
        fps={FPS}
        width={1080}
        height={1920}
      />
      <Composition
        id="MySwag"
        component={MySwag}
        durationInFrames={SWAG_FRAMES}
        fps={FPS}
        width={1080}
        height={1920}
      />
      <Composition
        id="TheHell"
        component={TheHell}
        durationInFrames={HELL_FRAMES}
        fps={FPS}
        width={1080}
        height={1920}
      />
      <Composition
        id="DiskoNeraka"
        component={DiskoNeraka}
        durationInFrames={DISKO_FRAMES}
        fps={FPS}
        width={1080}
        height={1920}
      />
      <Composition
        id="Rockstar"
        component={Rockstar}
        durationInFrames={ROCKSTAR_FRAMES}
        fps={FPS}
        width={1080}
        height={1920}
      />
      <Composition id="Makan" component={Makan} durationInFrames={MAKAN_FRAMES} fps={FPS} width={1080} height={1920} />
      <Composition id="ThreePoint" component={ThreePoint} durationInFrames={THREEPOINT_FRAMES} fps={FPS} width={1080} height={1920} />
      <Composition id="Muria" component={Muria} durationInFrames={MURIA_FRAMES} fps={FPS} width={1080} height={1920} />
      <Composition id="Enak" component={Enak} durationInFrames={ENAK_FRAMES} fps={FPS} width={1080} height={1920} />
      <Composition id="Sleting" component={Sleting} durationInFrames={SLETING_FRAMES} fps={FPS} width={1080} height={1920} />
      <Composition id="Checklist" component={Checklist} durationInFrames={CHECKLIST_FRAMES} fps={FPS} width={1080} height={1920} />
      <Composition id="Pfp" component={Pfp} durationInFrames={60} fps={FPS} width={1080} height={1920} />
      <Composition
        id="Avatar3D"
        component={Avatar3D}
        durationInFrames={1}
        fps={FPS}
        width={AVATAR_W}
        height={AVATAR_H}
      />
      <Composition
        id="ClayPortrait"
        component={ClayPortrait}
        durationInFrames={1}
        fps={FPS}
        width={PORTRAIT_W}
        height={PORTRAIT_H}
      />
      <Composition
        id="Sticker"
        component={StickerCard}
        defaultProps={{ index: 0 }}
        durationInFrames={1}
        fps={FPS}
        width={STICKER_SIZE}
        height={STICKER_SIZE}
      />
    </>
  );
};
