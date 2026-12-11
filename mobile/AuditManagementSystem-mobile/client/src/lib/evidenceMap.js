export function evidenceMapUrls(location){
 const lat=location?.latitude,lon=location?.longitude
 if(!Number.isFinite(lat)||!Number.isFinite(lon)||Math.abs(lat)>90||Math.abs(lon)>180)return null
 const y=Math.max(-85,Math.min(85,lat)),x=Math.max(-179.99,Math.min(179.99,lon))
 const d=Math.max(.003,Math.min(.1,(Number(location.accuracy)||0)/111000*2))
 const box=[Math.max(-180,x-d),Math.max(-85.0511,y-d),Math.min(180,x+d),Math.min(85.0511,y+d)]
 const q=new URLSearchParams({bbox:box.join(','),layer:'mapnik',marker:lat+','+lon})
 return {embed:'https://www.openstreetmap.org/export/embed.html?'+q,external:'https://www.openstreetmap.org/?mlat='+lat+'&mlon='+lon+'#map=16/'+lat+'/'+lon}
}
