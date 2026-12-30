import {anggota} from './anggota.js';
const el=(tag,cls,text)=>{const e=document.createElement(tag);e.className=cls;if(text)e.textContent=text;return e};
for(const a of anggota){
 const card=el('article','member');
 if(a.foto){const img=el('img','photo');img.src=a.foto;img.alt='Foto '+a.nama;card.append(img)}
 else{const i=el('div','photo',a.nama.split(' ').slice(0,2).map(w=>w[0]).join(''));i.setAttribute('aria-hidden','true');card.append(i)}
 const info=el('div','');info.append(el('h2','',a.nama));
 if(a.nim)info.append(el('p','nim','NIM '+a.nim));
 if(a.peran)info.append(el('p','role',a.peran));
 if(a.deskripsi)info.append(el('p','',a.deskripsi));
 card.append(info);document.querySelector('#team').append(card);
}
