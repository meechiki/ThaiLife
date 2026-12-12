import type {ReactNode} from 'react';
const palette={outline:'#49372d',cream:'#fff3d6',gold:'#e7b64d',light:'#a7d9ef',blue:'#538fb7',green:'#78a45e',darkgreen:'#426e48',red:'#bf6857',wood:'#a8794c',dark:'#42515b'};
const R=(x:number,y:number,w:number,h:number,fill:string)=><rect key={[x,y,w,h,fill].join(':')} x={x} y={y} width={w} height={h} fill={fill}/>;
const {outline:o,cream:c,gold:y,light:b,blue:B,green:g,darkgreen:G,red:r,wood:w,dark:d}=palette;
const house=[R(2,10,20,12,o),R(4,11,16,9,c),R(3,8,18,3,o),R(5,5,14,4,r),R(8,2,8,4,r),R(10,14,4,7,w),R(5,13,4,4,b),R(15,13,4,4,b)];
const office=[R(4,2,16,20,o),R(6,4,12,16,B),...Array.from({length:6},(_,i)=>R(7+(i%2)*6,5+Math.floor(i/2)*5,4,3,b)),R(10,17,4,4,d)];
const chart=[R(2,3,20,19,o),R(4,5,16,15,c),R(6,13,3,5,g),R(10,10,3,8,g),R(14,6,4,12,G),R(4,19,16,1,w)];
const bag=[R(3,7,18,15,o),R(5,9,14,11,w),R(8,3,8,5,o),R(10,5,4,2,c),R(5,11,14,2,y),R(10,11,4,4,c)];
const book=[R(2,4,20,17,o),R(4,6,7,13,c),R(13,6,7,13,c),R(11,5,2,15,w),R(5,9,4,1,w),R(5,12,4,1,w),R(15,9,4,1,w),R(15,12,4,1,w)];
const person=[R(7,2,10,3,o),R(5,5,14,8,o),R(7,6,10,6,'#e3ad7d'),R(8,8,2,2,o),R(14,8,2,2,o),R(7,13,10,2,o),R(4,15,16,7,G),R(6,16,12,4,g)];
const car=[R(2,11,20,8,o),R(5,6,14,7,o),R(7,8,10,4,b),R(3,13,18,4,B),R(4,18,4,4,d),R(16,18,4,4,d),R(18,13,3,2,y)];
const gold=[R(3,8,18,12,o),R(5,10,14,8,y),R(7,6,10,3,'#ffda78'),R(7,11,2,5,'#fff3a7'),R(17,11,2,5,w)];
const heart=[R(3,5,7,3,r),R(14,5,7,3,r),R(2,8,20,5,r),R(5,13,14,3,r),R(8,16,8,3,r),R(11,19,2,2,r),R(4,8,3,2,'#f2a297')];
const sport=[R(2,7,5,10,o),R(17,7,5,10,o),R(4,9,3,6,d),R(17,9,3,6,d),R(7,10,10,4,B)];
const music=[R(9,3,11,3,o),R(9,6,3,10,B),R(17,5,3,9,B),R(4,14,8,6,o),R(12,12,8,6,o),R(5,15,5,3,b),R(13,13,5,3,b)];
const ring=[R(8,2,8,2,B),R(6,4,12,4,b),R(8,8,8,2,o),R(5,10,14,12,o),R(7,12,10,8,y),R(9,14,6,4,c)];
const bank=[R(2,7,20,3,o),R(5,4,14,3,w),R(9,2,6,2,y),R(3,10,18,10,c),R(5,11,3,8,w),R(10,11,3,8,w),R(16,11,3,8,w),R(2,20,20,2,o)];
const computer=[R(2,3,20,15,o),R(4,5,16,11,b),R(10,18,4,3,d),R(6,21,12,1,o),R(6,7,8,2,B),R(6,10,4,2,B)];
const tree=[R(10,12,4,10,w),R(4,8,16,6,G),R(6,4,12,8,g),R(9,2,6,3,g),R(3,21,18,1,G)];
const icons:Record<string,ReactNode[]>={
 '💵':gold,'🪙':gold,'📈':chart,'📊':chart,'₿':gold,'🏠':house,'🏡':house,'🏘️':house,'🏢':office,'🏦':bank,'🏛️':bank,'🏪':house,'🚗':car,'🚘':car,'💍':ring,'📿':ring,'⌚':ring,'🌳':tree,'🎓':book,'📚':book,'📄':book,'📜':book,'📝':book,'💻':computer,'💼':bag,'🧰':bag,'🤝':person,'👥':person,'👨':person,'👩':person,'♥':heart,'❤️':heart,'⚽':sport,'🏋️':sport,'🎵':music,'🎮':computer,'★':gold};
export function PixelIcon({icon,size=40}:{icon:string;size?:number}){const art=icons[icon];return art?<svg width={size} height={size} viewBox="0 0 24 24" shapeRendering="crispEdges" aria-hidden="true" className="pixel-icon">{art}</svg>:<span aria-hidden="true" className="pixel-icon-fallback" style={{fontSize:size*.65}}>{icon}</span>;}
