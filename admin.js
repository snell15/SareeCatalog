'use strict';const C=window.SHOP||{},E=id=>document.getElementById(id);let db,rows=[],pictures=[],toastTimer;const fields=['name','category','price','old_price','color','description','badge'];const say=s=>E('message').textContent=s;
function toast(s){const t=E('toast');t.textContent=s;t.hidden=false;clearTimeout(toastTimer);toastTimer=setTimeout(()=>t.hidden=true,4500)}
function B(text,fn,cls=''){const b=document.createElement('button');b.type='button';b.textContent=text;b.className=cls;b.onclick=fn;return b}
function cleanup(){pictures.forEach(p=>{if(p.preview)URL.revokeObjectURL(p.preview)});pictures=[]}
function clearForm(){HTMLFormElement.prototype.reset.call(E('product-form'));E('product-id').value='';E('photos').value='';E('active').checked=true;E('sold_out').checked=false;E('form-title').textContent='Add New Saree';cleanup();drawPhotos()}
E('clear').onclick=clearForm;
function drawPhotos(){const box=E('photo-previews');box.replaceChildren();pictures.forEach((p,i)=>{const div=document.createElement('div');div.className='pic';const img=document.createElement('img');img.src=p.preview||p.url;img.alt=`Saree photo ${i+1}`;div.append(img,B('×',()=>{if(p.preview)URL.revokeObjectURL(p.preview);pictures.splice(i,1);drawPhotos()},'danger'));div.append(B(i===0?'Main photo':'Set main',()=>{pictures.splice(i,1);pictures.unshift(p);drawPhotos()},'secondary'));div.append(B('←',()=>shift(i,-1),'secondary'),B('→',()=>shift(i,1),'secondary'));box.append(div)})}
function shift(i,d){const j=i+d;if(j<0||j>=pictures.length)return;[pictures[i],pictures[j]]=[pictures[j],pictures[i]];drawPhotos()}
E('photos').onchange=()=>{const files=[...E('photos').files];if(pictures.length+files.length>8){say('Maximum 8 photos per saree.');E('photos').value='';return}for(const file of files){if(!['image/jpeg','image/png','image/webp'].includes(file.type)||file.size>5*1024*1024){say('Only JPG, PNG or WebP photos up to 5 MB each.');E('photos').value='';return}}for(const file of files)pictures.push({file,preview:URL.createObjectURL(file)});E('photos').value='';drawPhotos()};
async function auth(){const {data:{user}}=await db.auth.getUser();if(!user){E('login').hidden=false;E('dashboard').hidden=true;return}const {data,error}=await db.from('admins').select('user_id').eq('user_id',user.id).maybeSingle();if(error||!data){say('Not an approved administrator');await db.auth.signOut();E('login').hidden=false;E('dashboard').hidden=true;return}E('login').hidden=true;E('dashboard').hidden=false;await load()}
E('login-form').onsubmit=async e=>{e.preventDefault();if(!db)return;const {error}=await db.auth.signInWithPassword({email:E('email').value,password:E('password').value});if(error){say(error.message);return}say('');await auth()};E('logout').onclick=async()=>{await db.auth.signOut();clearForm();await auth()};
async function load(){const {data,error}=await db.from('products').select('*').order('display_order').order('created_at',{ascending:false});if(error){say(error.message);return false}rows=data||[];drawRows();return true}
function drawRows(){E('items').replaceChildren();rows.forEach((p,i)=>{const row=document.createElement('div');row.className='item';const img=document.createElement('img');img.src=p.image_url||'';img.alt=p.name;const label=document.createElement('div');label.className='grow';label.textContent=p.name;const sub=document.createElement('small');sub.textContent=`₹${p.price} · ${p.sold_out?'SOLD OUT':'Available'}`;label.append(sub);row.append(img,label,B('↑',()=>move(i,-1),'secondary'),B('↓',()=>move(i,1),'secondary'),B('Edit',()=>edit(p),'secondary'),B(p.sold_out?'Available':'Sold out',()=>update(p.id,{sold_out:!p.sold_out})),B('Delete',()=>remove(p),'danger'));E('items').append(row)})}
function edit(p){clearForm();E('product-id').value=p.id;fields.forEach(k=>E(k).value=p[k]??'');E('active').checked=!!p.active;E('sold_out').checked=!!p.sold_out;const urls=Array.isArray(p.image_urls)&&p.image_urls.length?p.image_urls:p.image_url?[p.image_url]:[];pictures=urls.map(url=>({url}));drawPhotos();E('form-title').textContent='Edit Saree';E('product-form').scrollIntoView({behavior:'smooth'})}
async function update(id,patch){const {error}=await db.from('products').update(patch).eq('id',id);if(error){say(error.message);return}await load();toast('Saree updated')}
async function remove(p){if(!confirm(`Delete ${p.name}?`))return;const {error}=await db.from('products').delete().eq('id',p.id);if(error){say(error.message);return}await load();const failures=await removeUnreferencedImages(imageList(p));if(failures.length)say('Saree deleted, but photo cleanup needs attention: '+failures.join('; '));else toast('Saree and unused stored photos deleted')}
async function move(i,d){const j=i+d;if(j<0||j>=rows.length)return;const a=[...rows];[a[i],a[j]]=[a[j],a[i]];for(let k=0;k<a.length;k++){const {error}=await db.from('products').update({display_order:k+1}).eq('id',a[k].id);if(error){say(error.message);await load();return}}await load();toast('Order updated')}
async function upload(file){const ext={'image/jpeg':'jpg','image/png':'png','image/webp':'webp'}[file.type];const path=`products/${crypto.randomUUID()}.${ext}`;const {error}=await db.storage.from('sarees').upload(path,file,{contentType:file.type,upsert:false});if(error)throw error;return db.storage.from('sarees').getPublicUrl(path).data.publicUrl}
// Only delete files inside this project's own public sarees bucket.
function ownedStoragePath(url){
  if(!url||!C.url)return null;
  try{
    const base=new URL(C.url);
    const parsed=new URL(url);
    const prefix='/storage/v1/object/public/sarees/';
    if(parsed.origin!==base.origin||!parsed.pathname.startsWith(prefix))return null;
    const path=decodeURIComponent(parsed.pathname.slice(prefix.length));
    if(!path.startsWith('products/')||path.includes('..')||path.includes('\\'))return null;
    return path;
  }catch{return null}
}
function imageList(product){return Array.isArray(product.image_urls)&&product.image_urls.length?product.image_urls.filter(Boolean):product.image_url?[product.image_url]:[]}
async function removeUnreferencedImages(urls){
  const unique=[...new Set(urls)].filter(Boolean);
  const failures=[];
  for(const url of unique){
    const path=ownedStoragePath(url);
    if(!path)continue; // Never delete external/legacy URLs.
    // Guard against deleting an image still referenced by another product.
    const {data,error}=await db.from('products').select('id,image_url,image_urls');
    if(error){failures.push('Could not check photo references: '+error.message);continue}
    if((data||[]).some(row=>row.image_url===url||(row.image_urls||[]).includes(url)))continue;
    const result=await db.storage.from('sarees').remove([path]);
    if(result.error)failures.push(result.error.message);
  }
  return failures;
}
E('product-form').onsubmit=async e=>{e.preventDefault();if(!db)return;const save=E('save');save.disabled=true;let saved=false;try{if(pictures.length>8)throw Error('Maximum 8 photos');const p={};fields.forEach(k=>p[k]=E(k).value.trim());p.price=Number(p.price);p.old_price=Number(p.old_price)||0;p.active=E('active').checked;p.sold_out=E('sold_out').checked;const urls=[];for(let i=0;i<pictures.length;i++){say(`Uploading photo ${i+1} of ${pictures.length}...`);urls.push(pictures[i].file?await upload(pictures[i].file):pictures[i].url)}p.image_urls=urls;p.image_url=urls[0]||null;const id=E('product-id').value;const previous=id?rows.find(row=>String(row.id)===String(id)):null;const removed=previous?imageList(previous).filter(url=>!urls.includes(url)):[];say('Saving saree...');const result=await(id?db.from('products').update(p).eq('id',id).select('id'):db.from('products').insert({...p,display_order:rows.length+1}).select('id'));if(result.error)throw result.error;if(!result.data?.length)throw Error('Save not confirmed by database');saved=true;clearForm();say('');toast('✅ Saree saved successfully!');await load();if(removed.length){const failures=await removeUnreferencedImages(removed);if(failures.length)say('Saree saved, but some old photos could not be deleted: '+failures.join('; '))}}catch(err){say(saved?'Saree saved, but refresh failed: '+err.message:'Save failed: '+err.message)}finally{save.disabled=false}};
if(C.url&&C.key&&window.supabase){db=window.supabase.createClient(C.url,C.key);auth().catch(e=>say(e.message))}else say('Configure Supabase URL and publishable key in config.js');
