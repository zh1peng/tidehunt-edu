import {outlines} from './fins.js'
import {clamp,mix,TAU} from './catalog.js'

// Measurements in the normalized lateral projection. Each cross section of
// the mouth has an upper commissure, lower commissure and widths at the gape.
// The cup behind it is a blind cavity with its own mucosa and gum shading.
// Each measurement gives the mouth corners in the normalized lateral
// photograph. The mouth remains closed at the back even on a frontal turn.
const gape={
  sprat:{upper:[.011,.54],lower:[.009,.592],hinge:[.032,.566],half:.019,depth:.03},
  anthias:{upper:[.015,.477],lower:[.012,.518],hinge:[.043,.506],half:.024,depth:.027},
  butterfly:{upper:[.011,.599],lower:[.011,.631],hinge:[.038,.615],half:.014,depth:.019},
  tang:{upper:[.014,.622],lower:[.012,.653],hinge:[.037,.634],half:.023,depth:.03},
  clown:{upper:[.009,.505],lower:[.009,.542],hinge:[.038,.526],half:.023,depth:.023},
  parrot:{upper:[.016,.561],lower:[.018,.633],hinge:[.05,.588],half:.026,depth:.039},
  hatchet:{upper:[.031,.484],lower:[.023,.563],hinge:[.064,.556],half:.019,depth:.034},
  mackerel:{upper:[.011,.509],lower:[.009,.596],hinge:[.046,.578],half:.028,depth:.027},
  mahi:{upper:[.012,.533],lower:[.009,.623],hinge:[.053,.594],half:.031,depth:.03},
  tuna:{upper:[.019,.523],lower:[.012,.608],hinge:[.068,.582],half:.037,depth:.045},
  viper:{upper:[.028,.375],lower:[.013,.811],hinge:[.097,.626],half:.036,depth:.046},
  emperor:{upper:[.013,.51],lower:[.01,.566],hinge:[.042,.53],half:.021,depth:.027},
  fusilier:{upper:[.014,.484],lower:[.008,.549],hinge:[.041,.522],half:.022,depth:.024},
  marlin:{upper:[.166,.572],lower:[.173,.646],hinge:[.23,.607],half:.028,depth:.068},
  lantern:{upper:[.052,.465],lower:[.041,.502],hinge:[.127,.489],half:.014,depth:.041},
  lion:{upper:[.046,.545],lower:[.047,.643],hinge:[.098,.606],half:.035,depth:.041},
  grouper:{upper:[.041,.413],lower:[.018,.609],hinge:[.115,.534],half:.057,depth:.091},
  cuda:{upper:[.036,.485],lower:[.019,.641],hinge:[.128,.568],half:.035,depth:.112},
  angler:{upper:[.119,.349],lower:[.058,.738],hinge:[.237,.575],half:.099,depth:.127}
}
export const eyeProfile={
  sunfin:[.132,.397,.0227],shark:[.1321,.386,.0123],
  grouper:[.137,.339,.0169],cuda:[.1692,.431,.0164],angler:[.288,.351,.029],
  sprat:[.0849,.537,.0277],anthias:[.0889,.444,.024],butterfly:[.148,.531,.033],
  tang:[.128,.4,.0207],clown:[.127,.432,.027],lantern:[.21,.5,.024],
  mahi:[.079,.541,.0142],tuna:[.112,.507,.0184],marlin:[.232,.58,.0121],
  fusilier:[.1153,.464,.029],emperor:[.149,.412,.026],parrot:[.144,.395,.0189],
  lion:[.147,.479,.0179],hatchet:[.133,.471,.041],viper:[.12,.424,.0258],
  mackerel:[.104,.493,.026]
}
const smooth=t=>t*t*(3-2*t)

