export const SWING_CODE = String.raw`all(x => x.pastel())

setcps(85/60/4)

function piano() {
  return stack(
    chord("<Gmaj9 F#m9 Em9 [Em9 Bm7 Gmaj9@2 Gmaj9 Bm7 Em9@2]>").voicing()
      .velocity(rand.range(.55, .8))
      .release(1.2)
      .gain(.6),
    chord("<Gmaj9 F#m9 Em9 [Em9 Bm7 Gmaj9@2 Gmaj9 Bm7 Em9@2]>").voicing()
      .struct("~ ~ x ~ ~ x ~ ~ ~ ~ x ~ ~ ~ x ~")
      .degradeBy(.25)
      .velocity(rand.range(.3, .55))
      .gain(.35),
    note("<[g5 f#5 d5 b4 ~@12] ~ [e5 d5 b4 g4 ~@12] ~>")
      .velocity(rand.range(.35, .55))
      .gain(.35),
  )
    .s("piano")
    .swingBy(1/6, 4)
    .late(rand.range(0, .004))
    .room(.12).size(.3)
}

function rhodes() {
  return chord("<Gmaj9 F#m9 Em9 [Em9 Bm7 Gmaj9@2 Gmaj9 Bm7 Em9@2]>").voicing()
    .s("gm_epiano1")
    .struct("x ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~")
    .attack(.05).release(1.5)
    .lpf(3500)
    .room(.15).size(.3)
    .gain(.25)
}

function sax() {
  return note("<[~ [f#4 f#4] [f#4 f#4] [f#4 f#4]] [[f#4 e4 ~@2] [e4@2 e4] [f#4@2 e4] [b3@2 b3]] [~ [a3 b3] [d4 d4] [d4 b3]] [[d4 b3@3] [b3@2 d4] [e4@2 d4] [b3 b3]] [[~ f#3] [a3 b3] [d4 a4] [f#4 d4]] [[f#4 e4 d4@2] [e4@2 e4] [f#4@2 e4] [b3@2 b3]] [~ [a3 b3] d4 [d4@2 b3]] [d4 [b3@2 d4] [e4@2 d4] [b3@2 b3]]>")
    .add(note(12))
    .s("gm_alto_sax")
    .velocity(.65)
    .gain(.5)
    .superimpose(x => x.add(note(-12)).s("gm_tenor_sax").gain(.22))
    .attack(.05).release(.7)
    .vib(5).vibmod(.15)
    .sometimesBy(.3, x => x.penv(-1).pdecay(.1))
    .lpf(4500)
    .delay(.1).delaytime(.35).delayfeedback(.15)
    .late(rand.range(0, .004))
    .room(.2).size(.4)
}

function horns() {
  return chord("<Gmaj9 F#m9 Em9 [Em9 Bm7 Gmaj9@2 Gmaj9 Bm7 Em9@2]>").voicing()
    .struct("<[~ ~ ~ ~ ~ ~ ~ x] ~ [~ ~ ~ ~ ~ ~ [x x] ~] ~>")
    .s("gm_brass_section")
    .attack(.01).decay(.3).sustain(.4).release(.3)
    .lpf(4500)
    .late(rand.range(0, .004))
    .room(.15).size(.3)
    .gain(.4)
}

function bass() {
  return stack(
    note("<[g2@2 ~ d3 f#3 d3 b2 g2] [f#2@2 ~ c#3 e3 c#3 a2 f2] [e2@2 ~ b2 d3 e3 d3 b2] [e2 f#2 g2@2 g2 f#2 e2 f#2]>")
      .s("gm_acoustic_bass")
      .velocity(rand.range(.7, .95))
      .gain(.85),
    note("<[g2@2 ~ d3 f#3 d3 b2 g2] [f#2@2 ~ c#3 e3 c#3 a2 f2] [e2@2 ~ b2 d3 e3 d3 b2] [e2 f#2 g2@2 g2 f#2 e2 f#2]>")
      .add(note(-12))
      .s("sine")
      .decay(.45).sustain(0)
      .gain(.3),
    note("<~ ~ ~ [~@4 b3 d4 f#4 e4]>")
      .s("gm_electric_bass_finger")
      .lpf(2500)
      .gain(.55),
  )
    .swingBy(1/6, 4)
    .late(rand.range(0, .004))
}

function kick() {
  return s("bd ~ ~ ~ ~ ~ ~ bd ~ ~ bd ~ ~ ~ ~ <~ bd>")
    .lpf(2500)
    .shape(.25)
    .velocity(rand.range(.8, 1))
    .gain(1.15)
    .swingBy(1/6, 4)
    .late(rand.range(0, .004))
}

function snare() {
  return stack(
    s("~ ~ ~ ~ sd ~ ~ ~ ~ ~ ~ ~ sd ~ ~ ~")
      .velocity(rand.range(.85, 1))
      .gain(.9),
    s("~ ~ ~ ~ ~ ~ ~ sd? ~ ~ ~ ~ ~ ~ ~ sd?")
      .velocity(rand.range(.15, .3))
      .gain(.5),
  )
    .lpf(5000)
    .room(.08).size(.2)
    .swingBy(1/6, 4)
    .late(rand.range(0, .004))
}

function ride() {
  return s("rd [rd@2 rd] rd [rd@2 rd]").bank("RolandTR909")
    .velocity("[.9 .6 .5 .8 .6 .5]")
    .hpf(3000).lpf(7000)
    .gain(.16)
    .late(rand.range(0, .004))
}

function hihatFoot() {
  return s("~ hh ~ hh")
    .lpf(4500)
    .velocity(rand.range(.5, .7))
    .gain(.2)
    .late(rand.range(0, .004))
}

stack(
  piano(),
  rhodes(),
  sax(),
  horns(),
  bass(),
  kick(),
  snare(),
  ride(),
  hihatFoot(),
)`;
