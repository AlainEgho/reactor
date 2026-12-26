// Small enamel badges in the bottom right corner of the square of every piece you know: the rank as a number, a bomb, a flag. A boot marks a stranger who has moved.
import * as THREE from 'three';
import { BOMB, FLAG } from './engine.js';

const COL = { 1: ['#2a5cc8', '#0f2660'], [-1]: ['#c4262a', '#5c0d12'] };
export function drawBadge(g, s, side, label, plain) {
  const c = s / 2; if (!plain) { const q = g.createRadialGradient(c * .8, c * .6, 2, c, c, c); q.addColorStop(0, COL[side][0]); q.addColorStop(1, COL[side][1]); g.beginPath(); g.arc(c, c, c * .94, 0, 7); g.fillStyle = '#1b120b'; g.fill(); g.beginPath(); g.arc(c, c, c * .88, 0, 7); g.fillStyle = side > 0 ? '#f3c566' : '#e6e9ef'; g.fill(); g.beginPath(); g.arc(c, c, c * .74, 0, 7); g.fillStyle = q; g.fill(); }
  g.fillStyle = g.strokeStyle = plain ? (side > 0 ? '#cfe2ff' : '#ffd3c4') : '#fffaf0'; g.lineCap = g.lineJoin = 'round'; g.save(); g.translate(c, c); g.scale(c / 64 * (plain ? 1.32 : 1), c / 64 * (plain ? 1.32 : 1));
  if (label === BOMB) { g.beginPath(); g.arc(-3, 9, 24, 0, 7); g.fill(); g.fillRect(-10, -22, 14, 10); g.lineWidth = 6; g.beginPath(); g.moveTo(-3, -20); g.quadraticCurveTo(4, -36, 20, -30); g.stroke(); g.fillStyle = '#ffc24a'; g.beginPath(); g.arc(24, -28, 8, 0, 7); g.fill(); }
  else if (label === FLAG) { g.lineWidth = 7; g.beginPath(); g.moveTo(-18, 32); g.lineTo(-18, -30); g.stroke(); g.beginPath(); g.moveTo(-14, -30); g.quadraticCurveTo(4, -38, 26, -26); g.lineTo(26, 4); g.quadraticCurveTo(4, -8, -14, 2); g.fill(); }
  else if (label === 'boot') { g.beginPath(); g.moveTo(-14, -30); g.lineTo(8, -30); g.lineTo(8, 4); g.quadraticCurveTo(30, 8, 30, 24); g.lineTo(-14, 24); g.closePath(); g.fill(); g.fillStyle = COL[side][1]; g.fillRect(-16, 14, 48, 4); }
  else if (label === 'still') { g.beginPath(); g.moveTo(-14, -28); g.lineTo(6, -28); g.lineTo(6, 4); g.quadraticCurveTo(27, 8, 27, 23); g.lineTo(-14, 23); g.closePath(); g.fill(); g.lineWidth = 17; g.strokeStyle = COL[side][1]; g.beginPath(); g.moveTo(-28, 26); g.lineTo(28, -28); g.stroke(); g.lineWidth = 8; g.strokeStyle = '#ffd35a'; g.stroke(); } // stays where it is
  else if (label === 'eye') { g.lineWidth = 7; g.fillStyle = g.strokeStyle = '#ffd35a'; g.beginPath(); g.moveTo(-34, 0); g.quadraticCurveTo(0, -36, 34, 0); g.quadraticCurveTo(0, 36, -34, 0); g.closePath(); g.stroke(); g.beginPath(); g.arc(0, 0, 11, 0, 7); g.fill(); } // the enemy knows him
  else { g.textAlign = 'center'; g.textBaseline = 'middle'; const t = String(label); g.font = `700 ${t.length > 1 ? 62 : 72}px "Bodoni Moda Variable", Georgia, serif`; g.fillText(t, t.length > 1 ? -2 : 0, 5); }
  g.restore(); if (!plain) return;
  // no disc: a dark edge keeps the bare number readable on mud and on grass
  const t = document.createElement('canvas'), w = s * .045; t.width = t.height = s; const x = t.getContext('2d'); x.drawImage(g.canvas, 0, 0); x.globalCompositeOperation = 'source-in'; x.fillStyle = side > 0 ? '#0b1730' : '#2c0705'; x.fillRect(0, 0, s, s); g.globalCompositeOperation = 'destination-over'; for (let i = 0; i < 16; i++) g.drawImage(t, Math.cos(i * .3927) * w, Math.sin(i * .3927) * w); g.globalCompositeOperation = 'source-over';
}
const pics = {}; export const badgeURL = (side, label) => pics[side + ':' + label] ||= (() => { const c = document.createElement('canvas'); c.width = c.height = 96; drawBadge(c.getContext('2d'), 96, side, label); return c.toDataURL(); })();
const mats = {}; function mat(side, label, plain) { return mats[side + ':' + label + ':' + !!plain] ||= (() => { const c = document.createElement('canvas'); c.width = c.height = 128; drawBadge(c.getContext('2d'), 128, side, label, plain); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return new THREE.SpriteMaterial({ map: t, transparent: true, depthTest: false, depthWrite: false, fog: false, toneMapped: false }); })(); }
export class Badges {
  constructor(scene) { this.group = new THREE.Group(); this.pool = []; scene.add(this.group); }
  // list: [mesh, side, label, left]; left: in the other corner, bottom left; az: where the camera is, so the badge sits in the corner of the square that is bottom right on the screen.
  update(list, az, size, show) {
    this.group.visible = show; if (!show) return; const q = Math.round(az / (Math.PI / 2)) * Math.PI / 2, c = .49 - size / 2, x = (Math.cos(q) + Math.sin(q)) * c, z = (Math.cos(q) - Math.sin(q)) * c, x2 = (Math.sin(q) - Math.cos(q)) * c, z2 = (Math.cos(q) + Math.sin(q)) * c; while (this.pool.length < list.length) { const s = new THREE.Sprite(); s.renderOrder = 7; this.pool.push(s); this.group.add(s); }
    this.pool.forEach((s, i) => { const q = list[i]; s.visible = !!q && q[0].visible; if (!s.visible) return; const m = mat(q[1], q[2], this.plain); if (s.material !== m) s.material = m; s.position.set(q[0].position.x + (q[3] ? x2 : x), q[0].position.y + .03, q[0].position.z + (q[3] ? z2 : z)); s.scale.setScalar(size); });
  }
}
