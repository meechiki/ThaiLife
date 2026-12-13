// Thai list prices observed 13 Dec 2026. Each row is one entry trim or explicitly named model.
// Promotions, insurance and registration are excluded. Keep sources visible in the shop.
export interface VehicleListing { id:string; brand:string; model:string; baht:number; source:string; year:number }
const H='https://www.honda.co.th/';
const T='https://www.toyota.co.th/';
const M='https://www.mazda.co.th/th';
const B='https://www.bmw.co.th/th/topics/price-list.html';
const MB='https://www.mercedes-benz.co.th/th/passengercars/configurator.html';
const G='https://www.gwm.co.th/th/models/';
export const VEHICLE_CATALOG:readonly VehicleListing[]=[
 {id:'car',brand:'Toyota',model:'Yaris ATIV Sport',baht:569000,source:T+'model/yarisativ/grade',year:2026},
 {id:'toyota-yaris-ativ-smart',brand:'Toyota',model:'Yaris ATIV Smart',baht:599000,source:T+'model/yarisativ/grade',year:2026},
 {id:'toyota-yaris-ativ-hev',brand:'Toyota',model:'Yaris ATIV HEV Premium',baht:729000,source:T+'model/yarisativ/grade',year:2026},
 {id:'toyota-yaris',brand:'Toyota',model:'Yaris',baht:584000,source:T+'grade',year:2026},
 {id:'toyota-yaris-cross',brand:'Toyota',model:'Yaris Cross',baht:809000,source:T+'grade',year:2026},
 {id:'toyota-corolla-altis',brand:'Toyota',model:'Corolla Altis',baht:909000,source:T+'grade',year:2026},
 {id:'toyota-corolla-cross',brand:'Toyota',model:'Corolla Cross HEV Smart',baht:989000,source:T+'model/corollacross/grade',year:2026},
 {id:'toyota-camry',brand:'Toyota',model:'Camry',baht:1475000,source:T+'grade',year:2026},
 {id:'toyota-fortuner',brand:'Toyota',model:'Fortuner Leader',baht:1239000,source:T+'grade',year:2026},
 {id:'toyota-hilux',brand:'Toyota',model:'Hilux Revo Z Edition',baht:669000,source:T+'grade',year:2026},
 {id:'sedan',brand:'Honda',model:'City S',baht:599000,source:H+'city',year:2026},
 {id:'honda-city-hev',brand:'Honda',model:'City e:HEV V',baht:649000,source:H+'city',year:2026},
 {id:'honda-hrv',brand:'Honda',model:'HR-V e:HEV',baht:929000,source:H+'models',year:2026},
 {id:'honda-civic',brand:'Honda',model:'Civic e:HEV EL',baht:949000,source:H+'news/newhondacivicehevs%2Bshift',year:2026},
 {id:'honda-crv',brand:'Honda',model:'CR-V e:HEV E',baht:1409000,source:H+'crv',year:2026},
 {id:'honda-accord',brand:'Honda',model:'Accord e:HEV E',baht:1479000,source:H+'accordehev',year:2026},
 {id:'mazda2',brand:'Mazda',model:'Mazda2 Essential',baht:529000,source:M,year:2026},
 {id:'mazda3-sedan',brand:'Mazda',model:'Mazda3 Sedan',baht:979000,source:M,year:2026},
 {id:'mazda3-fastback',brand:'Mazda',model:'Mazda3 Fastback',baht:979000,source:M,year:2026},
 {id:'mazda-cx3',brand:'Mazda',model:'CX-3 Essential',baht:699000,source:M,year:2026},
 {id:'mazda-cx30',brand:'Mazda',model:'CX-30 Essential',baht:899000,source:M,year:2026},
 {id:'mazda-cx5',brand:'Mazda',model:'CX-5',baht:1219000,source:M,year:2026},
 {id:'mazda-cx8',brand:'Mazda',model:'CX-8',baht:1549000,source:M,year:2026},
 {id:'mazda6e',brand:'Mazda',model:'Mazda6e',baht:1169000,source:M,year:2026},
 {id:'benz-gla',brand:'Mercedes-Benz',model:'GLA',baht:2580000,source:MB,year:2026},
 {id:'benz-c',brand:'Mercedes-Benz',model:'C-Class Saloon',baht:2690000,source:MB,year:2026},
 {id:'benz-glc',brand:'Mercedes-Benz',model:'GLC',baht:3490000,source:MB,year:2026},
 {id:'bmw-220',brand:'BMW',model:'220 Gran Coupe M Sport Pro',baht:2079000,source:B,year:2026},
 {id:'bmw-320d',brand:'BMW',model:'320d M Sport',baht:2679000,source:B,year:2026},
 {id:'bmw-520d',brand:'BMW',model:'520d M Sport',baht:3609000,source:B,year:2026},
 {id:'bmw-x1',brand:'BMW',model:'X1 sDrive20i M Sport',baht:2279000,source:B,year:2026},
 {id:'bmw-x3',brand:'BMW',model:'X3 20d xDrive M Sport Pro',baht:3679000,source:B,year:2026},
 {id:'bmw-i5',brand:'BMW',model:'i5 eDrive40 M Sport',baht:3299000,source:B,year:2026},
 {id:'gwm-h6',brand:'GWM',model:'HAVAL H6 HEV',baht:899000,source:G+'haval-h6',year:2026},
 {id:'gwm-h6-phev',brand:'GWM',model:'HAVAL H6 PHEV',baht:959000,source:G+'haval-h6',year:2026},
 {id:'gwm-tank300',brand:'GWM',model:'TANK 300 HEV (MSRP)',baht:1799000,source:G+'tank-300',year:2026},
];
