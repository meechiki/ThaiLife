import {PixelIcon} from './PixelIcon.tsx';
import {useState,type ReactNode} from 'react';
export interface CategoryItem { id:string;label:string;icon:string;count?:number; }
export function CategoryGrid({items,onSelect}:{items:readonly CategoryItem[];onSelect:(id:string)=>void}){
 const [query,setQuery]=useState("");const visible=items.filter(i=>i.label.toLocaleLowerCase().includes(query.trim().toLocaleLowerCase()));
 return <div className="space-y-2">{items.length>=6&&<input className="w-full" aria-label="ค้นหาหมวดหมู่" placeholder="ค้นหาหมวดหมู่" value={query} onChange={e=>setQuery(e.target.value)}/>}<div className="activity-grid">{visible.map(item=><button type="button" key={item.id} className="activity-tile" onClick={()=>onSelect(item.id)}><span aria-hidden="true" className="skill-icon"><PixelIcon icon={item.icon}/></span><span className="font-semibold text-sm">{item.label}</span>{item.count!==undefined&&<span className="text-xs text-[var(--text-muted)]">{item.count} ราย</span>}</button>)}</div>{!visible.length&&<p className="text-sm">ไม่พบหมวดหมู่</p>}</div>;
}
export function CategoryPage({title,onBack,children}:{title:string;onBack?:()=>void;children:ReactNode}){
 return <section className="pixel-card p-3 sm:p-4 space-y-3"><div className="flex items-center gap-3">{onBack&&<button type="button" className="pixel-btn px-3" onClick={onBack}>‹ กลับ</button>}<h2 className="font-bold">{title}</h2></div>{children}</section>;
}
export function FeaturePending({children}:{children?:ReactNode}){
 return <div className="text-sm text-[var(--text-muted)] space-y-1"><p>ระบบนี้ยังไม่เปิดให้ใช้งาน</p>{children&&<p>{children}</p>}</div>;
}
