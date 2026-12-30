"""Who holds the continent and how one gets from zone to zone: seats, towns, roads, gates, rivers, sea lanes, supply. The data; roads and gates are worked out from the land (paths()), so that they lie where a road would lie.
Coordinates: the map is 1.5 wide and 1 high."""
# zone: tier, seat, kind of seat, about where, how it is set on the ground (river, port, hill, flat), command, what it gives, how it lives, how it is defended, towns
ZONES={
'Saltmouth Coast':(1,'Saltmouth','port town',.322,.566,'port','West','grain, salt, fish','Its own farms, and ships into Saltmouth.','One garrison per village, a war camp inland and a fortress in the river gap. The coast itself is badly guarded: nobody expected an attack out of a portal.',(('Greenfield',.300,.500),('Longbridge',.350,.560),('Eastbrook',.368,.515))),
'Southwest Cape':(2,'Capewatch','harbor fort',.300,.700,'port','West','fish, stone','Ships, and the Cape Road.','A harbor fort and a row of watchtowers along the cliffs that report ships.',(('Millbrook',.365,.675),('Sandhaven',.420,.715))),
'Western Cape':(2,'Westcape','port',.173,.457,'port','West','fish, wool','Ships, and the Coast Road.','A small walled port. The mountains do the rest.',(('Stonecove',.120,.400),('Hillcrest',.150,.350))),
'Eastwood Vale':(2,'Eastwood','walled town',.435,.545,'river','West','timber, charcoal','Everything comes over the two passes. There is no farmland.','Shut in by mountains. Both roads are blocked by a gate, and the garrison camps between them.',(('Vale Mill',.418,.590),('Northfold',.450,.495))),
'Western Moors':(3,'Moorhaven','market town',.425,.385,'flat','West','wool, horses, meat','Its own herds. Weapons come from Kingsford through the Western Gate.','Cavalry patrols on open ground, few walls.',(('Highmoor',.390,.420),('Stonefield',.465,.350))),
'Mist Lakes':(3,'Lakewatch','lake fortress',.340,.352,'river','West','fish, silver','Boats on the lakes, and ships on the north shore.','A fortress on the lake shore that closes the only road, with patrol boats on the water.',(('Northshore',.290,.245),('Fishers Landing',.235,.380))),
'Giant Forest':(3,'Timberhold','river port',.500,.668,'port','West','ship timber','Ships, and the road from Southport.','Log forts deep in the forest and a stockade around the port. The timber for the whole fleet is cut here.',(('Deepwood',.545,.600),('Westfall Camp',.480,.625))),
'Norhaven Woods':(4,'Norhaven','port and shipyard',.390,.149,'port','North','ships, timber, iron','Ships.','The northern shipyard. A harbor wall, a chain across the entrance and a barracks town behind it.',(('Pinehill',.420,.215),('Lakes End',.415,.280))),
'Pinewatch Highlands':(5,'Pinewatch','mining town',.527,.170,'flat','North','iron, silver','Carts from Norhaven and the North Coast.','Mines held as strongholds. Whoever holds the passes above holds the town.',(('Silver Hill',.540,.110),('Oldmine',.500,.120))),
'Central Plains':(4,'Midfield','walled city',.553,.352,'flat','West','grain','Its own fields. This and Kingsford feed the whole army.','Open country without natural cover, so fortified granaries, one every few miles, and riders who come quickly.',(('Oakfield',.525,.300),('Barleyton',.590,.375))),
'Kingsford Fields':(5,'Kingsford','city, Western Command',.623,.520,'river','West','grain, horses, soldiers','Its own fields, and barges up the river from Northmouth.','The old royal city: double walls, a river on one side, and the reserve army of the west in camps around it.',(('Riverside',.617,.455),('Southfield',.600,.570),('Westbridge',.550,.500))),
'Southport Coast':(5,'Southport','port, southern fleet',.658,.744,'port','West','wine, oil, ships','Ships across the Inner Sea.','Home of the southern fleet. A sea fort on each headland and a wall across the neck of land behind the city.',(('Eastport',.735,.655),('Vineyard Hill',.620,.690))),
'North Coast':(5,'Whitecliff','harbor fort',.665,.190,'port','North','fish, horses','Ships, and the road from Northmouth.','Coastal batteries and signal towers that cover the way into the Northern Gulf.',(('Dunfield',.630,.230),('Greycliff',.620,.130))),
'Northmouth':(6,'Northmouth','great port, Northern Command',.713,.272,'port','North','trade, barges, soldiers','Ships. It supplies everything up the river.','The second largest city. It closes the mouth of the great river, and its bridge is the only one below the marsh.',(('Barge Landing',.722,.345),('Gulfview',.755,.280))),
'Great Marsh':(6,'Marshgate','causeway fortress',.700,.425,'flat','North','nothing','Barges on the river. Nothing grows here.','No army can leave the causeways. Three of them meet at one fortress.',(('Reedford',.665,.450),('Ferry Post',.735,.410))),
'Range Foothills':(6,'Rangefort','depot and ironworks',.805,.470,'flat','Range','iron, weapons, charcoal','Barges to Foothill Landing, then carts.','The storehouse of the western armies: walled depots, foundries, and a ring of hill forts.',(('Foothill Landing',.757,.500),('Ironton',.790,.550),('Upper Mill',.800,.410))),
'Frozen Highlands':(7,'Northfort','mountain fortress',.850,.110,'flat','Range','furs, iron','One road along the cliffs, and ships in summer.','Few soldiers. Cold, cliffs, and one road that can be brought down on whoever walks it.',(('Icefall',.880,.075),('Cliff End',.815,.195))),
'High Peaks':(7,'High Pass','pass fortress, Range Command',.868,.450,'flat','Range','nothing','Carts from Rangefort in the west and Stonefort in the east.','The strongest wall on the continent: a gate at each end of the pass and a fortress between them.',(('Upper Gate',.880,.400),('Watchers Camp',.850,.350))),
'Floating Mountains':(7,'Skyhold','fortress',.888,.600,'flat','Range','crystal','Carts from Rangefort and Stonebridge.','Lifts and bridges between the rocks, which the garrison can cut.',(('Lower Skyhold',.860,.630),('Chain Bridge',.915,.580))),
'Western Steppe':(8,'Westmark','cavalry town',.985,.270,'flat','East','horses, meat','Its own herds.','The empire\'s cavalry is raised here. There are no walls, but there is always an army on the move.',(('Long Camp',.945,.330),('North Camp',.990,.215))),
'Dry Hills':(8,'Stonefort','walled town',.998,.415,'flat','East','stone, copper','Carts from Eastwatch, water from the river in the north.','It guards the eastern foot of the High Pass and the water on the road to the capital.',(('Copper Hill',.975,.455),('Wells',1.020,.375))),
'Stonebridge':(8,'Stonebridge','port city',.912,.655,'port','Capital','oil, stone, fruit','Ships across the Inner Sea.','The only bridge on the southern coast road, with a citadel on each bank.',(('Palm Point',.930,.760),('Greyrock',.985,.660))),
'Frosthaven Woods':(8,'Frosthaven','port, northern fleet',1.006,.119,'port','East','timber, furs, ships','Ships, except when the bay freezes.','The northern fleet, and the mouth of the eastern river. From here barges supply the whole steppe.',(('Birchwood',1.060,.110),('Rivermeet',1.075,.170))),
'Drywater Steppe':(9,'Drywater','river city',1.120,.243,'river','East','meat, hides, salt','Barges from Frosthaven.','A fortified river crossing where all the caravans from the uncharted east arrive.',(('Caravan Rest',1.160,.300),('Salt Wells',1.150,.215))),
'Eastwatch':(9,'Eastwatch','fortress, Eastern Command',1.088,.335,'river','East','soldiers','Barges from Frosthaven and Drywater.','The reserve army of the east. It can reach the capital, the High Pass or the steppe within a day.',(('Drill Fields',1.115,.365),('Hillwatch',1.075,.375))),
'Redcliff Coast':(9,'Redcliff','war harbor, home fleet',1.056,.651,'port','Capital','ships','Ships.','The harbor of the capital: a sea wall, the home fleet, and forts on both cliffs.',(('Cliffside',1.105,.690),('Southern Light',1.170,.770))),
'Mesa Desert':(9,'Redrock','oasis fortress',1.085,.512,'river','Capital','copper, glass','Water and grain up and down the river. Everything else by caravan.','The desert is the defense. There are four wells, and a fort on each.',(('Dry Wells',1.030,.480),('East Wells',1.135,.470))),
'Icebay':(9,'Icebay','whaling port',1.107,.036,'port','East','oil, furs','Ships in summer.','A far outpost. Hard to reach, and guards something in the ice.',(('Seal Point',1.135,.060),)),
'Eastern Woods':(10,'Eastmarch','fortress',1.158,.580,'flat','Capital','timber, soldiers','Caravans from the uncharted east.','It guards the road the Vhar came by, and the way their last army would come.',(('Last Post',1.180,.530),)),
'Fire Lands':(10,'Vharrak','capital of the empire',1.060,.580,'river','Capital','weapons, armor','The river from Redrock, the river road from Redcliff.','Under the volcano, in the gorge where the desert river breaks through to the sea. Two gates: the River Gate in the north and the Sea Gate in the south.',(('The Forges',1.020,.590),)),
}
# from, to, name, kind (pass, gate, bridge, causeway, road), size of the road (3 the emperor's road, 2 main, 1 small)
LINKS=[
('Saltmouth Coast','Western Cape','Coast Road','road',1),('Saltmouth Coast','Southwest Cape','Cape Road','road',1),('Saltmouth Coast','Western Moors','Moor Pass','pass',2),('Saltmouth Coast','Eastwood Vale','Eastgate','gate',3),
('Western Cape','Mist Lakes','Cape Pass','pass',1),('Mist Lakes','Western Moors','Lake Bridge','bridge',1),('Mist Lakes','Norhaven Woods','North Shore Road','road',1),('Western Moors','Norhaven Woods','Lakes End Road','road',1),
('Western Moors','Central Plains','Western Gate','pass',2),('Western Moors','Eastwood Vale','Vale Pass','pass',1),('Eastwood Vale','Kingsford Fields','Kings Pass','pass',3),('Eastwood Vale','Giant Forest','Forest Pass','pass',1),
('Southwest Cape','Giant Forest','South Road','road',2),('Giant Forest','Southport Coast','Timber Road','road',2),('Giant Forest','Kingsford Fields','Timber Pass','pass',1),
('Norhaven Woods','Pinewatch Highlands','Pine Pass','pass',1),('Norhaven Woods','Central Plains','Northgate','pass',2),('Pinewatch Highlands','North Coast','Silver Pass','pass',1),
('Central Plains','North Coast','Dunfield Road','road',1),('Central Plains','Kingsford Fields','Grain Road','road',2),('Central Plains','Northmouth','Northmouth Road','gate',2),('North Coast','Northmouth','Northmouth Bridge','bridge',2),
('Northmouth','Great Marsh','North Causeway','causeway',2),('Kingsford Fields','Great Marsh','West Causeway','causeway',3),('Great Marsh','Range Foothills','East Causeway','causeway',3),('Kingsford Fields','Southport Coast','South Pass','pass',2),
('Southport Coast','Range Foothills','Southern Gap','gate',1),('Southport Coast','Stonebridge','Gulf Road','road',2),('Northmouth','Frozen Highlands','Cliff Road','gate',1),
('Range Foothills','High Peaks','West Gate of the High Pass','gate',3),('High Peaks','Dry Hills','East Gate of the High Pass','gate',3),('Range Foothills','Floating Mountains','Sky Pass','pass',1),('Floating Mountains','Stonebridge','Lower Lifts','gate',1),
('Frozen Highlands','Western Steppe','Frost Pass','pass',1),('Frozen Highlands','Frosthaven Woods','Ice Road','road',1),('Western Steppe','Dry Hills','Steppe Road','road',2),('Western Steppe','Frosthaven Woods','Forest Gate','gate',1),('Western Steppe','Eastwatch','Steppe Bridge','bridge',2),
('Dry Hills','Eastwatch','Eastwatch Road','road',1),('Dry Hills','Mesa Desert','Desert Gate','gate',3),('Eastwatch','Drywater Steppe','River Bridge','bridge',2),('Eastwatch','Mesa Desert','Mesa Pass','pass',2),('Frosthaven Woods','Drywater Steppe','Frost River Road','road',2),
('Frosthaven Woods','Icebay','Icebay Road','road',1),('Stonebridge','Redcliff Coast','Southern Coast Road','gate',2),('Mesa Desert','Fire Lands','River Gate','gate',3),('Fire Lands','Redcliff Coast','Sea Gate','gate',3),
('Mesa Desert','Eastern Woods','Eastmarch Road','road',2),('Eastern Woods','Redcliff Coast','Cliff Pass','pass',1)]
# where a barge can go: from here down to the sea
BARGES=[('Great River',.628,.508),('Great River, eastern arm',.757,.505),('Frost River',1.045,.345),('Vharrak River',1.091,.521),('Saltmouth River',.372,.535),('Lake River',.403,.380)]
SEA=[('Western sea lane',[(.300,.566),(.262,.600),(.225,.570),(.185,.520),(.140,.490),(.095,.470),(.055,.420),(.050,.300),(.115,.210),(.205,.140),(.300,.080),(.375,.130)]),('Northern sea lane',[(.375,.130),(.330,.070),(.440,.030),(.560,.022),(.680,.060),(.695,.150),(.735,.215),(.722,.240)]),('Northern sea lane',[(.735,.215),(.785,.170),(.785,.045),(.880,.018),(.985,.050),(.998,.100)]),('Northern sea lane',[(.985,.050),(1.050,.045),(1.085,.030)]),
 ('Southern sea lane',[(.262,.600),(.235,.680),(.255,.760),(.380,.775),(.470,.735),(.492,.695)]),('Southern sea lane',[(.470,.735),(.540,.790),(.640,.790),(.655,.760)]),('Inner Sea lane',[(.640,.790),(.745,.790),(.775,.700),(.780,.862),(.860,.868),(.980,.862),(1.010,.740),(1.020,.705),(1.034,.690)]),('Inner Sea lane',[(.775,.700),(.825,.672),(.862,.700)])]
