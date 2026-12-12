export const PART_TIME = [
 {id:'cafe',name:'ร้านกาแฟ',icon:'☕',hours:12,rate:80,adultRate:95,minAge:15},
 {id:'retail',name:'ร้านสะดวกซื้อ',icon:'🏪',hours:16,rate:75,adultRate:95,minAge:15},
 {id:'restaurant',name:'ร้านอาหาร',icon:'🍜',hours:20,rate:80,adultRate:100,minAge:15},
 {id:'boardgame',name:'ร้านบอร์ดเกม',icon:'🎲',hours:12,rate:85,adultRate:105,minAge:15},
 {id:'cinema',name:'โรงภาพยนตร์ (กะกลางวัน)',icon:'🎬',hours:16,rate:80,adultRate:95,minAge:15},
 {id:'admin',name:'แอดมิน',icon:'💻',hours:20,rate:90,adultRate:120,minAge:15},
] as const;
export interface FreelanceDefinition {id:string;name:string;icon:string;hours:number;pay:number;minAge:number;skill?:string;minLevel?:number}
export const FREELANCE:readonly FreelanceDefinition[]=[
 {id:'dogwalk',name:'จูงสุนัข',icon:'🐕',hours:3,pay:250,minAge:15},
 {id:'petsit',name:'รับฝากสัตว์เลี้ยง',icon:'🐾',hours:6,pay:650,minAge:15},
 {id:'tutor',name:'สอนหนังสือเด็ก',icon:'📚',hours:4,pay:600,minAge:15,skill:'skill.study',minLevel:5},
 {id:'carwash',name:'ล้างรถ',icon:'🚗',hours:3,pay:300,minAge:15},
 {id:'garden',name:'ช่วยทำสวน',icon:'🌱',hours:4,pay:500,minAge:15},
 {id:'photo',name:'ถ่ายภาพ',icon:'📷',hours:6,pay:2500,minAge:15,skill:'skill.photography',minLevel:15},
 {id:'video',name:'ตัดต่อวิดีโอ',icon:'🎬',hours:8,pay:3500,minAge:15,skill:'skill.graphic_design',minLevel:15},
 {id:'design',name:'ออกแบบกราฟิก',icon:'🎨',hours:8,pay:4000,minAge:15,skill:'skill.graphic_design',minLevel:15},
 {id:'code',name:'รับเขียนโปรแกรม',icon:'💻',hours:12,pay:12000,minAge:15,skill:'skill.programming',minLevel:20},
 {id:'music',name:'รับเล่นดนตรี',icon:'🎸',hours:5,pay:2500,minAge:18,skill:'skill.guitar',minLevel:40},
 {id:'translate',name:'รับแปลภาษา',icon:'🌐',hours:6,pay:2000,minAge:15,skill:'skill.english',minLevel:20},
] as const;
export const BUSINESSES=[
 {id:'online',name:'ร้านค้าออนไลน์',icon:'📦',capital:10000,revenue:12000,cost:8000,hours:15},
 {id:'cafe',name:'ร้านกาแฟ',icon:'☕',capital:150000,revenue:65000,cost:50000,hours:25},
 {id:'restaurant',name:'ร้านอาหาร',icon:'🍜',capital:250000,revenue:110000,cost:85000,hours:30},
 {id:'software',name:'บริษัทซอฟต์แวร์',icon:'💻',capital:100000,revenue:75000,cost:50000,hours:25},
 {id:'fitness',name:'ฟิตเนส',icon:'🏋️',capital:700000,revenue:140000,cost:110000,hours:25},
 {id:'tutoring',name:'โรงเรียนสอนพิเศษ',icon:'📚',capital:80000,revenue:45000,cost:30000,hours:20},
 {id:'petshop',name:'ร้านขายสัตว์เลี้ยงและอุปกรณ์',icon:'🐾',capital:120000,revenue:55000,cost:43000,hours:22},
 {id:'property',name:'กิจการบริหารอสังหาริมทรัพย์',icon:'🏠',capital:500000,revenue:85000,cost:60000,hours:20},
] as const;
export const MANAGER_MONTHLY_COST=12000;
