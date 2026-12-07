export const BEAT_CODE = String.raw`setcps(140/60/4)

const silence  = "<1!23 [1 1 1 1 1 1 1 0] 1!23 [1 1 1 1 1 1 1 0] 1!15 [1 1 1 1 1 1 1 0] 1!8>" // gaps before each drop
const grooveA  = "<0!8 1!15 [1 1 0 0] 0!8 1!15 [1 1 0 0] 0!24>"                               // verses, end mid-bar
const hookB    = "<0!24 1!8 0!16 1!8 0!8 1!8>"                                                 // the three hooks
const build    = "<0!23 [0 0 0 0 1 1 1 0] 0!23 [0 0 0 0 1 1 1 0] 0!15 [0 0 0 0 1 1 1 0] 0!8>" // snare rolls on 24, 48, 64
const padOn    = "<1!8 0!16 1!8 0!16 1!24>"                                                    // intro, hooks, bridge
const organOn  = "<0!24 1!8 0!16 1!24>"                                                        // hooks + bridge
const chopsOn  = "<0!32 1!40>"                                                                 // chops from verse 2 on
const leadGain = "<.15!8 .2!16 .32!8 .17!16 .32!8 .22!8 .34!8>"                                // lead all the way: soft intro/verses, full on hooks
const pianoLpf = "<700!4 1500!4 5000!64>"                                                      // intro filter opening up
const prog     = "<Bbm9 Eb9 Abmaj9 Fm9>"                                                       // ii – V – I – vi
const roots    = "<1 -3 0 -2>"                                                                 // Bb, Eb, Ab, F in Ab major

function piano() {
  return stack(
    chord(prog).voicing()
      .struct("x ~ ~ x ~ ~ x ~ ~ ~ x ~ x ~ ~ ~")
      .velocity("[.9 .6 .8 .5 .7]")
      .gain(.45),
    n("[~ ~ 4 ~ ~ ~ 6 7 ~ ~ ~ ~ 9 ~ 7 ~]")
      .add(roots)
      .scale("Ab4:major")
      .gain(.35),
  )
    .s("piano")
    .lpf(pianoLpf)
    .room(.35)
}

function organ() {
  return chord(prog).voicing()
    .s("gm_drawbar_organ")
    .attack(.15).release(.8)
    .room(.6).size(.8)
    .gain(.28)
    .mask(organOn)
}

function choirChops() {
  return n("<[~ ~ ~ ~ ~ ~ ~ ~ 9 ~ 7 ~ 9 ~ ~ ~] [~ ~ ~ ~ ~ ~ ~ ~ 7 ~ 6 4 ~ ~ ~ ~] [~ ~ ~ ~ ~ ~ ~ ~ 9 ~ 11 ~ 9 ~ 7 ~] [~ ~ ~ ~ ~ ~ ~ ~ [6 6] ~ 4 ~ ~ ~ ~ ~]>")
    .scale("Ab4:major")
    .s("gm_choir_aahs")
    .decay(.3).sustain(.3)
    .room(.7).size(.85)
    .delay(.25).delaytime(.32).delayfeedback(.3)
    .gain(.6)
    .mask(chopsOn)
}

function choirPad() {
  return chord(prog).voicing()
    .add(note(12))
    .s("gm_choir_aahs")
    .attack(.5).release(1.5)
    .lpf(3500)
    .room(.9).size(.95)
    .gain(.3)
    .mask(padOn)
}

function kick() {
  const pattern = "bd ~ ~ bd ~ ~ ~ ~ ~ ~ bd ~ ~ ~ <~ bd> ~"
  return stack(
    s(pattern).bank("RolandTR808")
      .speed(.9).lpf(900)
      .shape(.5).gain(1.5),
    s(pattern).bank("RolandTR909")
      .speed(.8).lpf(500)
      .gain(.8),
  ).mask(grooveA)
}

function clap() {
  return stack(
    s("~ ~ ~ ~ sd ~ ~ ~ ~ ~ ~ ~ sd ~ ~ ~").bank("RolandTR808")
      .speed(.85).lpf(3500)
      .shape(.4).gain(1.1),
    s("~ ~ ~ ~ cp ~ ~ ~ ~ ~ ~ ~ cp ~ ~ ~").bank("RolandTR909")
      .lpf(6000)
      .gain(.75),
    s("<~ ~ ~ [~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ht mt lt lt]>").bank("RolandTR808")
      .speed(.9).gain(.65),
  )
    .room(.35).size(.6)
    .mask(grooveA)
}

function hats() {
  return s("hh*16").bank("RolandTR808")
    .sometimesBy(.08, x => x.ply(2))
    .lpf(9000)
    .gain("[.45 .2 .3 .2]*4")
    .mask(grooveA)
}

function bass808() {
  return n("[0 ~ ~ 0 ~ ~ ~ ~ ~ ~ 0 ~ ~ 7 ~ ~]")
    .add(roots)
    .scale("Ab1:major")
    .s("sine")
    .decay(.6).sustain(0)
    .shape(.6)
    .gain(.9)
    .mask(grooveA)
}

function snareRoll() {
  return s("sd*32").bank("RolandTR808")
    .speed(saw.range(.8, 1.6))
    .lpf(saw.range(1000, 9000))
    .gain(saw.range(.2, 1.1))
    .mask(build)
}

function riser() {
  return s("white")
    .struct("<~!23 x ~!23 x ~!15 x ~!8>")
    .attack(1.6).release(.05)
    .hpf(saw.range(300, 9000))
    .gain(.2)
}

function kickB() {
  const pattern = "bd ~ ~ bd ~ ~ ~ bd ~ ~ bd ~ ~ ~ <~ bd> ~"
  return stack(
    s(pattern).bank("RolandTR808")
      .speed(.9).lpf(900)
      .shape(.6).gain(1.6),
    s(pattern).bank("RolandTR909")
      .speed(.8).lpf(500)
      .gain(.9),
  ).mask(hookB)
}

function clapB() {
  return stack(
    s("~ ~ ~ ~ sd ~ ~ ~ ~ ~ ~ ~ sd ~ ~ <~ sd>").bank("RolandTR808")
      .speed(.85).lpf(3500)
      .shape(.45).gain(1.2),
    s("~ ~ ~ ~ cp ~ ~ ~ ~ ~ ~ ~ cp ~ ~ ~").bank("RolandTR909")
      .lpf(6000).gain(.9),
    s("~ ~ ~ ~ cp ~ ~ ~ ~ ~ ~ ~ cp ~ ~ ~").bank("RolandTR808")
      .late(.008).gain(.6),
    s("~ ~ ~ ~ lt ~ ~ ~ ~ ~ ~ ~ lt ~ ~ ~").bank("RolandTR808")
      .speed(.85).gain(.55),
  )
    .room(.5).size(.75)
    .mask(hookB)
}

function hatsB() {
  return s("hh*16").bank("RolandTR808")
    .sometimesBy(.22, x => x.ply("<2 3 2 4>"))
    .lpf(9000)
    .gain("[.5 .22 .32 .22]*4")
    .pan(sine.range(.4, .6).fast(2))
    .mask(hookB)
}

function bass808B() {
  return n("[0 ~ ~ 0 ~ ~ ~ 0 ~ ~ 0 ~ ~ 7 ~ <~ 5>]")
    .add(roots)
    .scale("Ab1:major")
    .s("sine")
    .decay(.8).sustain(0)
    .sometimesBy(.3, x => x.penv(5).pdecay(.1))
    .shape(.7)
    .gain(.95)
    .mask(hookB)
}

function synthLead() {
  return note(BACKTICK<
    [c5@6 db5@2 c5@4 bb4@4]
    [g4@8 f4@8]
    [eb5@6 c5@2 bb4@8]
    [ab4@4 g4@12]
    [f5@6 eb5@2 db5@4 c5@4]
    [db5@8 c5@4 bb4@4]
    [c5@4 eb5@4 e5@4 eb5@4]
    [c5@16]
  >BACKTICK)
    .s("sawtooth")
    .attack(.08).decay(.4).sustain(.7).release(.9)
    .vib(4).vibmod(.12)
    .lpf(1800).lpq(2)
    .shape(.2)
    .delay(.4).delaytime(.32).delayfeedback(.45)
    .room(.75).size(.9)
    .gain(leadGain)
}

stack(
  stack(
    piano(),
    organ(),
    choirChops(),
    choirPad(),
  ).mask(silence),

  kick(),
  clap(),
  hats(),
  bass808(),

  snareRoll(),
  riser(),

  kickB(),
  clapB(),
  hatsB(),
  bass808B(),
  synthLead(),
)`.split("BACKTICK").join("`");
