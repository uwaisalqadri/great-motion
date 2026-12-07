export const TRIUMPHANT_CODE = String.raw`setcps(96/60/4)

const silence = "<1!19 [1 1 1 1 1 1 1 0] 1!11 [1 1 1 1 1 1 1 0] 1!16>" // gaps before each drop
const padOn   = "<1!4 0!16 1!28>"                                       // choir pad: intro + second half
const chopsOn = "<0!12 1!32 0!4>"                                       // choir chops from bar 13
const grooveA = "<0!4 1!15 [1 1 0 0] 0!28>"                             // swung strut, ends mid-bar 20
const build   = "<0!19 [0 0 0 0 1 1 1 0] 0!11 [0 0 0 0 1 1 1 0] 0!16>" // snare rolls on bars 20 + 32
const halfB   = "<0!20 1!8 0!4 1!12 0!4>"                               // anthem, breakdown gap, final anthem
const solo    = "<0!24 1!4 0!4 1!12 0!4>"                               // lead: bars 25–28 + 33–44
const prog    = "<Abmaj9 Bb6 Gm7 Cm9>"             // IV – V – iii – vi
const roots   = "<3 4 2 -2>"                       // Ab, Bb, G, C in Eb major                     // Ab, Bb, G, C in Eb major

function organ() {
  return chord(prog).voicing()
    .s("gm_drawbar_organ")
    .attack(.2).release(1)
    .room(.6).size(.85)
    .gain(.32)
}

function piano() {
  return n("[0 2 4 7 4 7 9 11]")
    .add(roots)
    .scale("Eb4:major")
    .s("piano")
    .velocity("[.9 .5 .7 .5 .9 .5 .7 .6]")
    .swingBy(1/6, 4)
    .room(.4)
    .gain(.5)
}

function choirChops() {
  return n("<[~ ~ ~ ~ 4 ~ 5 7] [9 ~ ~ ~ ~ ~ ~ ~] [~ ~ ~ ~ 4 ~ 7 9] [11 ~ 9 ~ 11 ~ ~ ~]>")
    .scale("Eb4:major")
    .s("gm_choir_aahs")
    .decay(.4).sustain(.4)
    .room(.8).size(.9)
    .delay(.3).delaytime(.23).delayfeedback(.35)
    .gain(.65)
}

function choirPad() {
  return chord(prog).voicing()
    .add(note(12))
    .s("gm_choir_aahs")
    .attack(.6).release(2)
    .lpf(4000)
    .room(.95).size(.97)
    .gain(.35)
    .mask(padOn)
}

function kick() {
  const pattern = "bd ~ ~ bd ~ ~ bd ~ ~ ~ bd ~ ~ ~ ~ <~ bd>"
  return stack(
    s(pattern).bank("RolandTR808")
      .speed(.85).lpf(800)
      .shape(.55).gain(1.5),
    s(pattern).bank("RolandTR909")
      .speed(.75).lpf(450)
      .gain(.8),
  )
    .swingBy(1/6, 4)
    .mask(grooveA)
}

function clap() {
  return stack(
    s("~ ~ ~ ~ sd ~ ~ ~ ~ ~ ~ ~ sd ~ ~ ~").bank("RolandTR808")
      .speed(.8).lpf(2400)
      .shape(.4).gain(1.1),
    s("~ ~ ~ ~ cp ~ ~ ~ ~ ~ ~ ~ cp ~ ~ ~").bank("RolandTR909")
      .lpf(4000)
      .gain(.8),
    s("<~ [~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ lt mt ht]>").bank("RolandTR808")
      .speed(.9).gain(.7),                  // fill climbs UP now
  )
    .room(.5).size(.7)
    .mask(grooveA)
}

function hats() {
  return s("hh*8").bank("RolandTR808")
    .lpf(8000)
    .gain("[.45 .22]*4")
    .swingBy(1/6, 4)
    .mask(grooveA)
}

function bass808() {
  return n("[0 ~ 0 ~ ~ 2 ~ 4 ~ ~ 0 ~ ~ 4 ~ 6]")
    .add(roots)
    .scale("Eb1:major")
    .s("sine")
    .decay(.5).sustain(0)
    .shape(.6)
    .swingBy(1/6, 4)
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
    .struct("<~!7 x ~!8>")
    .attack(2.4).release(.05)
    .hpf(saw.range(300, 9000))
    .gain(.2)
}

function kickB() {
  const pattern = "[bd ~ ~] [~ ~ bd] [bd ~ ~] [~ bd ~]"
  return stack(
    s(pattern).bank("RolandTR808")
      .speed(.85).lpf(800)
      .shape(.6).gain(1.6),
    s(pattern).bank("RolandTR909")
      .speed(.7).lpf(450)
      .gain(.9),
  ).mask(halfB)
}

function clapB() {
  return stack(
    s("[~ ~ ~] [sd ~ ~] [~ ~ ~] [sd ~ <~ sd>]").bank("RolandTR808")
      .speed(.8).lpf(2400)
      .shape(.45).gain(1.2),
    s("[~ ~ ~] [cp ~ ~] [~ ~ ~] [cp ~ ~]").bank("RolandTR909")
      .lpf(5000).gain(.9),
    s("[~ ~ ~] [cp ~ ~] [~ ~ ~] [cp ~ ~]").bank("RolandTR808")
      .late(.008).gain(.6),                 // second clap a hair late = crowd clap
    s("[~ ~ ~] [lt ~ ~] [~ ~ ~] [lt ~ ~]").bank("RolandTR808")
      .speed(.8).gain(.6),
  )
    .room(.7).size(.9)
    .mask(halfB)
}

function hatsB() {
  return s("hh*12").bank("RolandTR808")
    .sometimesBy(.15, x => x.ply(2))
    .lpf(8000)
    .gain("[.45 .22 .3]*4")
    .mask(halfB)
}

function bass808B() {
  return n("[0 ~ ~] [~ ~ 0] [0 ~ ~] [~ 7 ~]")
    .add(roots)
    .scale("Eb1:major")
    .s("sine")
    .decay(1).sustain(0)
    .sometimesBy(.3, x => x.penv(5).pdecay(.12))   // slides
    .shape(.7)
    .gain(.95)
    .mask(halfB)
}

function synthLead() {
  return n(BACKTICK<
    [4 ~ ~ 5 ~ ~ 7 ~]   [9 ~ ~ ~ 7 ~ ~ ~]
    [4 ~ ~ 5 ~ ~ 7 ~]   [11 ~ ~ ~ 9 ~ 7 ~]
    [9 ~ ~ 11 ~ ~ 12 ~] [11 ~ 9 ~ 11 ~ ~ ~]
    [12 ~ ~ 11 ~ ~ 9 ~] [14 ~ ~ ~ ~ ~ ~ ~]
  >BACKTICK)
    .scale("Eb4:major")
    .s("sawtooth")
    .vib(5).vibmod(.15)
    .attack(.02)
    .lpf(4500).lpq(3)
    .shape(.35)
    .delay(.35).delaytime(.31).delayfeedback(.4)
    .room(.6)
    .gain(.3)
    .mask(solo)
}

stack(
  stack(
    piano(),
    organ(),
    choirChops(),
    choirPad(),
  ).mask(silence),

  // swung strut
  kick(),
  clap(),
  hats(),
  bass808(),

  // build
  snareRoll(),
  riser(),

  // triplet anthem
  kickB(),
  clapB(),
  hatsB(),
  bass808B(),
  synthLead(),
)`.split("BACKTICK").join("`");