COMMAND={'West':('Western Command','Kingsford'),'North':('Northern Command','Northmouth'),'Range':('Range Command','High Pass'),'East':('Eastern Command','Eastwatch'),'Capital':('Capital Guard','Vharrak')}
LINES=[('First line: the Western Range',{'Central Plains','Kingsford Fields','Pinewatch Highlands','North Coast','Southport Coast'},{'Western Moors','Eastwood Vale','Giant Forest','Norhaven Woods','Mist Lakes'}),
 ('Second line: the Great River',{'Northmouth','Great Marsh','Range Foothills'},{'Central Plains','Kingsford Fields','North Coast','Southport Coast'}),
 ('Third line: the Great Range',{'High Peaks','Floating Mountains','Frozen Highlands','Stonebridge'},{'Northmouth','Great Marsh','Range Foothills','Southport Coast'}),
 ('Last line: the capital ring',{'Fire Lands','Redcliff Coast','Mesa Desert'},{'Dry Hills','Eastwatch','High Peaks','Floating Mountains','Stonebridge'})]
ROUTES=[('Northern route',['Saltmouth Coast','Western Moors','Norhaven Woods','Pinewatch Highlands','North Coast','Northmouth','Frozen Highlands','Frosthaven Woods','Drywater Steppe','Eastwatch','Mesa Desert','Fire Lands']),
 ('Center route',['Saltmouth Coast','Eastwood Vale','Western Moors','Central Plains','Kingsford Fields','Great Marsh','Range Foothills','High Peaks','Dry Hills','Mesa Desert','Fire Lands']),
 ('Southern route',['Saltmouth Coast','Southwest Cape','Giant Forest','Southport Coast','Stonebridge','Redcliff Coast','Fire Lands'])]
