import {API_URL,DEMO_MODE} from './config.js';
import {DEMO_PASSWORD,demoApi} from './demo-api.js';
const $=s=>document.querySelector(s),root=$('#app'),dlg=$('dialog');
const esc=x=>String(x??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const paths={lab:'M8 3h8M10 3v7L4 19q-1 2 2 2h12q3 0 2-2l-6-9V3M7 15h10M10 18h1',box:'M3 7l9-5 9 5v10l-9 5-9-5zM3 7l9 5 9-5M12 12v10M8 5l9 5',check:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M7 12l3 3 7-7',clock:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M12 6v6l4 3',search:'M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0M15 15l6 6',plus:'M12 5v14M5 12h14'};
const icon=k=>`<svg viewBox="0 0 24 24" aria-hidden="true" stroke="currentColor" stroke-width="2" fill="none" stroke-linecap="round" stroke-linejoin="round"><path d="${paths[k]}"/></svg>`;
const logo=`<div class="logo">${icon('lab')}PinjamLab</div>`;
let user,page,rows,timer;
// VITE_DEMO_MODE: true = data demo, false = API Flask, auto = data demo hanya jika API tidak ada.
let demo;
const isDemo=()=>demo??=DEMO_MODE!=='auto'?Promise.resolve(DEMO_MODE==='true'):fetch(API_URL+'/health').then(async r=>{try{return !(r.ok&&(await r.json()).status==='ok')}catch{return true}}).catch(e=>{demo=undefined;throw e});
async function api(path,method='GET',body){
 if(await isDemo())try{return await demoApi(path,method,body)}
  catch(e){if(e.status===401&&path!=='login'){dlg.close();auth()}throw e}
 const r=await fetch(API_URL+'/'+path,{method,headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});
 if(r.status===204)return;
 const data=await r.json();
 if(!r.ok){if(r.status===401&&path!=='login'){dlg.close();auth()}throw Error(data.error)}
 return data;
}
function toast(s){$('output').textContent=s;clearTimeout(timer);timer=setTimeout(()=>$('output').textContent='',2400)}
const input=(name,label,type='text',val='',extra='')=>`<label>${label}<input name="${name}" type="${type}" value="${esc(val)}" ${extra} required></label>`;
const pwd=()=>input('password','Kata sandi','password','','minlength="8" maxlength="128" placeholder="Minimal 8 karakter"');
const regFields=()=>input('nama','Nama lengkap','text','','maxlength="80"')+input('nim','NIM','text','','inputmode="numeric" pattern="[0-9]{3,20}"');
function auth(reg=false){
 user=null;
 root.innerHTML=`<div class="auth"><form class="panel">${logo}<h1>${reg?'Daftar akun mahasiswa':'Masuk ke PinjamLab'}</h1><p>${reg?'Gunakan NIM untuk membuat akun.':'Cek ketersediaan alat laboratorium.'}</p>
 ${reg?regFields():input('login','NIM atau ID petugas')}${pwd()}${reg?input('confirm','Ulangi kata sandi','password'):''}
 <p class="error" role="alert"></p><button class="btn">${reg?'Daftar':'Masuk'}</button>
 <button class="link" type="button">${reg?'Sudah punya akun? Masuk':'Mahasiswa baru? Daftar di sini'}</button><a class="profile-link" href="profil.html">Profil anggota kelompok</a></form></div>`;
 isDemo().then(d=>{if(d&&!reg&&$('.panel p'))$('.panel p').insertAdjacentHTML('afterend',`<div class="info">Mode demo. Masuk dengan PT01 (petugas) atau 001 (mahasiswa), kata sandi <b>${DEMO_PASSWORD}</b>.</div>`)}).catch(()=>{});
 $('.link').onclick=()=>auth(!reg);
 $('form').onsubmit=async e=>{
  e.preventDefault();const data=Object.fromEntries(new FormData(e.target));
  try{
   if(reg){
    if(data.confirm!==data.password)throw Error('Kata sandi belum sama.');
    delete data.confirm;await api('register','POST',data);auth();$('input').value=data.nim;toast('Akun dibuat. Silakan masuk.');return;
   }
   user=await api('login','POST',data);await show('dashboard');
  }catch(err){if($('.error'))$('.error').textContent=err.message;else toast(err.message)}
 };
}
const names={dashboard:'Dashboard',alat:'Alat',mahasiswa:'Mahasiswa',peminjaman:'Peminjaman'};
const dateID=v=>v?new Date(v+'T00:00:00').toLocaleDateString('id-ID',{day:'numeric',month:'short',year:'numeric'}):'—';
const status=v=>`<span class="tag ${v==='Dipinjam'?'busy':'good'}">${v}</span>`;
async function show(key){
 const dash=key==='dashboard',loan=key==='peminjaman',staff=user.role==='petugas';
 const list=await api(dash?'alat':key);page=key;rows=list;
 const free=list.filter(r=>r.status==='Tersedia').length;
 const stats=[['Total alat',list.length,'box',''],['Tersedia',free,'check','good'],['Sedang dipinjam',list.length-free,'clock','busy']];
 const cols={dashboard:['ID','Nama alat','Status','Batas kembali'],alat:['ID','Nama alat','Status','Tindakan'],mahasiswa:['ID','Nama mahasiswa','NIM','Tindakan'],peminjaman:['Mahasiswa','Alat','Batas kembali','Status','Tindakan']};
 const title=dash?'Dashboard':loan?'Daftar peminjaman':'Data '+key;
 root.innerHTML=`<header>${logo}<nav>${Object.keys(names).filter(k=>staff||k==='dashboard').map(k=>`<button data-page="${k}" class="${key===k?'on':''}">${names[k]}</button>`).join('')}</nav><div class="user"><a href="profil.html">Profil anggota</a> ${staff?'Petugas':esc(user.nama)} <button id="out">Keluar</button></div></header>
 <main><div class="line"><div><h1>${title}</h1><p>${{dashboard:'Pantau ketersediaan setiap unit alat laboratorium.',alat:'Setiap ID mewakili satu unit alat.',mahasiswa:'Kelola identitas mahasiswa yang terdaftar.',peminjaman:'Catat peminjaman dan pengembalian alat.'}[key]}</p></div>
 ${dash?'':`<button class="btn" id="add">${icon('plus')}${loan?'Catat pinjaman':'Tambah '+key}</button>`}</div>
 ${dash?`<div class="stats">${stats.map(([l,n,k,c])=>`<div class="stat"><span class="ico ${c}">${icon(k)}</span><div>${l}<strong>${n}</strong></div></div>`).join('')}</div>`:''}
 <section><div class="line"><h2>${dash?'Ketersediaan alat':loan?'Riwayat transaksi':'Daftar '+key}</h2><div class="search">${icon('search')}<input type="search" aria-label="Cari" placeholder="${loan?'Cari mahasiswa atau alat':key==='mahasiswa'?'Cari nama atau NIM':'Cari nama atau ID alat'}"></div></div>
 <div class="scroll"><table><thead><tr>${cols[key].map(c=>'<th>'+c+'</th>').join('')}</tr></thead><tbody></tbody></table></div><footer></footer></section></main>`;
 document.querySelectorAll('nav button').forEach(b=>b.onclick=()=>show(b.dataset.page).catch(e=>toast(e.message)));
 $('#out').onclick=async()=>{try{await api('logout','POST',{});auth()}catch(e){toast(e.message)}};
 if(!dash)$('#add').onclick=()=>edit().catch(e=>toast(e.message));
 $('.search input').oninput=draw;draw();
}
function draw(){
 const q=$('.search input').value.trim().toLowerCase();
 const list=rows.filter(o=>Object.values(o).join(' ').toLowerCase().includes(q));
 $('tbody').innerHTML=list.map(r=>{
  const actions=`<div class="actions"><button data-id="${r.id}">Ubah</button><button data-id="${r.id}" data-del="1">Hapus</button></div>`;
  const cells={dashboard:[r.id,esc(r.nama),status(r.status),dateID(r.batas)],alat:[r.id,esc(r.nama),status(r.status),actions],mahasiswa:[r.id,esc(r.nama),esc(r.nim),actions],peminjaman:[esc(r.mahasiswa)+' ('+r.mahasiswa_id+')',esc(r.alat)+' '+r.alat_id,dateID(r.batas),status(r.status),actions]}[page];
  return '<tr>'+cells.map(x=>'<td>'+x+'</td>').join('')+'</tr>'
 }).join('')||'<tr><td colspan="5">Data tidak ditemukan.</td></tr>';
 $('footer').textContent=list.length+' dari '+rows.length+(page==='peminjaman'?' transaksi':' data');
 document.querySelectorAll('[data-id]').forEach(b=>b.onclick=()=>edit(rows.find(o=>o.id===b.dataset.id),!!b.dataset.del).catch(e=>toast(e.message)));
}
function select(name,label,opts){
 return `<label>${label}<select name="${name}" required>${opts.map(([k,v])=>`<option value="${esc(k)}">${esc(v)}</option>`).join('')}</select></label>`;
}
async function edit(old,del=false){
 const loan=page==='peminjaman',label=loan?'pinjaman':page;
 let fields,title=del?'Hapus '+label+'?':old?'Ubah '+label+' '+old.id:loan?'Catat pinjaman':'Tambah '+label;
 if(del)fields=`<p>Hapus ${old.id} · ${esc(old.nama||old.mahasiswa+' — '+old.alat)}? Data yang dihapus tidak dapat dipulihkan.</p>`;
 else if(loan){
  if(old)fields=`<div class="info">${esc(old.mahasiswa)} (${old.mahasiswa_id}) · ${esc(old.alat)} ${old.alat_id}</div>`+select('status','Status',[['Dipinjam','Dipinjam'],['Dikembalikan','Dikembalikan']]);
  else{
   const [m,a]=await Promise.all([api('mahasiswa'),api('alat')]);
   const free=a.filter(o=>o.status==='Tersedia');
   if(!m.length||!free.length)throw Error('Perlu mahasiswa dan alat yang tersedia.');
   const options=list=>list.map(o=>[o.id,o.nama+' ('+o.id+')']);
   fields=select('mahasiswa_id','Mahasiswa',options(m))+select('alat_id','Alat tersedia',options(free));
  }
  fields+=input('batas','Batas kembali','date',old?.batas);
 }else fields=page==='alat'?input('nama','Nama alat'):regFields()+(old?'':pwd());
 dlg.innerHTML=`<form><h2>${title}</h2>${fields}<p class="error" role="alert"></p><div class="actions"><button type="button" class="btn alt">Batal</button><button class="btn ${del?'red':''}">${del?'Hapus':'Simpan'}</button></div></form>`;
 const form=dlg.querySelector('form');
 if(old&&!del)for(const el of form.elements)if(el.name)el.value=old[el.name];
 dlg.querySelector('.alt').onclick=()=>dlg.close();
 form.onsubmit=async e=>{
  e.preventDefault();const btn=form.querySelector('button:last-child');btn.disabled=true;
  try{await api(page+(old?'/'+old.id:''),del?'DELETE':old?'PATCH':'POST',Object.fromEntries(new FormData(form)));
   dlg.close();await show(page);toast(del?'Data dihapus.':'Data tersimpan.');
  }catch(err){if(dlg.open)dlg.querySelector('.error').textContent=err.message;else toast(err.message)}
  finally{btn.disabled=false}
 };
 dlg.showModal();
}
api('me').then(u=>{user=u;return show('dashboard')}).catch(()=>auth());
