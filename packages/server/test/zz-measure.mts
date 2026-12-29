process.env.WORLD='frontline';
const s=await import('@frontier/shared'), f=await import('@frontier/shared/frontline'), g=await import('../../shared/src/frontline/places/grounds.ts'), land=await import('../src/world/land.ts'); land.installRealLand(); (f as any).settleFrontline?.();
const HOUSE=new Set(['vhar_hall','hide_hut','burrow_hut','byre','war_tent','host_tent','vhar_seat']);
const state=(r=0)=>({phase:'enemy',since:0,until:null,weak:0,captain:'hidden',alert:0,garrison:0,growth:0,goods:{},plots:{},ready:r}) as any;
for (const n of f.FRONT_PLAN.nodes) { if (process.argv[2] && !process.argv[2].split(',').includes(n.id)) continue;
  const t0=performance.now(), l=f.layout(n,state()), ms=performance.now()-t0, kind=f.placeOf(n), lobes=g.lobesOf(n), own=(f as any).layoutBuilt(l).colliders;
  const keys=f.streetsOf?.(n)?['st0','st1','st2']:lobes.map((_:any,i:number)=>`q${i}`); const all=keys.map((k:string)=>f.squadsOf(n,k,1e3).length), houses=l.structures.filter((q:any)=>HOUSE.has(q.kind)).length;
  // who stands in a wall
  let bad=0, men=0, near=0; const sq=keys.flatMap((k:string)=>f.squadsOf(n,k,Math.round(all[keys.indexOf(k)]*g.sizesOf(1,[1,1]).length*(f.PLACE_SIZE?.[kind]?.squad?.[1]??8)))); for (const q of sq) for (const m of q.men) { men++; const free=(s as any).resolveCollisions({query:(x:number,z:number,r:number)=>own.filter((c:any)=>Math.hypot(c.x-x,c.z-z)<r+9),height:()=>0,bounds:{minX:-1e6,maxX:1e6,minZ:-1e6,maxZ:1e6}} as any,m.x,m.z,0.4); if (Math.hypot(free.x-m.x,free.z-m.z)>0.1) bad++; }
  for (let i=0;i<sq.length;i++) for (let j=0;j<i;j++) if (Math.hypot(sq[i].x-sq[j].x,sq[i].z-sq[j].z)<13) near++;
  console.log(n.id.padEnd(9),String(n.name).padEnd(15),kind.padEnd(8),`${ms.toFixed(0)}ms`.padStart(7),`houses ${houses}`.padEnd(11),`things ${l.structures.length}/${f.layout(n,state(3)).structures.length}`.padEnd(16),`grounds ${all.join('+')}`.padEnd(24),`yards ${l.yards.length}`,`foes ${l.foes.length}`,`inWall ${bad}/${men}`,`close ${near}`,`gates ${f.ringAt(n).gates.length} pieces ${f.ringAt(n).pieces.length}`);
}