# what goes where: good, zones in order along the roads, or a river
FLOWS=[('grain',['Kingsford Fields','Great Marsh','Range Foothills','High Peaks']),('grain',['Central Plains','Northmouth']),('grain',['Kingsford Fields','Eastwood Vale']),('grain',['Kingsford Fields','Southport Coast']),
 ('weapons',['Fire Lands','Mesa Desert','Dry Hills','High Peaks']),('weapons',['Range Foothills','Great Marsh','Kingsford Fields','Central Plains','Western Moors']),('weapons',['Mesa Desert','Eastwatch','Western Steppe']),('weapons',['Fire Lands','Redcliff Coast']),('weapons',['Pinewatch Highlands','Norhaven Woods']),('weapons',['Pinewatch Highlands','North Coast','Northmouth']),('weapons',['Range Foothills','Floating Mountains']),
 ('timber',['Giant Forest','Southport Coast']),('timber',['Eastwood Vale','Saltmouth Coast']),('timber',['Norhaven Woods','Central Plains'])]
# Zones without a coast: what they live on from outside, and where that can be cut
INLAND=[('Eastwood Vale','carts from Kingsford','Kings Pass'),('Western Moors','carts from Midfield','Western Gate'),('Central Plains','weapons from Kingsford and Northmouth','Grain Road, Northmouth Road'),('Kingsford Fields','barges from Northmouth, weapons from Rangefort','Marshgate, or Northmouth itself'),('Great Marsh','barges from Northmouth','the river at Barge Landing'),('Range Foothills','barges to Foothill Landing, grain from Kingsford','East Causeway and the river'),
 ('High Peaks','carts from Rangefort in the west and Stonefort in the east','both gates of the High Pass'),('Floating Mountains','carts from Rangefort and Stonebridge','Sky Pass and Lower Lifts'),('Western Steppe','weapons from Eastwatch','Steppe Bridge'),('Dry Hills','carts from Redrock and Eastwatch','Desert Gate and Eastwatch Road'),('Drywater Steppe','barges from Frosthaven','the river at Rivermeet'),('Eastwatch','barges from Frosthaven, weapons from Redrock','River Bridge and Mesa Pass'),('Mesa Desert','barges from Redcliff past the capital','the Sea Gate'),('Fire Lands','barges and carts from Redcliff; grain comes by sea from Southport and Frosthaven','Redcliff harbor')]
