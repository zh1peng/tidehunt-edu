// A persistent optical identity per swimmer, independent of draw order,
// resolution or gameplay RNG. Defaults leave named exhibit specimens alone.
export function appearance(id,key,t,phase,marked=false){
  const g=Number.isFinite(id)&&id>0
  const j=g?id*2.3999632297:0
  const twist=Math.sin(j*1.613)
  const ink=Math.sin(j)
  const pupil=Math.sin(j*1.1618)
  const bend=Math.sin(j*1.49)
  const pulse=.5+.5*Math.sin(t*(3.1+twist*.46)+j*2.218)
  const flex=g?Math.sin(phase*.761+j+1.17*twist):0
  const angler=key==='angler'
  const lamp=angler?.735+.186*Math.sin(t*(2.76+.85*twist)+j*1.22)+.079*Math.cos(t*1.27+j):0
  const strength=marked?.42:1
  return {
    pulse,lamp,
    warmth:ink*strength,reflectance:pupil*strength,
    angle:g?.112*twist+.063*Math.sin(phase*.58+j):0,
    roll:g?.128*bend+.064*Math.sin(phase*.378+j*.77):0,
    fin:g?.54*flex+.46*bend:0,
    gape:!g?0:angler?-.33+.27*pulse+.084*twist:(pulse-.59)*.17,
    motion:g?1+.124*ink:1
  }
}
