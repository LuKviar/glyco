// Glyco : logique de calcul, sans dépendance au DOM.
// Partagée par l'application (window.GlycoCalc) et par les tests (require).
(function (root) {
  'use strict';

  const MOMENTS = ['matin', 'midi', 'soir'];

  // Aucun protocole par défaut : chacun saisit celui de sa prescription au premier lancement.
  const DEFAULTS = {
    v: 1,
    t: 0,
    rapide: '',
    lente: '',
    lenteDose: null,
    lenteMoment: 'soir',
    rappel: { on: false, heure: '21:00' },
    doses: { matin: null, midi: null, soir: null },
    horaires: { matin: '05:00', midi: '11:00', soir: '17:00' },
    low: 0,
    steps: [],
    hypo: 0.7
  };

  const clone = (o) => JSON.parse(JSON.stringify(o));
  const isHour = (h) => typeof h === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(h);
  const isNum = (n) => typeof n === 'number' && isFinite(n);

  // « 1,25 », « 1.25 » ou « 1 » → nombre ; NaN si la saisie n'est pas un nombre.
  function num(s) {
    const t = String(s ?? '').replace(',', '.').trim();
    if (!/^-?\d+(\.\d*)?$|^-?\.\d+$/.test(t)) return NaN;
    return parseFloat(t);
  }

  // Remet d'aplomb des réglages lus depuis le stockage ou une sauvegarde.
  function fix(s) {
    const o = clone(DEFAULTS);
    if (!s || typeof s !== 'object' || s.v !== 1) return o;
    if (isNum(s.t)) o.t = s.t;
    if (typeof s.rapide === 'string') o.rapide = s.rapide.slice(0, 40);
    if (typeof s.lente === 'string') o.lente = s.lente.slice(0, 40);
    if (isNum(s.lenteDose) && s.lenteDose >= 0) o.lenteDose = Math.round(s.lenteDose);
    if (MOMENTS.includes(s.lenteMoment)) o.lenteMoment = s.lenteMoment;
    if (s.rappel && typeof s.rappel === 'object') {
      o.rappel.on = s.rappel.on === true;
      if (isHour(s.rappel.heure)) o.rappel.heure = s.rappel.heure;
    }
    for (const m of MOMENTS) {
      if (isNum(s.doses?.[m]) && s.doses[m] >= 0) o.doses[m] = Math.round(s.doses[m]);
      if (isHour(s.horaires?.[m])) o.horaires[m] = s.horaires[m];
    }
    if (isNum(s.low)) o.low = Math.round(s.low);
    if (isNum(s.hypo) && s.hypo >= 0) o.hypo = s.hypo;
    if (Array.isArray(s.steps)) {
      o.steps = s.steps
        .filter((x) => x && isNum(x.min) && isNum(x.adj) && x.min > 0)
        .map((x) => ({ min: x.min, adj: Math.round(x.adj) }))
        .sort((a, b) => a.min - b.min)
        .filter((x, i, a) => i === 0 || x.min !== a[i - 1].min);
    }
    return o;
  }

  // Un protocole est utilisable quand il a été enregistré et que les trois doses existent.
  const isReady = (S) => S.t > 0 && MOMENTS.every((m) => isNum(S.doses[m]));

  function toMin(h) {
    const [a, b] = h.split(':').map(Number);
    return a * 60 + b;
  }

  // Moment du repas selon l'heure : le dernier horaire de début passé.
  // Avant le premier horaire de la journée, on reste sur le dernier de la veille.
  function autoMoment(horaires, date) {
    const d = date || new Date();
    const n = d.getHours() * 60 + d.getMinutes();
    const st = MOMENTS.map((m) => ({ m, t: toMin(horaires[m]) })).sort((a, b) => a.t - b.t);
    let cur = st[st.length - 1].m;
    for (const x of st) if (n >= x.t) cur = x.m;
    return cur;
  }

  // Tranches de l'échelle : sous le premier seuil, puis une tranche par palier.
  function bands(S) {
    const st = S.steps;
    if (!st.length) return [{ from: null, to: null, adj: 0 }];
    const out = [{ from: null, to: st[0].min, adj: S.low }];
    st.forEach((x, i) => out.push({ from: x.min, to: st[i + 1] ? st[i + 1].min : null, adj: x.adj }));
    return out;
  }

  // Tranche correspondant à une glycémie ; un seuil est inclus dans son palier.
  function bandOf(S, g) {
    const b = bands(S);
    let i = 0;
    b.forEach((x, k) => {
      if (x.from !== null && g >= x.from - 1e-9) i = k;
    });
    return { i, b };
  }

  // Dose d'insuline rapide : dose normale du moment + correction, jamais négative.
  function doseFor(S, g, moment) {
    const base = S.doses[moment];
    if (!isNum(base) || !isNum(g)) return null;
    const { i, b } = bandOf(S, g);
    const adj = b[i].adj;
    return { base, adj, dose: Math.max(0, base + adj), index: i, bands: b };
  }

  const validG = (g) => isNum(g) && g >= 0.2 && g <= 6;

  // Code de sauvegarde : « GLYCO1: » suivi des réglages en JSON encodé en base64.
  const PREFIX = 'GLYCO1:';
  function toB64(str) {
    const bytes = new TextEncoder().encode(str);
    let bin = '';
    bytes.forEach((c) => (bin += String.fromCharCode(c)));
    return btoa(bin);
  }
  function fromB64(b64) {
    const bin = atob(b64);
    return new TextDecoder().decode(Uint8Array.from(bin, (c) => c.charCodeAt(0)));
  }
  function encodeBackup(S) {
    return PREFIX + toB64(JSON.stringify(fix(S)));
  }
  function decodeBackup(code) {
    const c = String(code || '').replace(/\s+/g, '');
    if (!c.startsWith(PREFIX)) throw new Error('format');
    let data;
    try {
      data = JSON.parse(fromB64(c.slice(PREFIX.length)));
    } catch (e) {
      throw new Error('format');
    }
    const S = fix(data);
    if (!isReady(S)) throw new Error('incomplet');
    return S;
  }

  const api = { MOMENTS, DEFAULTS, clone, num, fix, isReady, toMin, autoMoment, bands, bandOf, doseFor, validG, encodeBackup, decodeBackup };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.GlycoCalc = api;
})(typeof self !== 'undefined' ? self : this);