// The extra features share the fish's travelling spine deformation, yaw and
// jaw rig. Appending them to the same indexed mesh keeps one draw per fish.
export function appendAnatomy(key,aspect,arrays,surface){
  const {verts,uv,indices,attr,parts}=arrays
  function point(u,v,z,part,dir,s,t,layer=0,eye=0){
    verts.push(u-.5,(.5-v)*aspect,z)
    uv.push(u,1-v)
    attr.push(0,0,dir,eye)
    parts.push(part,s,t,layer)
  }
  function grid(nx,ny,front,fn){
    const base=verts.length/3
    for(let x=0;x<=nx;x++)for(let y=0;y<=ny;y++){
      fn(x/nx,y/ny)
      if(x===nx||y===ny)continue
      const a=base+x*(ny+1)+y,b=a+ny+1
      if(front)indices.push(a,b,a+1,b,b+1,a+1)
      else indices.push(a,a+1,b,b,a+1,b+1)
    }
  }
  const mouth=gape[key]
  const shark=key==='shark',player=key==='sunfin'
  if(player||shark){
    // A single curve describes the inside of each jaw. The skirt of the
    // palate, the rolled lips and the tooth sockets all take their positions
    // from this curve, so an oblique camera cannot peel them apart.
    function rim(upper,side){
      const q=Math.abs(side),s=q*q
      if(shark){
        const x=upper?.064+.111*s:.093+.082*s
        const y=upper?.519-.027*Math.sin(Math.PI*s)+.032*s*s:.673-.122*s**1.28
        return [x,y,.0625*side]
      }
      const x=upper?.0205+.0845*s:.006+.099*s
      const y=upper?.492+.068*s:.567-.007*s
      return [x,y,.0502*side]
    }
    grid(84,21,true,(s,r)=>{
      const phi=s*TAU
      const side=Math.sin(phi)
      const [edge,limit,z]=rim(Math.cos(phi)>0,side)
      const tip=shark?.218:.135
      const mid=shark?.569:.541
      const x=mix(tip,edge+.013,1-(1-r)**1.42)
      const y=mix(mid,limit,r)
      point(x,y,r*z*(shark?.94:1),1,Math.sign(side),s,r,shark?1:0)
    })
    // Buccal wall. The outside ring is set into the unbroken cross section
    // behind the hinge, avoiding transparent seams alongside the gums as the
    // jaws unroll. The inner collar slightly overlaps the throat at its rim.
    grid(84,18,true,(s,fold)=>{
      const a=s*TAU
      const upper=Math.cos(a)>0
      const q=Math.sin(a)
      const [edge,y,z]=rim(upper,q)
      const farX=shark?.203:.132
      const mid=shark?.553:.539
      const end=mid-(shark?.113:.096)*Math.cos(a)
      const bx=mix(edge+.011,farX,fold**1.19)
      const by=mix(mid+(y-mid)*.947,end,fold)
      const border=surface(farX,end)*.915
      const bz=mix(z*(shark?.9:.975),Math.sign(q)*Math.min(border,(shark?.084:.061)*Math.abs(q)**.54),smooth(fold))
      point(bx,by,bz,6,Math.sign(q),s,fold,upper?1:-1)
    })
    for(const upper of [true,false]){
      grid(64,18,false,(s,t)=>{
        const side=s*2-1
        const [x,y,z]=rim(upper,side)
        const a=Math.PI*(t-.5)
        const round=1-Math.cos(a)
        const fold=1-Math.abs(side)**3
        const thickness=(shark?.011:upper?.017:.0172)*(.29+.71*fold)
        const xOffset=shark?.005:upper?.001:.006
        const u=x+xOffset+round*(shark?.012:.012)
        const v=y+((upper?-1:1)+Math.sin(a))*thickness
        const width=shark?.94:1
        point(u,v,z*width,5,Math.sign(side),s,t,upper?1:-1)
      })
    }
    if(shark){
      // Continue the rolled lips out to the cheekbone and chin in 3D.
      // These stations overlap the solid skull behind the lower hinge.
      grid(96,24,true,(s,fold)=>{
        const a=s*TAU,side=Math.sin(a),top=Math.cos(a)
        const upper=top>0
        const [lip,v,z]=rim(upper,side)
        const bridge=Math.abs(side)**3
        const edge=.532-(upper?.164:.186)*top
        const u=mix(lip+.009,.221,fold**1.29)-.016*Math.sin(Math.PI*fold)*(1-bridge)
        const y=mix(v-(upper?.007:-.007)*(1-bridge),edge,fold**.84)
        const round=upper?.0018:.0081
        const span=mix(z*.94,.0978*side,fold)+round*Math.sin(fold*Math.PI)*side
        point(u,y,span,7,Math.sign(side),s,fold,upper?1:-1)
      })
      for(const upper of [true,false]){
        const n=upper?13:11
        for(let k=0;k<n;k++){
          const side=(k/(n-1)-.5)*1.726
          const [lip,v,z]=rim(upper,side)
          const u=lip+.006
          const root=v+(upper?-.0075:.009)
          const length=(upper?.048:.042)*(1-side*side*.444)*(.953+.14*Math.sin(k*2.28))
          const width=(upper?.00529:.00485)*(1-.24*side*side)*(.981+.143*Math.cos(k*3.17))
          grid(10,7,upper,(a,s)=>{
            const theta=a*TAU
            const x=u+Math.cos(theta)*width*(1-s)*.719+s*s*.0021
            const y=root+(upper?1:-1)*s*length
            const depth=.92*z+Math.sin(theta)*width*(1-s**1.2)-side*s*.0027+.0016*s*Math.cos(k*1.67)
            point(x,y,depth,4,Math.sign(side),s,Math.abs(side),upper?1:-1)
          })
        }
      }
    }
  }else if(mouth){
    const {upper,lower,hinge,half,depth}=mouth
    grid(60,14,true,(s,r)=>{
      const angle=s*TAU,up=Math.cos(angle),lr=Math.sin(angle)
      const edge=up>0?upper:lower
      const tip=mix(hinge[0],edge[0],Math.abs(up)**1.48)
      const y=mix(hinge[1],edge[1],Math.abs(up)**.78)
      const u=mix(tip,hinge[0]+depth*.73,(1-r)**1.16)
      const v=mix(hinge[1],y,r)
      point(u,v,r*half*Math.sign(lr)*Math.pow(Math.abs(lr),.808),1,Math.sign(lr),s,r,0)
    })
    // The lip of the throat touches the inside of both jaw bones. An opaque
    // skirt from the throat to the cheek closes the gap on a three-quarter
    // view without filling in the negative space between the open jaws.
    grid(60,17,true,(s,fold)=>{
      const angle=s*TAU,up=Math.cos(angle),lr=Math.sin(angle)
      const edge=up>0?upper:lower
      const x=mix(hinge[0],edge[0],Math.abs(up)**1.48)
      const y=mix(hinge[1],edge[1],Math.abs(up)**.78)
      const fore=x-.004
      const far=hinge[0]+.053
      const u=mix(fore,far,fold**1.57)
      const length=(hinge[1]-y)*.97
      const v=hinge[1]-length-(up>0?1:-1)*fold*(up>0?.058:.053)
      const span=half*Math.sign(lr)*Math.pow(Math.abs(lr),.808)
      const round=(key==='grouper'?.761:.49)*Math.sqrt(Math.max(0,Math.sin(fold*Math.PI)))
      const z=span*(.986+round-.19*fold)
      point(u,v,z,6.27,Math.sign(lr),s,fold,up>0?1:-1)
    })
  }
  if(shark){
    // Paired hydrofoils. The top and underside meet at both edges and share
    // the same trailing tip. UV stations trace the rays of the nearer fin.
    const edges=[
      [.388,.485],[.397,.496],[.406,.509],[.414,.517],[.422,.523],
      [.429,.53],[.438,.535],[.446,.54],[.456,.545],[.466,.551],[.476,.558],
      [.486,.564],[.497,.571],[.507,.576],[.519,.583],[.532,.59],[.546,.598],
      [.563,.604],[.583,.609],[.61,.61]
    ]
    for(const dir of [1,-1])for(const layer of [1,-1]){
      grid(38,17,layer===dir,(s,q)=>{
        const idx=Math.floor(19*s),f=s*19-idx
        const at=d=>mix(edges[idx][d],edges[Math.min(19,1+idx)][d],f)
        const tu=mix(at(0)+.0008,at(1)-.0008,q),tv=.62+.369*s
        // Thicken the leading edge, sweep the tip back, and roll the root
        // inside the shoulder so the joint stays closed while banking.
        const camber=Math.pow(Math.max(0,Math.sin(q*Math.PI)),.543)*(1-s**1.35)
        const root=.621+.026*q
        const tip=.957-.007*dir
        const u=mix(.381+.134*q,.582+.003*dir,s)-.041*Math.sin(Math.PI*s)*(1.-.794*q)
        const v=mix(root,tip,s)+(.04-.077*q)*Math.sin(s*3.14159)-(.012+.011*layer)*camber
        const socket=surface(.382+.119*q,root)
        const span=mix(socket-.01,.301,s**.78)+.024*Math.sin(s*2.76)
        point(u,v,dir*(span+.0043*layer*camber),3.2,dir,s,q,layer)
        const i=uv.length-2
        uv[i]=tu;uv[i+1]=1-tv
      })
    }
  }
  // These species carry a short crest or a particularly blunt beak. A
  // recessed plate behind the lateral skins seals the crown at full yaw.
  const roof={lion:[.136,.486,.128,.042],parrot:[.073,.465,.105,.037],
    grouper:[.147,.683,.027,.026]}[key]
  if(roof){
    const [x,y,radius,half]=roof
    grid(34,8,true,(s,t)=>{
      const a=s*TAU
      const oy=radius*Math.cos(a)*t,z=half*Math.sin(a)*t
      point(x+.019*t*t,y+oy,z,8,Math.sign(z),s,t)
    })
  }
  const eye=eyeProfile[key]
  if(eye){
    const [cx,cy,rad]=eye
    for(const dir of [1,-1]){
      // The corneal cap follows the slope of the orbit at its rim. The centre
      // bows outward enough to catch light even when the head turns away.
      grid(48,11,dir===1,(s,r)=>{
        const angle=s*TAU
        const dx=r*Math.cos(angle),dy=r*Math.sin(angle)
        const dome=Math.sqrt(Math.max(0,1-r*r))
        const u=cx+dx*rad-rad*(player?.062:.121)*dome,v=cy+dy*rad/aspect
        const lift=rad*(.017+dome*(player?.318+.117*dx:.407+.178*dx))
        point(u,v,dir*(surface(u,v)+lift),2,dir,dx,dy,rad,1)
      })
    }
  }
  if(outlines[key]){
    const stations=outlines[key]
    const section=(at,key)=>{
      const r=at*(stations.length-1),i=Math.floor(r),f=r-i
      const p=d=>stations[clamp(i+d,0,stations.length-1)][key]
      return mix(mix(p(0),p(1),f),mix(p(-1),p(2),.333+f*.334),.086)
    }
    for(const dir of [1,-1])for(const layer of [1,-1]){
      grid(32,25,layer===-dir,(s,t)=>{
        const u=section(s,0),v=mix(section(s,1),section(s,2),t)
        const depth=surface(u,v)+.0019+layer*.00046+.002*smooth(s)
        point(u,v,depth*dir,player||key==='anthias'?3:3.08,dir,s,t,layer)
      })
    }
  }
}

