'use strict';
// Mode demo: pengganti API Flask saat hanya front-end yang di-deploy (misalnya di Vercel).
// Aturannya mengikuti backend/app.py. Data disimpan di sessionStorage tab ini saja.
export const DEMO_PASSWORD='demo1234';
export const demoApi=(()=>{
 const KEY='pinjamlab-demo';
 const seed=()=>({uid:null,pwd:{},counts:{alat:4,mahasiswa:2,peminjaman:2},
  mahasiswa:[{id:'M01',nama:'Dina',nim:'001'},{id:'M02',nama:'Rafi',nim:'002'}],
  alat:['Proyektor','Kamera','Mikroskop','Multimeter'].map((nama,i)=>({id:'A0'+(i+1),nama})),
  peminjaman:[{id:'P01',mahasiswa_id:'M01',alat_id:'A01',batas:'2026-12-12',status:'Dipinjam'},
              {id:'P02',mahasiswa_id:'M02',alat_id:'A02',batas:'2026-12-13',status:'Dikembalikan'}]});
 let db;
 try{db=JSON.parse(sessionStorage.getItem(KEY))}catch{}
 db=db||seed();
 const save=()=>{try{sessionStorage.setItem(KEY,JSON.stringify(db))}catch{}};
 const fail=(status,msg)=>{throw Object.assign(Error(msg),{status})};
 const hash=async s=>[...new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(s)))].map(b=>b.toString(16).padStart(2,'0')).join('');
 const field=(d,k)=>{const v=(d[k]||'').trim();if(!v||v.length>80)fail(400,'Lengkapi '+k+' (maksimal 80 karakter).');return v};
 const nextId=k=>k[0].toUpperCase()+String(++db.counts[k]).padStart(2,'0');
 const active=(aid,not)=>db.peminjaman.find(p=>p.alat_id===aid&&p.id!==not&&p.status==='Dipinjam');
 const me=()=>{
  if(db.uid==='PT01')return{id:'PT01',nama:'Petugas',role:'petugas'};
  const s=db.mahasiswa.find(s=>s.id===db.uid);
  return s?{id:s.id,nama:s.nama,role:'mahasiswa'}:fail(401,'Silakan masuk kembali.');
 };
 const view=(k,r)=>{
  if(k==='alat'){const p=active(r.id);return{...r,status:p?'Dipinjam':'Tersedia',batas:p?p.batas:null}}
  if(k==='peminjaman')return{...r,mahasiswa:db.mahasiswa.find(m=>m.id===r.mahasiswa_id).nama,alat:db.alat.find(a=>a.id===r.alat_id).nama};
  return{...r};
 };
 async function saveStudent(d,old){
  const nim=field({...old,...d},'nim'),nama=field({...old,...d},'nama'),pw=d.password||'';
  if(!/^[0-9]{3,20}$/.test(nim))fail(400,'NIM harus terdiri dari 3–20 angka.');
  if(db.mahasiswa.some(s=>s.nim===nim&&s!==old))fail(409,'NIM sudah terdaftar.');
  if((!old||pw)&&(pw.length<8||pw.length>128))fail(400,'Gunakan kata sandi 8–128 karakter.');
  const hashed=pw&&await hash(pw),row=old||{id:nextId('mahasiswa')};
  Object.assign(row,{nama,nim});if(!old)db.mahasiswa.push(row);
  if(hashed)db.pwd[row.id]=hashed;
  return view('mahasiswa',row);
 }
 function saveLoan(d,old){
  const ref=old||d,mid=field(ref,'mahasiswa_id'),aid=field(ref,'alat_id');
  if(!db.mahasiswa.some(m=>m.id===mid)||!db.alat.some(a=>a.id===aid))fail(400,'Mahasiswa atau alat tidak ditemukan.');
  const batas=d.batas??ref.batas,status=old?d.status??old.status:'Dipinjam';
  if(!/^\d{4}-\d{2}-\d{2}$/.test(batas)||isNaN(new Date(batas)))fail(400,'Tanggal tidak valid.');
  if(!['Dipinjam','Dikembalikan'].includes(status))fail(400,'Status tidak valid.');
  if(status==='Dipinjam'&&active(aid,old?.id))fail(409,'Alat sedang dipinjam.');
  const row=old||{id:nextId('peminjaman')};
  Object.assign(row,{mahasiswa_id:mid,alat_id:aid,batas,status});if(!old)db.peminjaman.push(row);
  return view('peminjaman',row);
 }
 async function handle(path,method,d){
  if(path==='me')return me();
  if(path==='register')return saveStudent(d);
  if(path==='logout'){db.uid=null;return}
  if(path==='login'){
   const key=field(d,'login'),s=db.mahasiswa.find(s=>s.nim===key),id=key==='PT01'?key:s?.id;
   const ok=id&&(db.pwd[id]?db.pwd[id]===await hash(d.password||''):d.password===DEMO_PASSWORD);
   if(!ok)fail(401,'ID atau kata sandi salah.');
   db.uid=id;return me();
  }
  const [kind,id]=path.split('/');
  if(!['alat','mahasiswa','peminjaman'].includes(kind))fail(404,'Koleksi tidak ditemukan.');
  if(me().role!=='petugas'&&!(kind==='alat'&&method==='GET'))fail(403,'Khusus petugas.');
  const old=id&&db[kind].find(r=>r.id===id);
  if(id&&!old)fail(404,'Data tidak ditemukan.');
  if(method==='GET')return old?view(kind,old):db[kind].map(r=>view(kind,r));
  if(method==='DELETE'){
   if(kind!=='peminjaman'&&db.peminjaman.some(p=>p[kind+'_id']===id))fail(409,'Data masih dirujuk oleh transaksi.');
   db[kind]=db[kind].filter(r=>r!==old);return;
  }
  if(kind==='mahasiswa')return saveStudent(d,old);
  if(kind==='peminjaman')return saveLoan(d,old);
  const nama=field(d,'nama'),row=old||{id:nextId('alat')};
  row.nama=nama;if(!old)db.alat.push(row);
  return view('alat',row);
 }
 return async(path,method='GET',body={})=>{const out=await handle(path,method,body);save();return out};
})();