# only the order in which zones come; how a player grows stronger is not decided yet (owner, 30 December)
step=lambda t: f'step {t}'

import numpy as np, json
from scipy import ndimage as nd
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import dijkstra
def work():
    D=np.load('b.npz'); C=np.load('c.npz'); h=C['h']; sea=C['sea']; who=np.load('who.npy'); acc=np.where(sea,0,D['acc']); rec=D['rec']; slope=D['slope']; n,m=h.shape
    l=[q for q in open('zones.py').read().split('\n') if q.startswith('Z=[')][0]; Z=eval(l[2:]); num={z[0]:i for i,z in enumerate(Z)}; assert set(num)==set(ZONES),set(num)^set(ZONES)
    yy,xx=np.indices((n,m)); flat=np.exp(-(nd.gaussian_filter(slope,2.5)/.13)**2); coast=nd.distance_transform_edt(~sea); riv=nd.distance_transform_edt(~(acc>3000)); minor=nd.distance_transform_edt(~(acc>700))
    def snap(zone,x,y,how,r=20):
        d=np.hypot(xx-x*n,yy-y*n); s=flat*1.2+np.exp(-(d/(r*.6))**2); s=s+(1.4*np.exp(-((coast-2.5)/3)**2) if how=='port' else 0)+(1.2*np.exp(-((riv-2)/2.5)**2) if how=='river' else 0)+(.35*np.exp(-((minor-2)/3)**2)); s[(d>r)|sea|(who!=num[zone])|(coast<1.5)]=-9; i=int(s.argmax()); assert s.flat[i]>-9,(zone,x,y); return i%m,i//m
    seats={z:snap(z,v[3],v[4],v[5]) for z,v in ZONES.items()}; towns=[(z,t,*snap(z,x,y,'flat',16)) for z,v in ZONES.items() for t,x,y in v[10]]
    k=2; a,b=n//k,m//k; f=lambda q:q[::k,::k]; W=f(who); sl=f(nd.gaussian_filter(slope,1)); water=f(nd.maximum_filter(acc,3)); c=1+(sl/.13)**2+np.clip((np.log10(np.maximum(water,1))-3.2)/.5,0,2)*5+(f(D['bio'])==10)*1.5; c[f(sea)]=1e6
    idx=np.arange(a*b).reshape(a,b); R,Q,V=[],[],[]
    for dy,dx in ((0,1),(1,0),(1,1),(1,-1),(1,2),(2,1),(1,-2),(2,-1)):
        A=idx[:a-dy,max(0,-dx):b-max(0,dx)]; B=idx[dy:,max(0,dx):b-max(0,-dx)]; R.append(A.ravel()); Q.append(B.ravel()); V.append(np.full(A.size,np.hypot(dy,dx)/2))
    R,Q,V=map(np.concatenate,(R,Q,V)); used=np.ones(a*b); cell=lambda p:(p[1]//k)*b+p[0]//k; roads=[]
    def road(p,q,zs):
        cc=c.ravel()*used*np.where(np.isin(W.ravel(),[num[z] for z in zs]),1,14); G=coo_matrix((V*(cc[R]+cc[Q]),(R,Q)),(a*b,a*b)).tocsr(); d,P=dijkstra(G,directed=False,indices=cell(p),return_predecessors=True); t=cell(q); out=[]
        while t>=0: out.append(t); t=P[t]
        used[out]=.45; return out[::-1]
    pts=lambda path:[(t%b*k+k/2,t//b*k+k/2) for t in path]
    for l in sorted(LINKS,key=lambda l:-l[4]):
        path=road(seats[l[0]],seats[l[1]],l[:2]); zs=[int(W.flat[t]) for t in path]; i=next(i for i,z in enumerate(zs) if z==num[l[1]]); i=max(i,1); P=pts(path); km=sum(np.hypot(P[j][0]-P[j-1][0],P[j][1]-P[j-1][1]) for j in range(1,len(P)))/n*32.8; off=[Z[z][0] for z in set(zs) if z>=0 and Z[z][0] not in l[:2]]
        roads.append(dict(link=l,pts=P,at=P[i],km=km,off=off,sea=sum(z<0 for z in zs),climb=float(max(h[min(int(y),n-1),min(int(x),m-1)] for x,y in P)),wet=float(max(water.flat[t] for t in path[max(0,i-6):i+6]))))
    for z,t,x,y in towns:
        path=road(seats[z],(x,y),[z]); roads.append(dict(link=(z,z,t,'road',0),pts=pts(path),at=None,km=0,off=[],sea=0,climb=0,wet=0))
    barges=[]
    for nm,x,y in BARGES:
        i0,j0=int(x*n),int(y*n); r=14; w=acc[j0-r:j0+r,i0-r:i0+r]; p,q=np.unravel_index(w.argmax(),w.shape); t=(p+j0-r)*m+q+i0-r; out=[t]
        while not sea.flat[t] and rec.flat[t]!=t: t=int(rec.flat[t]); out.append(t)
        barges.append((nm,[(t%m,t//m) for t in out]))
    return dict(who=who,Z=Z,num=num,seats=seats,towns=towns,roads=roads,barges=barges,sea=sea,n=n,m=m)
if __name__=='__main__':
    w=work(); import pickle; pickle.dump(w,open('campaign.pkl','wb')); 
    for r in w['roads']:
        if r['at'] and (r['off'] or r['sea']): print('ROAD',r['link'][:3],'over',r['off'],'sea',r['sea'])
    for z,v in ZONES.items():
        ls=[l for l in LINKS if z in l[:2]]; low=[l for l in ls if ZONES[l[0] if l[1]==z else l[1]][0]<v[0] or v[0]==1]
        if len(ls)<2 or not low: print('WAYS',z,len(ls),'from below',len(low))
        big=[l for l in ls if ZONES[l[0] if l[1]==z else l[1]][0]-v[0]>2]
        if big: print('JUMP',z,v[0],[(l[2],ZONES[l[0] if l[1]==z else l[1]][0]) for l in big])
    for nm,p in SEA:
        for (x0,y0),(x1,y1) in zip(p,p[1:]):
            for t in np.linspace(0,1,60):
                x,y=x0+(x1-x0)*t,y0+(y1-y0)*t
                if not w['sea'][int(np.clip(y*w['n'],0,w['n']-1)),int(x*w['n'])]: print('LANE',nm,round(x,3),round(y,3)); break
    print('km of road',round(sum(r['km'] for r in w['roads'])))
