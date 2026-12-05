const API = "/api";
let token = localStorage.getItem("campusToken") || "";
let currentUser = null;
let listingType = "lost";
let dashboardTab = "myItems";
const $ = s => document.querySelector(s);
const $$ = s => [...document.querySelectorAll(s)];
const esc = value => String(value ?? "").replace(/[&<>"']/g, c => ({ "&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;" }[c]));
const authHeaders = () => token ? { Authorization: `Bearer ${token}` } : {};
async function api(path, options = {}) {
  const headers = { ...authHeaders(), ...(options.headers || {}) };
  if (options.body && !(options.body instanceof FormData)) headers["Content-Type"] = "application/json";
  const res = await fetch(API + path, { ...options, headers });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.message || "Request failed");
  return data;
}
function toast(message) { const el=$("#toast"); el.textContent=message; el.classList.add("show"); setTimeout(()=>el.classList.remove("show"),2800); }
function setMessage(el, msg, ok=false) { el.textContent=msg; el.className=`form-message full ${ok?"success":"error"}`; }
function updateNav() {
  $("#loginNav").classList.toggle("hidden", !!currentUser);
  $("#logoutBtn").classList.toggle("hidden", !currentUser);
  $("#dashboardLink").classList.toggle("hidden", !currentUser);
  $("#dashboard").classList.toggle("hidden", !currentUser);
  if (currentUser) $("#welcomeText").textContent = `Welcome, ${currentUser.name}. Manage your reports and claims here.`;
  $$(".admin-tab").forEach(x=>x.classList.toggle("hidden", currentUser?.role !== "admin"));
}
function openModal(html) { $("#modalContent").innerHTML=html; $("#modal").classList.remove("hidden"); }
function closeModal() { $("#modal").classList.add("hidden"); }
async function refreshUser() {
  if (!token) { currentUser=null; updateNav(); return; }
  try { currentUser=(await api("/auth/me")).user; } catch { token=""; localStorage.removeItem("campusToken"); currentUser=null; }
  updateNav();
}
async function loadStats() {
  try {
    const d=await api("/admin/stats").catch(()=>null);
    if(d){$("#statItems").textContent=d.stats.items;$("#statLost").textContent=d.stats.lost;$("#statFound").textContent=d.stats.found;$("#statOpen").textContent=d.stats.open;return;}
    const items=(await api("/items")).items;
    $("#statItems").textContent=items.length;$("#statLost").textContent=items.filter(x=>x.type==="lost").length;
    $("#statFound").textContent=items.filter(x=>x.type==="found").length;$("#statOpen").textContent=items.filter(x=>x.status==="open").length;
  } catch {}
}
function itemCard(item) {
  const img=item.image ? `<img src="${esc(item.image)}" alt="${esc(item.name)}">` : `<span>${({Electronics:"🎧",Accessories:"🎒",Books:"📚","ID Cards":"🪪",Clothing:"🧥",Keys:"🔑",Other:"📦"}[item.category]||"📦")}</span>`;
  const canClaim=currentUser && String(item.createdBy?._id || item.createdBy) !== currentUser.id && item.status==="open";
  return `<article class="item-card"><div class="item-image">${img}</div><div class="item-body"><div class="item-meta"><span class="pill ${item.type}">${esc(item.type)}</span><span class="pill status">${esc(item.status)}</span></div><h3>${esc(item.name)}</h3><p>${esc(item.description)}</p><div class="item-location">⌖ ${esc(item.location)} · ${new Date(item.date).toLocaleDateString()}</div><div class="item-actions"><button class="btn btn-outline" onclick="viewItem('${item._id}')">Details</button>${canClaim?`<button class="btn btn-primary" onclick="claimItem('${item._id}')">Submit claim</button>`:""}</div></div></article>`;
}
async function loadItems() {
  const params=new URLSearchParams();
  if($("#searchInput").value.trim())params.set("search",$("#searchInput").value.trim());
  if($("#categoryFilter").value)params.set("category",$("#categoryFilter").value);
  if($("#locationFilter").value.trim())params.set("location",$("#locationFilter").value.trim());
  if($("#typeFilter").value)params.set("type",$("#typeFilter").value);
  try {
    const data=await api("/items?"+params.toString());
    $("#resultCount").textContent=`${data.count} result${data.count===1?"":"s"}`;
    $("#itemsGrid").innerHTML=data.items.length?data.items.map(itemCard).join(""):`<div class="empty">No listings match those filters. Try another search.</div>`;
  } catch(e) { $("#itemsGrid").innerHTML=`<div class="empty">${esc(e.message)}</div>`; }
}
window.viewItem=async id=>{
  try { const {item}=await api(`/items/${id}`);
    openModal(`<h2>${esc(item.name)}</h2><p><span class="pill ${item.type}">${esc(item.type)}</span> <span class="pill status">${esc(item.status)}</span></p>${item.image?`<img src="${esc(item.image)}" style="width:100%;max-height:190px;object-fit:cover;border-radius:10px">`:""}<p>${esc(item.description)}</p><p><b>Category:</b> ${esc(item.category)}<br><b>Location:</b> ${esc(item.location)}<br><b>Date:</b> ${new Date(item.date).toLocaleDateString()}<br><b>Reported by:</b> ${esc(item.createdBy?.name||"Campus user")}</p>${currentUser&&String(item.createdBy?._id)!==currentUser.id&&item.status==="open"?`<button class="btn btn-primary" onclick="closeModal();claimItem('${item._id}')">Submit claim</button>`:""}`);
  } catch(e){toast(e.message);}
};
window.claimItem=id=>{
  if(!currentUser){toast("Please log in before submitting a claim");showAuth("login");return;}
  openModal(`<h2>Submit a claim</h2><p>Describe a detail that helps verify this item belongs to you.</p><form id="claimForm"><label>Why is this item yours?<textarea name="message" rows="4" minlength="10" required placeholder="Mention a unique feature, contents, or identifying detail…"></textarea></label><button class="btn btn-primary">Send claim</button></form>`);
  $("#claimForm").onsubmit=async e=>{e.preventDefault();try{await api("/claims",{method:"POST",body:JSON.stringify({itemId:id,message:e.target.message.value})});closeModal();toast("Claim submitted successfully");await loadDashboard("myClaims");}catch(err){toast(err.message);}};
};
function showAuth(mode="login") {
  const isLogin=mode==="login";
  openModal(`<h2>${isLogin?"Welcome back":"Create your account"}</h2><p>${isLogin?"Log in to manage reports and claims.":"Join your campus lost and found community."}</p><form id="authForm">${isLogin?"":'<label>Full name<input name="name" required maxlength="80"></label>'}<label>Email address<input type="email" name="email" required placeholder="you@campus.edu"></label><label>Password<input type="password" name="password" minlength="8" required placeholder="At least 8 characters"></label><button class="btn btn-primary">${isLogin?"Login":"Create account"}</button></form><p style="font-size:13px"> ${isLogin?"New here?":"Already registered?"} <a href="#" id="switchAuth" style="color:#1f6b50;font-weight:700">${isLogin?"Create an account":"Login instead"}</a></p>`);
  $("#switchAuth").onclick=e=>{e.preventDefault();showAuth(isLogin?"register":"login");};
  $("#authForm").onsubmit=async e=>{e.preventDefault();const body=Object.fromEntries(new FormData(e.target).entries());try{const d=await api(`/auth/${mode}`,{method:"POST",body:JSON.stringify(body)});token=d.token;localStorage.setItem("campusToken",token);currentUser=d.user;updateNav();closeModal();toast(isLogin?"Logged in":"Account created");await loadDashboard();}catch(err){toast(err.message);}};
}
async function loadDashboard(tab=dashboardTab) {
  if(!currentUser)return;
  dashboardTab=tab; const el=$("#dashboardContent");el.innerHTML='<div class="empty">Loading…</div>';
  try {
    if(tab==="myItems"){
      const d=await api("/items/mine");
      el.innerHTML=table(["Item","Type","Status","Date","Actions"],d.items.map(i=>[esc(i.name),esc(i.type),esc(i.status),new Date(i.createdAt).toLocaleDateString(),`<div class="inline-actions"><button class="small-btn" onclick="editItem('${i._id}','${esc(i.status)}')">Change status</button><button class="small-btn danger" onclick="deleteItem('${i._id}')">Delete</button></div>`]));
    } else if(tab==="myClaims"||tab==="receivedClaims"){
      const d=await api(`/claims/${tab==="myClaims"?"mine":"received"}`);
      el.innerHTML=table(["Item","Claimant / Message","Status","Date","Action"],d.claims.map(c=>[esc(c.item?.name||"Deleted item"),tab==="myClaims"?esc(c.message):`${esc(c.claimant?.name||"")}<br>${esc(c.message)}`,esc(c.status),new Date(c.createdAt).toLocaleDateString(),tab==="receivedClaims"&&c.status==="pending"?`<div class="inline-actions"><button class="small-btn" onclick="reviewClaim('${c._id}','approved')">Approve</button><button class="small-btn danger" onclick="reviewClaim('${c._id}','rejected')">Reject</button></div>`:"—"]));
    } else if(tab==="admin"&&currentUser.role==="admin"){
      const [s,items,claims]=await Promise.all([api("/admin/stats"),api("/admin/items"),api("/admin/claims")]);
      const x=s.stats;
      el.innerHTML=`<div class="dashboard-stats">${Object.entries({Users:x.users,Items:x.items,Lost:x.lost,Found:x.found,"Open items":x.open,"Total claims":x.claims,"Pending claims":x.pendingClaims}).map(([k,v])=>`<div class="metric"><b>${v}</b><span>${k}</span></div>`).join("")}</div><h3>Manage item status</h3>${table(["Item","Reported by","Status","Update"],items.items.map(i=>[esc(i.name),esc(i.createdBy?.name||""),esc(i.status),`<button class="small-btn" onclick="adminStatus('${i._id}')">Update status</button> <button class="small-btn danger" onclick="adminDelete('${i._id}')">Delete</button>`]))}<h3>All claims (${claims.claims.length})</h3>${table(["Item","Claimant","Status","Message"],claims.claims.map(c=>[esc(c.item?.name||"Deleted"),esc(c.claimant?.name||""),esc(c.status),esc(c.message)]))}`;
    }
  }catch(e){el.innerHTML=`<div class="empty">${esc(e.message)}</div>`;}
  $$(".dash-tabs .tab").forEach(b=>b.classList.toggle("active",b.dataset.dash===tab));
}
function table(headers,rows){if(!rows.length)return '<div class="empty">Nothing to show yet.</div>';return `<table class="dash-table"><thead><tr>${headers.map(h=>`<th>${h}</th>`).join("")}</tr></thead><tbody>${rows.map(r=>`<tr>${r.map(c=>`<td>${c}</td>`).join("")}</tr>`).join("")}</tbody></table>`;}
window.editItem=async id=>{const status=prompt("Enter status: open, claimed, returned, closed");if(!status)return;try{await api(`/items/${id}`,{method:"PUT",body:JSON.stringify({status})});toast("Listing updated");loadDashboard("myItems");loadItems();}catch(e){toast(e.message);}};
window.deleteItem=async id=>{if(!confirm("Delete this listing and its claims?"))return;try{await api(`/items/${id}`,{method:"DELETE"});toast("Listing deleted");loadDashboard("myItems");loadItems();loadStats();}catch(e){toast(e.message);}};
window.reviewClaim=async(id,status)=>{try{await api(`/claims/${id}/review`,{method:"PATCH",body:JSON.stringify({status})});toast(`Claim ${status}`);loadDashboard("receivedClaims");loadItems();}catch(e){toast(e.message);}};
window.adminStatus=async id=>{const status=prompt("New status: open, claimed, returned, closed");if(!status)return;try{await api(`/admin/items/${id}/status`,{method:"PATCH",body:JSON.stringify({status})});toast("Status updated");loadDashboard("admin");loadItems();}catch(e){toast(e.message);}};
window.adminDelete=async id=>{if(!confirm("Permanently delete this item?"))return;try{await api(`/admin/items/${id}`,{method:"DELETE"});toast("Item deleted");loadDashboard("admin");loadItems();loadStats();}catch(e){toast(e.message);}};
$("#loginNav").onclick=()=>showAuth("login");
$("#logoutBtn").onclick=()=>{token="";currentUser=null;localStorage.removeItem("campusToken");updateNav();toast("Logged out");loadItems();};
$("#closeModal").onclick=closeModal;$("#modal").onclick=e=>{if(e.target.id==="modal")closeModal();};
$("#searchBtn").onclick=loadItems;$("#searchInput").onkeydown=e=>{if(e.key==="Enter")loadItems();};
$$(".form-tabs .tab").forEach(b=>b.onclick=()=>{$$(".form-tabs .tab").forEach(x=>x.classList.remove("active"));b.classList.add("active");listingType=b.dataset.type;});
$$(".dash-tabs .tab").forEach(b=>b.onclick=()=>loadDashboard(b.dataset.dash));
$("#itemForm").onsubmit=async e=>{
  e.preventDefault();if(!currentUser){toast("Please log in to report an item");showAuth("login");return;}
  const form=new FormData(e.target);form.set("type",listingType);
  const msg=$("#itemFormMessage");msg.textContent="Submitting…";
  try{const d=await api("/items",{method:"POST",body:form});setMessage(msg,"Your report has been published.",true);e.target.reset();await loadItems();await loadStats();
    if(d.possibleMatches?.length)openModal(`<h2>Possible matches found</h2><p>Your report is saved. These existing reports may be related:</p>${d.possibleMatches.map(x=>`<p><b>${esc(x.name)}</b> — ${esc(x.type)} · ${esc(x.location)}</p>`).join("")}<button class="btn btn-primary" onclick="closeModal()">Done</button>`);
    else toast("Report submitted successfully");
  }catch(err){setMessage(msg,err.message);}
};
(async()=>{await refreshUser();await loadItems();await loadStats();const date=$("#itemForm [name=date]");date.value=new Date().toISOString().slice(0,10);})();
