export const PABLO_CODE = String.raw`all(x => x.pastel())

setcps(72/60/4)

const silence   = "<1 [1 1 1 0] 1!3 [1 1 1 1 1 1 1 0] 1!11 0>"   // church gaps before each drop, out on the final bar
const slowDrums = "<0!2 1!3 [1 0] 0!12>"                        // slow section: bars 3–6, ends mid-bar 6
const build     = "<0!5 [0 0 0 0 1 1 1 0] 0!12>"                // snare roll, second half of bar 6
const fastOn    = "<0!6 1!10 0!2>"                              // high-tempo section: bars 7–16
const solo      = "<0!8 1!8 0!2>"                               // synth lead: bars 9–16, your 4-bar melody looped twice
const finalOn   = "<0!17 1>"                                    // final Dbmaj9 "Amen" chord on bar 18

function organ() {
  return chord("<Gbmaj9 Fm7 Ebm9 Ab7>").voicing()
    .s("gm_drawbar_organ")
    .attack(.1).release(.8)
    .room(.7).size(.9)
    .gain(.35)
}

function piano() {
  return chord("<Gbmaj9 Fm7 Ebm9 Ab7>").voicing()
    .s("piano")
    .struct("x ~ ~ x ~ ~ x ~ ~ ~ x ~ x ~ ~ ~")
    .velocity("[.9 .6 .7 .5 .8]")
    .room(.5)
    .gain(.5)
}

function choirChops() {
  return n(BACKTICK<
    [4 ~ 4 ~ [5 4] ~ 2 ~]
    [~ 4 ~ ~ [2 2] ~ 1 ~]
    [1 ~ ~ 2 ~ 1 ~ 0]
    [[4 4 4] ~ ~ ~ 4 ~ ~ ~]
  >BACKTICK)
    .scale("Db4:major")
    .s("gm_choir_aahs")
    .decay(.4).sustain(.4)
    .room(.8).size(.9)
    .delay(.25).delaytime(.21).delayfeedback(.3)
    .gain(.6)
}

function choirPad() {
  return chord("<Gbmaj9 Fm7 Ebm9 Ab7>").voicing()
    .s("gm_choir_aahs")
    .attack(.6).release(1.5)
    .lpf(2500)
    .room(.9).size(.95)
    .gain(.25)
}

function finalChord() {
  return chord("Dbmaj9").voicing()
    .s("gm_drawbar_organ")
    .gain(.4)
    .superimpose(x => x.s("gm_choir_aahs").gain(.35), x => x.s("piano").gain(.45))
    .attack(.05).release(4)
    .room(.9).size(.95)
    .mask(finalOn)
}

function kick() {
  return stack(
    s("bd ~ ~ ~ ~ ~ ~ ~ ~ ~ bd ~ ~ ~ <~ bd> ~").bank("RolandTR808")
      .speed(.85).lpf(700)
      .shape(.55).gain(1.6),
    s("bd ~ ~ ~ ~ ~ ~ ~ ~ ~ bd ~ ~ ~ <~ bd> ~").bank("RolandTR909")
      .speed(.7).lpf(400)
      .gain(.9),
  ).mask(slowDrums)
}

function hats() {
  return s("hh*4").bank("RolandTR808")
    .lpf(5000)
    .gain(.2)
    .mask(slowDrums)
}

function clap() {
  return stack(
    s("~ ~ ~ ~ sd ~ ~ ~ ~ ~ ~ ~ sd ~ ~ ~").bank("RolandTR808")
      .speed(.75).lpf(1800)
      .shape(.4).gain(1.1),
    s("~ ~ ~ ~ cp ~ ~ ~ ~ ~ ~ ~ cp ~ ~ ~").bank("RolandTR909")
      .speed(.85).lpf(2500)
      .gain(.6),
    s("~ ~ ~ ~ lt ~ ~ ~ ~ ~ ~ ~ lt ~ ~ ~").bank("RolandTR808")
      .speed(.8)
      .gain(.7),
  )
    .room(.6).size(.8)
    .mask(slowDrums)
}

function bass808() {
  return n("[0 ~ ~ ~ ~ ~ ~ 0 ~ ~ 0 ~ ~ ~ ~ ~]")
    .add("<3 2 1 4>")
    .scale("Db1:major")
    .s("sine")
    .decay(1.6).sustain(0)
    .shape(.7)
    .gain(.95)
    .mask(slowDrums)
}

function snareRoll() {
  return s("sd*32").bank("RolandTR808")
    .speed(saw.range(.7, 1.3))
    .lpf(saw.range(800, 6000))
    .gain(saw.range(.2, 1.1))
    .mask(build)
}

function riser() {
  return s("white")
    .struct("<~!5 x ~!12>")
    .attack(3).release(.05)
    .hpf(saw.range(300, 8000))
    .gain(.18)
}

function kickFast() {
  return stack(
    s("[bd ~ ~ bd ~ ~ ~ ~ ~ ~ bd ~ ~ bd ~ ~]*2").bank("RolandTR808")
      .speed(.85).lpf(800)
      .shape(.6).gain(1.6),
    s("[bd ~ ~ bd ~ ~ ~ ~ ~ ~ bd ~ ~ bd ~ ~]*2").bank("RolandTR909")
      .speed(.7).lpf(400)
      .gain(.9),
  ).mask(fastOn)
}

function clapFast() {
  return stack(
    s("[~ ~ ~ ~ sd ~ ~ ~ ~ ~ ~ ~ sd ~ ~ ~]*2").bank("RolandTR808")
      .speed(.8).lpf(2200)
      .shape(.45).gain(1.1),
    s("[~ ~ ~ ~ cp ~ ~ ~ ~ ~ ~ ~ cp ~ ~ ~]*2").bank("RolandTR909")
      .speed(.9).lpf(3000)
      .gain(.6),
  )
    .room(.4).size(.6)
    .mask(fastOn)
}

function hatsFast() {
  return s("hh*16").bank("RolandTR808")
    .sometimesBy(.2, x => x.ply("<2 3>"))
    .lpf(7000)
    .gain("[.4 .22]*8")
    .mask(fastOn)
}

function bass808Fast() {
  return n("[0 ~ ~ 0 ~ ~ 7 ~ ~ ~ 0 ~ 0 ~ ~ ~]*2")
    .add("<3 2 1 4>")
    .scale("Db1:major")
    .s("sine")
    .decay(.7).sustain(0)
    .shape(.75)
    .gain(.95)
    .mask(fastOn)
}

function synthLead() {
  return n("<[9 ~ 8 7 ~ ~ 6 ~] [7 ~ ~ ~ 4 ~ 5 ~] [6 ~ 5 4 ~ 2 ~ ~] [4 ~ ~ ~ ~ ~ ~ ~]>")
    .scale("Db4:major")
    .s("sawtooth")
    .vib(5).vibmod(.3)
    .lpf(3000).lpq(4)
    .shape(.4)
    .delay(.4).delaytime(.31).delayfeedback(.45)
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

  finalChord(),

  kick(),
  hats(),
  clap(),
  bass808(),

  snareRoll(),
  riser(),

  kickFast(),
  clapFast(),
  hatsFast(),
  bass808Fast(),
  synthLead(),
)`.split("BACKTICK").join("`");
