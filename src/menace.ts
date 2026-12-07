export const MENACE_CODE = String.raw`all(x => x.pastel())

setcps(145/60/4)

const drums      = "<0!7 [1 1 1 0] 1!32 0!8 1!24>"    // intro 1–8 (silent last beat), drums 9–40, breakdown 41–48, back 49–72
const bassOn     = "<0!8 1!32 0!8 1!24>"              // 808 rides with the drums
const stompOn    = "<0!8 1!64>"                       // low stomp from the drop on, stays through the breakdown
const highLoopOn = "<0!24 1!48>"                      // high-pitched loop enters after 16 bars of beat (bar 25)
const brassOn    = "<0!56 1!16>"                      // brass + reverse brass on the outro stretch (57–72)

function strings() {
  return note("[[eb3,gb3,bb3]@3 [eb3,f3,ab3,b3]@3 [d3,f3,ab3,bb3]@2]/2")
    .struct("x ~ ~ x ~ ~ x ~ x ~ ~ x ~ ~ x ~")
    .s("gm_string_ensemble_1")
    .gain(.45)
    .superimpose(x => x.add(note(-12)).s("gm_cello").gain(.25))
    .attack(.02).decay(.3).sustain(.35).release(.25)
    .lpf("<600 900 1400 2000 3500!68>")
    .room(.4).size(.65)
}

function adlibs() {
  return note(BACKTICK<
    [~@14 [bb4 bb4]@2]
    [~@10 f4@4 ~@2]
    [~@12 ab4 ~ eb4@2]
    [~@8 d5@2 ~@2 bb4@4]
  >BACKTICK)
    .s("gm_choir_aahs")
    .gain(.3)
    .superimpose(
      x => x.add(note(-12)).gain(.2),
      x => x.add(note(12)).gain(.1),
      x => x.add(note(.12)).late(.01).gain(.2),
    )
    .attack(.02).release(.9)
    .penv(3).pdecay(.2)
    .vib(6).vibmod(.15)
    .shape(.25)
    .hpf(250).lpf(6000)
    .delay(.6).delaytime(.3125).delayfeedback(.65)
    .pan(rand.range(.25, .75))
    .room(1).size(.99)
}

function highLoop() {
  return note("[[eb6 gb6 bb6 gb6] [eb6 gb6 bb6 gb6] [eb6 gb6 bb6 gb6] [f6 ab6 b6 ab6] [f6 ab6 b6 ab6] [f6 ab6 b6 ab6] [d6 f6 ab6 f6] [d6 f6 ab6 f6]]/2")
    .s("triangle")
    .decay(.08).sustain(0)
    .hpf(1500)
    .pan(sine.range(.25, .75).slow(2))
    .delay(.25).delaytime(.3125).delayfeedback(.3)
    .gain(.13)
    .mask(highLoopOn)
}

function brass() {
  return note("[[eb4,gb4,bb4]@3 [eb4,f4,ab4,b4]@3 [d4,f4,ab4,bb4]@2]/2")
    .struct("<[x ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ x ~ ~ ~] [~ ~ ~ ~ ~ ~ ~ ~ x ~ ~ ~ ~ ~ ~ ~]>")
    .s("gm_brass_section")
    .attack(.01).decay(.35).sustain(.3).release(.3)
    .room(.5)
    .gain(.5)
    .mask(brassOn)
}

function reverseBrass() {
  return note("[[eb4,gb4,bb4]@3 [eb4,f4,ab4,b4]@3 [d4,f4,ab4,bb4]@2]/2")
    .early(1/4)
    .struct("<[~@8 x@4 ~@4] [~@4 x@4 ~@4 x@4]>")
    .s("gm_brass_section")
    .attack(.38).sustain(1).release(.01)
    .hpf(400)
    .room(.3)
    .gain(.35)
    .mask(brassOn)
}

function kick() {
  const pattern = "<[bd ~ ~ bd ~ ~ bd ~ ~ ~ bd ~ ~ ~ ~ ~] [bd ~ ~ bd ~ ~ bd ~ ~ bd ~ ~ bd ~ ~ ~] [bd ~ bd ~ ~ bd ~ ~ ~ bd ~ bd ~ ~ bd ~] [bd ~ ~ bd ~ ~ bd ~ ~ ~ bd ~ bd ~ ~ ~]>"
  return stack(
    s(pattern).bank("RolandTR808")
      .speed(.9).lpf(1500)
      .shape(.75)
      .gain(1.8),
    s(pattern).bank("RolandTR909")
      .speed(.85).hpf(150)
      .shape(.5)
      .gain(.9),
  ).mask(drums)
}

function snare() {
  return stack(
    s("~ ~ ~ ~ ~ ~ ~ ~ sd ~ ~ ~ ~ ~ ~ ~").bank("RolandTR808")
      .shape(.6)
      .gain(1.35),
    s("~ ~ ~ ~ ~ ~ ~ ~ cp ~ ~ ~ ~ ~ ~ ~").bank("RolandTR909")
      .shape(.4)
      .gain(1.1),
    s("~ ~ ~ ~ ~ ~ ~ ~ cp ~ ~ ~ ~ ~ ~ ~").bank("RolandTR808")
      .late(.006)
      .gain(.85),
    s("~ ~ ~ ~ ~ ~ ~ ~ sd ~ ~ ~ ~ ~ ~ ~").bank("RolandTR909")
      .shape(.5)
      .gain(.8),
    s("<[~ ~ ~ ~ sd ~ ~ sd ~ ~ ~ sd ~ ~ sd ~] [~ ~ ~ ~ sd ~ ~ sd ~ ~ sd ~ ~ sd ~ sd] [~ ~ ~ sd ~ ~ sd ~ ~ ~ sd ~ sd ~ ~ sd] [~ ~ ~ ~ sd ~ ~ sd ~ ~ ~ sd ~ sd [sd sd] [sd sd]]>").bank("RolandTR808")
      .shape(.4)
      .velocity(rand.range(.55, 1))
      .gain(.6),
  )
    .room(.25).size(.4)
    .mask(drums)
}

function stomp() {
  return s("~ ~ ~ ~ ~ ~ ~ ~ bd ~ ~ ~ ~ ~ ~ ~").bank("RolandTR909")
    .speed(.55)
    .lpf(350)
    .shape(.55)
    .room(.4).size(.6)
    .gain(1.25)
    .mask(stompOn)
}

function hats() {
  return s(BACKTICK<
    [hh hh hh hh hh hh hh [hh hh] hh hh hh hh hh hh hh hh]
    [hh hh hh hh hh hh hh hh hh hh hh [hh hh] [hh hh] hh hh hh]
    [hh hh hh [hh hh] hh hh hh hh hh hh hh hh hh hh [hh hh hh] hh]
    [hh hh hh hh hh [hh hh] hh hh hh hh hh hh [hh hh] [hh hh] [hh hh] [hh hh]]
  >BACKTICK).bank("RolandTR808")
    .gain("[.7 .32 .45 .32]*4")
    .lpf(9000)
    .pan(sine.range(.4, .6).fast(2))
    .mask(drums)
}

function openHat() {
  return s("~ ~ ~ <~ oh>").bank("RolandTR808")
    .gain(.38).cut(1)
    .mask(drums)
}

function bass808() {
  return n("<[0 ~ ~ 0 ~ ~ 0 ~ ~ ~ 0 ~ ~ ~ ~ ~] [0 ~ ~ 0 ~ ~ 0 ~ ~ 0 ~ ~ 7 ~ ~ ~] [0 ~ 0 ~ ~ 0 ~ ~ ~ 0 ~ 7 ~ ~ 0 ~] [0 ~ ~ 0 ~ ~ 0 ~ ~ ~ 0 ~ 7 ~ ~ ~]>")
    .add("[0@6 4@2]/2")
    .scale("Eb1:harmonic:minor")
    .s("sine")
    .decay(1.1).sustain(0)
    .sometimesBy(.35, x => x.penv(7).pdecay(.12))
    .shape(.7)
    .gain(.95)
    .mask(bassOn)
}

stack(
  strings(),
  adlibs(),
  highLoop(),
  brass(),
  reverseBrass(),
  kick(),
  snare(),
  stomp(),
  hats(),
  openHat(),
  bass808(),
)`.split("BACKTICK").join("`");
