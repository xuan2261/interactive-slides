/**
 * QuineMcCluskey - Exact Boolean function minimization (SOP & POS) for v5.
 * - Tabulation for Prime Implicants
 * - Exact minimalCover: Essential PIs + Row/Column Dominance + Branch-and-Bound
 *   minimizing lexicographically [termCount, totalLiterals] (0% suboptimal for <=6 vars)
 * - Supports both SOP (`piToTerm`, `solveSOP`) and POS (`piToSum`, `solvePOS`)
 *
 * UMD: attaches to `EduWidgets.QuineMcCluskey` and exports via `module.exports`.
 */
(function (root) {
  'use strict';

  var ZERO = BigInt(0);
  var ONE = BigInt(1);
  var DEFAULT_VARS = ['A', 'B', 'C', 'D', 'E', 'F'];

  function popcount32(x) {
    var v = x >>> 0;
    var c = 0;
    while (v) {
      v &= (v - 1);
      c++;
    }
    return c;
  }

  function popcountBig(x) {
    var v = x;
    var c = 0;
    while (v > ZERO) {
      v &= (v - ONE);
      c++;
    }
    return c;
  }

  function uniqueValidTerms(list, vars) {
    var maxVal = typeof vars === 'number' && vars > 0 ? (1 << vars) : Infinity;
    var seen = {};
    var out = [];
    if (!Array.isArray(list)) return out;
    for (var i = 0; i < list.length; i++) {
      var n = Number(list[i]);
      if (!Number.isInteger(n) || n < 0 || n >= maxVal) continue;
      if (!seen[n]) {
        seen[n] = true;
        out.push(n);
      }
    }
    out.sort(function (a, b) { return a - b; });
    return out;
  }

  /**
   * Find all prime implicants using Quine-McCluskey tabulation.
   * @param {number[]} minterms Minterm/maxterm indices (including don't-cares)
   * @param {number} vars Number of variables
   * @returns {Array<{val: number, mask: number, terms: number[]}>}
   */
  function findPrimeImplicants(minterms, vars) {
    var clean = uniqueValidTerms(minterms, vars);
    if (clean.length === 0) return [];

    var groups = {};
    for (var i = 0; i < clean.length; i++) {
      var m = clean[i];
      var ones = popcount32(m);
      if (!groups[ones]) groups[ones] = [];
      groups[ones].push({ val: m, mask: 0, terms: [m] });
    }

    var pis = [];
    var changed = true;

    while (changed) {
      changed = false;
      var newGroups = {};
      var marked = {};
      var usedInRound = {};

      var keys = Object.keys(groups).map(Number).sort(function (a, b) { return a - b; });
      for (var k = 0; k < keys.length - 1; k++) {
        if (keys[k + 1] !== keys[k] + 1) continue;
        var g1 = groups[keys[k]] || [];
        var g2 = groups[keys[k + 1]] || [];
        for (var i1 = 0; i1 < g1.length; i1++) {
          var a = g1[i1];
          for (var i2 = 0; i2 < g2.length; i2++) {
            var b = g2[i2];
            if (a.mask !== b.mask) continue;
            var diff = a.val ^ b.val;
            if (diff && (diff & (diff - 1)) === 0 && (diff & a.mask) === 0) {
              var newMask = a.mask | diff;
              var newVal = a.val & ~diff;
              var key = newVal + '|' + newMask;
              if (!usedInRound[key]) {
                usedInRound[key] = true;
                var newTerms = a.terms.concat(b.terms).sort(function (x, y) { return x - y; });
                var newOnes = popcount32(newVal);
                if (!newGroups[newOnes]) newGroups[newOnes] = [];
                newGroups[newOnes].push({ val: newVal, mask: newMask, terms: newTerms });
                changed = true;
              }
              marked[a.val + '|' + a.mask] = true;
              marked[b.val + '|' + b.mask] = true;
            }
          }
        }
      }

      for (var gk = 0; gk < keys.length; gk++) {
        var grp = groups[keys[gk]];
        for (var j = 0; j < grp.length; j++) {
          var item = grp[j];
          if (!marked[item.val + '|' + item.mask]) {
            pis.push(item);
          }
        }
      }

      groups = newGroups;
    }

    var remKeys = Object.keys(groups);
    for (var rk = 0; rk < remKeys.length; rk++) {
      var rgrp = groups[remKeys[rk]];
      for (var rj = 0; rj < rgrp.length; rj++) {
        pis.push(rgrp[rj]);
      }
    }

    // Deduplicate and sort deterministically (largest blocks first, then val)
    var seen = {};
    var unique = [];
    for (var p = 0; p < pis.length; p++) {
      var pi = pis[p];
      var pk = pi.val + '|' + pi.mask;
      if (!seen[pk]) {
        seen[pk] = true;
        unique.push(pi);
      }
    }
    unique.sort(function (a, b) {
      var elimDiff = popcount32(b.mask) - popcount32(a.mask);
      if (elimDiff !== 0) return elimDiff;
      if (a.val !== b.val) return a.val - b.val;
      return a.mask - b.mask;
    });
    return unique;
  }

  /**
   * Check whether prime implicant `pi` covers minterm/maxterm index `term`.
   * @param {{val: number, mask: number}} pi
   * @param {number} term
   * @returns {boolean}
   */
  function covers(pi, term) {
    return (term & ~pi.mask) === pi.val;
  }

  /**
   * Exact minimum-cost set cover for prime implicants over required target terms.
   * Objective: minimize [termCount, totalLiterals] lexicographically.
   * (For fixed termCount, minimizing totalLiterals === maximizing sum of popcount(pi.mask).)
   *
   * Uses iterative Essential-PI extraction + Row/Column Dominance reduction,
   * followed by exact Branch-and-Bound over any remaining cyclic core.
   *
   * @param {Array<{val: number, mask: number, terms?: number[]}>} pis
   * @param {number[]} targets Required minterms (SOP) or maxterms (POS)
   * @returns {Array<{val: number, mask: number, terms?: number[]}>}
   */
  function minimalCover(pis, targets) {
    if (!Array.isArray(pis) || pis.length === 0) return [];
    if (!Array.isArray(targets) || targets.length === 0) return [];

    // Deduplicate targets
    var tSeen = {};
    var uniqTargets = [];
    for (var ti = 0; ti < targets.length; ti++) {
      var t = targets[ti];
      if (!tSeen[t]) {
        tSeen[t] = true;
        uniqTargets.push(t);
      }
    }
    var T = uniqTargets.length;
    if (T === 0) return [];

    // Build bitmask representation
    var activeMask = (ONE << BigInt(T)) - ONE;
    var cands = [];
    for (var i = 0; i < pis.length; i++) {
      var pi = pis[i];
      var cov = ZERO;
      for (var j = 0; j < T; j++) {
        if (covers(pi, uniqTargets[j])) {
          cov |= (ONE << BigInt(j));
        }
      }
      if (cov !== ZERO) {
        cands.push({ pi: pi, cov: cov, elim: popcount32(pi.mask) });
      }
    }

    var selected = [];

    // Phase 1: Exact iterative reduction (Essential PIs + Row Dominance + Column Dominance)
    var reduced = true;
    while (reduced && activeMask !== ZERO) {
      reduced = false;

      // Filter empty candidates
      var nextCands = [];
      for (var ci = 0; ci < cands.length; ci++) {
        cands[ci].cov &= activeMask;
        if (cands[ci].cov !== ZERO) nextCands.push(cands[ci]);
      }
      cands = nextCands;
      if (cands.length === 0) break;

      // 1a. Essential PIs: target covered by exactly 1 candidate
      var pickedEssential = false;
      for (var b = 0; b < T; b++) {
        var bit = ONE << BigInt(b);
        if ((activeMask & bit) === ZERO) continue;
        var count = 0;
        var soleIdx = -1;
        for (var k = 0; k < cands.length; k++) {
          if ((cands[k].cov & bit) !== ZERO) {
            count++;
            soleIdx = k;
            if (count > 1) break;
          }
        }
        if (count === 1) {
          var chosen = cands[soleIdx];
          selected.push(chosen.pi);
          activeMask &= ~chosen.cov;
          cands.splice(soleIdx, 1);
          pickedEssential = true;
          reduced = true;
          break;
        }
      }
      if (pickedEssential) continue;

      // 1b. Row dominance: drop PI i if PI j covers superset of targets with >= elim (<= literals)
      var dominated = new Array(cands.length);
      var anyRowDropped = false;
      for (var r1 = 0; r1 < cands.length; r1++) {
        if (dominated[r1]) continue;
        for (var r2 = 0; r2 < cands.length; r2++) {
          if (r1 === r2 || dominated[r2]) continue;
          // Does r2 dominate r1?
          if ((cands[r2].cov & cands[r1].cov) === cands[r1].cov) {
            if (cands[r2].elim > cands[r1].elim) {
              dominated[r1] = true;
              anyRowDropped = true;
              break;
            }
            if (cands[r2].elim === cands[r1].elim) {
              if (cands[r2].cov !== cands[r1].cov || r2 < r1) {
                dominated[r1] = true;
                anyRowDropped = true;
                break;
              }
            }
          }
        }
      }
      if (anyRowDropped) {
        var kept = [];
        for (var rk = 0; rk < cands.length; rk++) {
          if (!dominated[rk]) kept.push(cands[rk]);
        }
        cands = kept;
        reduced = true;
        continue;
      }

      // 1c. Column dominance: drop target t2 if coverers(t1) ⊆ coverers(t2)
      var activeBits = [];
      var colMask = [];
      for (var tb = 0; tb < T; tb++) {
        var tbit = ONE << BigInt(tb);
        if ((activeMask & tbit) === ZERO) continue;
        var cm = ZERO;
        for (var ck = 0; ck < cands.length; ck++) {
          if ((cands[ck].cov & tbit) !== ZERO) {
            cm |= (ONE << BigInt(ck));
          }
        }
        activeBits.push(tb);
        colMask.push(cm);
      }

      var anyColDropped = false;
      for (var c1 = 0; c1 < activeBits.length; c1++) {
        var b1 = activeBits[c1];
        if ((activeMask & (ONE << BigInt(b1))) === ZERO) continue;
        var m1 = colMask[c1];
        if (m1 === ZERO) continue;
        for (var c2 = 0; c2 < activeBits.length; c2++) {
          if (c1 === c2) continue;
          var b2 = activeBits[c2];
          if ((activeMask & (ONE << BigInt(b2))) === ZERO) continue;
          var m2 = colMask[c2];
          if ((m1 & m2) === m1) {
            // Every candidate covering b1 also covers b2 -> b2 is redundant
            if (m1 !== m2 || b1 < b2) {
              activeMask &= ~(ONE << BigInt(b2));
              anyColDropped = true;
            }
          }
        }
      }
      if (anyColDropped) {
        reduced = true;
      }
    }

    if (activeMask === ZERO) {
      return selected;
    }

    // Refresh candidate masks for remaining cyclic core
    var coreCands = [];
    var maxSingleElim = 0;
    for (var cc = 0; cc < cands.length; cc++) {
      var mc = cands[cc].cov & activeMask;
      if (mc !== ZERO) {
        coreCands.push({ pi: cands[cc].pi, cov: mc, elim: cands[cc].elim });
        if (cands[cc].elim > maxSingleElim) maxSingleElim = cands[cc].elim;
      }
    }
    if (coreCands.length === 0) return selected;

    // Collect list of active target bit positions for fast MRV lookup
    var coreBitMasks = [];
    for (var cb = 0; cb < T; cb++) {
      var cbit = ONE << BigInt(cb);
      if ((activeMask & cbit) !== ZERO) coreBitMasks.push(cbit);
    }

    // Phase 2: Greedy upper bound
    var bestChoice = [];
    var bestElim = 0;
    var gRem = activeMask;
    var gUsed = {};
    while (gRem !== ZERO) {
      var gBestIdx = -1;
      var gBestCov = 0;
      var gBestElim = -1;
      for (var gi = 0; gi < coreCands.length; gi++) {
        if (gUsed[gi]) continue;
        var cnt = popcountBig(coreCands[gi].cov & gRem);
        if (cnt > gBestCov || (cnt === gBestCov && cnt > 0 && coreCands[gi].elim > gBestElim)) {
          gBestCov = cnt;
          gBestElim = coreCands[gi].elim;
          gBestIdx = gi;
        }
      }
      if (gBestIdx < 0) break;
      gUsed[gBestIdx] = true;
      bestChoice.push(coreCands[gBestIdx]);
      bestElim += coreCands[gBestIdx].elim;
      gRem &= ~coreCands[gBestIdx].cov;
    }
    var bestCount = bestChoice.length;

    // Phase 3: Exact Branch-and-Bound with MRV + lower-bound pruning
    var curChosen = [];
    function dfs(remMask, elimSum) {
      if (remMask === ZERO) {
        if (curChosen.length < bestCount || (curChosen.length === bestCount && elimSum > bestElim)) {
          bestCount = curChosen.length;
          bestElim = elimSum;
          bestChoice = curChosen.slice();
        }
        return;
      }

      if (curChosen.length >= bestCount) return;

      // Compute max coverage of any single candidate & find MRV uncovered target
      var maxCov = 0;
      for (var i = 0; i < coreCands.length; i++) {
        var ccnt = popcountBig(coreCands[i].cov & remMask);
        if (ccnt > maxCov) maxCov = ccnt;
      }
      if (maxCov === 0) return;

      var remCount = popcountBig(remMask);
      var lb = Math.ceil(remCount / maxCov);
      if (curChosen.length + lb > bestCount) return;
      if (curChosen.length + lb === bestCount && elimSum + lb * maxSingleElim <= bestElim) return;

      // Pick uncovered target covered by fewest candidates (MRV)
      var mrvList = null;
      var mrvLen = Infinity;
      for (var bi = 0; bi < coreBitMasks.length; bi++) {
        var bMask = coreBitMasks[bi];
        if ((remMask & bMask) === ZERO) continue;
        var coverers = [];
        for (var k = 0; k < coreCands.length; k++) {
          if ((coreCands[k].cov & bMask) !== ZERO) {
            coverers.push(coreCands[k]);
          }
        }
        if (coverers.length < mrvLen) {
          mrvLen = coverers.length;
          mrvList = coverers;
          if (mrvLen <= 1) break;
        }
      }
      if (!mrvList || mrvList.length === 0) return;

      // Order branches by descending remaining coverage, then descending elim
      mrvList.sort(function (a, b) {
        var ca = popcountBig(a.cov & remMask);
        var cb = popcountBig(b.cov & remMask);
        if (cb !== ca) return cb - ca;
        return b.elim - a.elim;
      });

      for (var mi = 0; mi < mrvList.length; mi++) {
        var cand = mrvList[mi];
        curChosen.push(cand);
        dfs(remMask & ~cand.cov, elimSum + cand.elim);
        curChosen.pop();
      }
    }

    dfs(activeMask, 0);

    for (var bc = 0; bc < bestChoice.length; bc++) {
      selected.push(bestChoice[bc].pi);
    }
    return selected;
  }

  function esc(s) {
    if (root.EduWidgets && typeof root.EduWidgets.escapeHTML === 'function') {
      return root.EduWidgets.escapeHTML(s);
    }
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  /**
   * Convert a prime implicant to an SOP product term HTML string.
   * Bit=1 -> varName, Bit=0 -> `<span class="over">varName</span>`.
   */
  function piToTerm(pi, vars, varNames) {
    var names = Array.isArray(varNames) && varNames.length >= vars
      ? varNames
      : DEFAULT_VARS.slice(0, vars);
    var term = '';
    for (var i = vars - 1; i >= 0; i--) {
      var bit = 1 << i;
      if (pi.mask & bit) continue;
      var varName = esc(names[vars - 1 - i]);
      if (pi.val & bit) {
        term += varName;
      } else {
        term += '<span class="over">' + varName + '</span>';
      }
    }
    return term || '1';
  }

  /**
   * Convert a prime implicant (of zeros/maxterms) to a POS sum clause HTML string.
   * Bit=0 -> varName, Bit=1 -> `<span class="over">varName</span>`, joined by ` + `,
   * wrapped in `(...)` when >1 literal (or `'0'` when all variables eliminated).
   */
  function piToSum(pi, vars, varNames) {
    var names = Array.isArray(varNames) && varNames.length >= vars
      ? varNames
      : DEFAULT_VARS.slice(0, vars);
    var parts = [];
    for (var i = vars - 1; i >= 0; i--) {
      var bit = 1 << i;
      if (pi.mask & bit) continue;
      var varName = esc(names[vars - 1 - i]);
      if (pi.val & bit) {
        parts.push('<span class="over">' + varName + '</span>');
      } else {
        parts.push(varName);
      }
    }
    if (parts.length === 0) return '0';
    if (parts.length === 1) return parts[0];
    return '(' + parts.join(' + ') + ')';
  }

  /** Plain ASCII expression for a SOP product term (for evaluation/verification) */
  function piToTermExpr(pi, vars, varNames) {
    var names = Array.isArray(varNames) && varNames.length >= vars
      ? varNames
      : DEFAULT_VARS.slice(0, vars);
    var parts = [];
    for (var i = vars - 1; i >= 0; i--) {
      var bit = 1 << i;
      if (pi.mask & bit) continue;
      var varName = names[vars - 1 - i];
      parts.push((pi.val & bit) ? varName : ('!' + varName));
    }
    return parts.length ? parts.join('*') : '1';
  }

  /** Plain ASCII expression for a POS sum clause (for evaluation/verification) */
  function piToSumExpr(pi, vars, varNames) {
    var names = Array.isArray(varNames) && varNames.length >= vars
      ? varNames
      : DEFAULT_VARS.slice(0, vars);
    var parts = [];
    for (var i = vars - 1; i >= 0; i--) {
      var bit = 1 << i;
      if (pi.mask & bit) continue;
      var varName = names[vars - 1 - i];
      parts.push((pi.val & bit) ? ('!' + varName) : varName);
    }
    if (parts.length === 0) return '0';
    if (parts.length === 1) return parts[0];
    return '(' + parts.join(' + ') + ')';
  }

  /**
   * Solve a Boolean function in SOP (Sum of Products) form.
   * @param {number[]} ones Minterm indices where Y=1
   * @param {number[]} dcs Don't-care indices
   * @param {number} vars Number of variables
   * @param {string[]} [varNames]
   */
  function solveSOP(ones, dcs, vars, varNames) {
    var v = vars || 4;
    var names = Array.isArray(varNames) && varNames.length >= v
      ? varNames
      : DEFAULT_VARS.slice(0, v);
    var cleanOnes = uniqueValidTerms(ones, v);
    var onesSet = {};
    for (var i = 0; i < cleanOnes.length; i++) onesSet[cleanOnes[i]] = true;
    var cleanDcs = uniqueValidTerms(dcs, v).filter(function (x) { return !onesSet[x]; });

    if (cleanOnes.length === 0) {
      return { cover: [], terms: [], html: '0', expr: '0', isConst: true, constVal: 0 };
    }
    var totalCells = 1 << v;
    if (cleanOnes.length + cleanDcs.length === totalCells) {
      var fullPi = { val: 0, mask: totalCells - 1, terms: cleanOnes.concat(cleanDcs) };
      return { cover: [fullPi], terms: ['1'], html: '1', expr: '1', isConst: true, constVal: 1 };
    }

    var pis = findPrimeImplicants(cleanOnes.concat(cleanDcs), v);
    var cover = minimalCover(pis, cleanOnes);
    var terms = cover.map(function (pi) { return piToTerm(pi, v, names); });
    var exprTerms = cover.map(function (pi) { return piToTermExpr(pi, v, names); });
    return {
      cover: cover,
      terms: terms,
      html: terms.join(' + ') || '0',
      expr: exprTerms.join(' + ') || '0',
      isConst: false,
      constVal: null
    };
  }

  /**
   * Solve a Boolean function in POS (Product of Sums) form.
   * @param {number[]} zeros Maxterm indices where Y=0
   * @param {number[]} dcs Don't-care indices
   * @param {number} vars Number of variables
   * @param {string[]} [varNames]
   */
  function solvePOS(zeros, dcs, vars, varNames) {
    var v = vars || 4;
    var names = Array.isArray(varNames) && varNames.length >= v
      ? varNames
      : DEFAULT_VARS.slice(0, v);
    var cleanZeros = uniqueValidTerms(zeros, v);
    var zerosSet = {};
    for (var i = 0; i < cleanZeros.length; i++) zerosSet[cleanZeros[i]] = true;
    var cleanDcs = uniqueValidTerms(dcs, v).filter(function (x) { return !zerosSet[x]; });

    if (cleanZeros.length === 0) {
      return { cover: [], terms: [], html: '1', expr: '1', isConst: true, constVal: 1 };
    }
    var totalCells = 1 << v;
    if (cleanZeros.length + cleanDcs.length === totalCells) {
      var fullPi = { val: 0, mask: totalCells - 1, terms: cleanZeros.concat(cleanDcs) };
      return { cover: [fullPi], terms: ['0'], html: '0', expr: '0', isConst: true, constVal: 0 };
    }

    var pis = findPrimeImplicants(cleanZeros.concat(cleanDcs), v);
    var cover = minimalCover(pis, cleanZeros);
    var terms = cover.map(function (pi) { return piToSum(pi, v, names); });
    var exprTerms = cover.map(function (pi) { return piToSumExpr(pi, v, names); });
    return {
      cover: cover,
      terms: terms,
      html: terms.join(' \u00B7 ') || '1',
      expr: exprTerms.join(' * ') || '1',
      isConst: false,
      constVal: null
    };
  }

  var QuineMcCluskey = {
    findPrimeImplicants: findPrimeImplicants,
    covers: covers,
    minimalCover: minimalCover,
    piToTerm: piToTerm,
    piToSum: piToSum,
    piToTermExpr: piToTermExpr,
    piToSumExpr: piToSumExpr,
    solveSOP: solveSOP,
    solvePOS: solvePOS
  };

  if (root.EduWidgets) {
    root.EduWidgets.QuineMcCluskey = QuineMcCluskey;
  } else {
    root.EduWidgets = { QuineMcCluskey: QuineMcCluskey };
  }

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = QuineMcCluskey;
  }
})(typeof window !== 'undefined' ? window : globalThis);
