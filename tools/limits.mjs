// What every shader of a world asks for, held against what a phone allows:  node tools/limits.mjs park
const id = process.argv[2]; process.argv = [process.argv[0], 'look', id, '--size', '320x180', '--shots', process.argv[3] || 'cover', '--out', '/tmp/limits', '--t', '.1'];
const { W, R, gl } = await import('./look.mjs'), LIM = { samplers: 16, vertexSamplers: 16, uniforms: 224, varyings: 15, attributes: 16 };
for (const k of W.skies?.ids || []) { W.skies.go(k, 0); W.skies.finish(); W.step(1 / 30, true); R.render(1 / 60); } // what only another sky or other weather draws counts too
const S = new Set([gl.SAMPLER_2D, gl.SAMPLER_3D, gl.SAMPLER_CUBE, gl.SAMPLER_2D_SHADOW, gl.SAMPLER_2D_ARRAY, gl.SAMPLER_2D_ARRAY_SHADOW, gl.UNSIGNED_INT_SAMPLER_2D, gl.INT_SAMPLER_2D]), V = { [gl.FLOAT_MAT4]: 4, [gl.FLOAT_MAT3]: 3, [gl.FLOAT_MAT2]: 2 }; let bad = 0, worst = {};
for (const p of R.renderer.info.programs) {
  const P = p.program, o = { samplers: 0, uniforms: 0, attributes: gl.getProgramParameter(P, gl.ACTIVE_ATTRIBUTES), varyings: 0 }; for (let i = 0, n = gl.getProgramParameter(P, gl.ACTIVE_UNIFORMS); i < n; i++) { const u = gl.getActiveUniform(P, i); if (S.has(u.type)) o.samplers += u.size; else o.uniforms += u.size * (V[u.type] || 1); }
  const vs = gl.getShaderSource(p.vertexShader) || ''; const seen = new Set(); for (const m of vs.replace(/\/\/.*$/gm, '').matchAll(/(?:^|[;{}\s])(?:flat\s+)?(?:out|varying)\s+(?:(?:highp|mediump|lowp)\s+)?(vec[234]|float|mat3|int|uint)\s+([^;()]+);/g)) for (const n of m[2].split(',')) { const k = n.trim(); if (seen.has(k)) continue; seen.add(k); o.varyings += ({ mat3: 3 }[m[1]] || 1) * (+(k.match(/\[(\d+)\]/)?.[1] || 1)); }
  const over = Object.keys(LIM).filter(k => o[k] > LIM[k]); for (const k in o) worst[k] = Math.max(worst[k] || 0, o[k]); if (over.length) { bad++; console.log('OVER', over.join(), p.name, JSON.stringify(o)); }
}
console.log(id, 'programs', R.renderer.info.programs.length, 'worst', JSON.stringify(worst), bad ? bad + ' over a phone\'s limits' : 'all within a phone\'s limits'); process.exit(bad ? 1 : 0);
