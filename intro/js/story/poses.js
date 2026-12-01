// Poses de los personajes (se suman a la pose base tras reset/idle). k = peso 0..1
export const pose = {
  reach(ch, k) {
    const J = ch.J;
    J.torso.rotation.x += 0.55 * k;
    J.armR.rotation.x -= 1.0 * k;
    J.armL.rotation.x -= 0.5 * k;
    J.head.rotation.x += 0.25 * k;
    J.hips.position.y -= 0.08 * k;
  },
  holdLetter(ch, k) {
    const J = ch.J;
    J.armR.rotation.x -= 1.3 * k; J.armR.rotation.z += 0.5 * k;
    J.armL.rotation.x -= 1.3 * k; J.armL.rotation.z -= 0.5 * k;
    J.head.rotation.x += 0.22 * k;
  },
  kneel(ch, k) {
    const J = ch.J;
    J.hips.position.y -= 0.2 * k;
    J.legL.rotation.x -= 1.35 * k;
    J.legR.rotation.x += 0.95 * k;
    J.torso.rotation.x += 0.12 * k;
  },
  sit(ch, k) {
    const J = ch.J;
    J.hips.position.y -= 0.3 * k;
    J.legL.rotation.x -= 1.45 * k; J.legR.rotation.x -= 1.45 * k;
    J.legL.rotation.z += 0.2 * k; J.legR.rotation.z -= 0.2 * k;
    J.torso.rotation.x -= 0.12 * k;
    J.armL.rotation.x += 0.35 * k; J.armR.rotation.x += 0.35 * k;
    J.armL.rotation.z += 0.25 * k; J.armR.rotation.z -= 0.25 * k;
  },
  guard(ch, k) {
    const J = ch.J;
    J.legL.rotation.z += 0.16 * k; J.legR.rotation.z -= 0.16 * k;
    J.legL.rotation.x -= 0.25 * k; J.legR.rotation.x += 0.2 * k;
    J.armR.rotation.x -= 1.05 * k; J.armR.rotation.z += 0.25 * k;
    J.armL.rotation.x -= 0.35 * k; J.armL.rotation.z += 0.35 * k;
    J.torso.rotation.y -= 0.25 * k;
    J.hips.position.y -= 0.05 * k;
  },
  // golpe de espada: p de 0 (arriba) a 1 (abajo-delante)
  slash(ch, p, k = 1) {
    const J = ch.J;
    const a = -2.7 + 2.3 * p;
    J.armR.rotation.x += a * k; J.armR.rotation.z += 0.2 * k;
    J.torso.rotation.y += (-0.5 + 0.9 * p) * k;
    J.torso.rotation.x += 0.15 * p * k;
    J.armL.rotation.x -= 0.3 * k; J.armL.rotation.z += 0.3 * k;
  },
  shieldEyes(ch, k) {
    const J = ch.J;
    J.armL.rotation.x -= 2.0 * k; J.armL.rotation.z -= 0.55 * k;
    J.torso.rotation.x -= 0.15 * k;
    J.head.rotation.x -= 0.1 * k;
  },
  point(ch, k) {
    const J = ch.J;
    J.armL.rotation.x -= 1.35 * k; J.armL.rotation.z += 0.05 * k;
  },
  pointR(ch, k) {
    const J = ch.J;
    J.armR.rotation.x -= 1.35 * k; J.armR.rotation.z -= 0.05 * k;
  },
  cast(ch, k) {
    const J = ch.J;
    J.armL.rotation.x -= 2.6 * k; J.armL.rotation.z -= 0.15 * k;
    J.armR.rotation.x -= 0.6 * k; J.armR.rotation.z -= 0.5 * k;
    J.head.rotation.x -= 0.2 * k;
  },
  staffForward(ch, k) {
    const J = ch.J;
    J.armL.rotation.x -= 1.0 * k; J.armL.rotation.z -= 0.1 * k;
  },
  cry(ch, t, k) {
    const J = ch.J;
    J.head.rotation.x += 0.42 * k;
    J.armL.rotation.x -= 2.25 * k; J.armL.rotation.z -= 0.6 * k;
    J.armR.rotation.x -= 2.25 * k; J.armR.rotation.z += 0.6 * k;
    J.torso.rotation.x += 0.18 * k;
    const sob = Math.max(0, Math.sin(t * 9)) * 0.04 * k;
    J.torso.position.y += sob;
    J.head.rotation.z += Math.sin(t * 13) * 0.03 * k;
  },
  cower(ch, k) {
    const J = ch.J;
    J.hips.position.y -= 0.05 * k;
    J.torso.rotation.x += 0.22 * k;
    J.armL.rotation.x -= 1.6 * k; J.armL.rotation.z -= 0.35 * k;
    J.armR.rotation.x -= 1.6 * k; J.armR.rotation.z += 0.35 * k;
    if (J.earL) J.earL.rotation.z -= 0.5 * k;
    if (J.earR) J.earR.rotation.z += 0.5 * k;
  },
  hitBack(ch, k) {
    const J = ch.J;
    J.torso.rotation.x -= 0.55 * k;
    J.head.rotation.x -= 0.3 * k;
    J.armL.rotation.z += 0.9 * k; J.armR.rotation.z -= 0.9 * k;
    J.armL.rotation.x -= 0.5 * k; J.armR.rotation.x -= 0.5 * k;
  },
  talk(ch, t, k) {
    const J = ch.J;
    J.armR.rotation.x -= (0.7 + 0.25 * Math.sin(t * 2.1)) * k;
    J.armR.rotation.z -= (0.25 + 0.1 * Math.sin(t * 1.7)) * k;
    J.head.rotation.x += Math.sin(t * 3.1) * 0.04 * k;
    J.head.rotation.z += Math.sin(t * 1.3) * 0.05 * k;
  },
  jump(ch, k) {
    const J = ch.J;
    J.legL.rotation.x -= 0.9 * k; J.legR.rotation.x += 0.5 * k;
    J.armL.rotation.z += 0.8 * k; J.armR.rotation.z -= 0.4 * k;
    J.armR.rotation.x -= 1.4 * k;
  },
  hop(ch, t, k, speed = 9) {
    const J = ch.J;
    const h = Math.abs(Math.sin(t * speed));
    J.hips.position.y += h * 0.16 * k;
    J.legL.rotation.x -= h * 0.4 * k; J.legR.rotation.x -= h * 0.4 * k;
    J.armL.rotation.z += h * 0.6 * k; J.armR.rotation.z -= h * 0.6 * k;
  },
  wave(ch, t, k) {
    const J = ch.J;
    J.armR.rotation.x -= 2.5 * k;
    J.armR.rotation.z -= (0.3 + Math.sin(t * 10) * 0.35) * k;
  },
  lookUp(ch, k) {
    ch.J.head.rotation.x -= 0.45 * k;
    ch.J.torso.rotation.x -= 0.1 * k;
  },
  determined(ch, k) {
    const J = ch.J;
    J.torso.rotation.x -= 0.05 * k;
    J.armR.rotation.x -= 0.5 * k; J.armR.rotation.z += 0.25 * k;
    J.armL.rotation.x -= 0.3 * k; J.armL.rotation.z -= 0.15 * k;
  },
  wipeTears(ch, t, k) {
    const J = ch.J;
    const w = Math.sin(t * 6) * 0.25;
    J.armR.rotation.x -= (2.2 + w) * k; J.armR.rotation.z += 0.55 * k;
    J.head.rotation.x += 0.15 * k;
  },
};
