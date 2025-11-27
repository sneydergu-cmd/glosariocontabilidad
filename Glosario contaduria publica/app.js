// App logic for glossary: search, filter, sort, add/edit/delete, favorites, dark mode
const STORAGE_TERMS = 'glossary_terms_v2';
const STORAGE_FAVS = 'glossary_favs_v2';
const STORAGE_DARK = 'glossary_dark_v2';

const defaultTerms = [
  {id:'t1', term:'Cash', pron:'/kæʃ/', def:'Currency or deposits available for immediate use.', cat:'assets'},
  {id:'t2', term:'Accounts Receivable', pron:'/əˈkaʊnts rɪˈsiːvəbəl/', def:'Amounts owed to a business by its customers.', cat:'assets'},
  {id:'t3', term:'Inventory', pron:'/ˈɪnvəntɔːri/', def:'Goods held for sale or production.', cat:'assets'},
  {id:'t4', term:'Property, Plant & Equipment (PP&E)', pron:'/ˈprɒpərti plænt ænd ɪˈkwɪpmənt/', def:'Long-term tangible assets used in operations.', cat:'assets'},
  {id:'t5', term:'Accounts Payable', pron:'/əˈkaʊnts ˈpeɪəbəl/', def:'Amounts owed to suppliers for purchases.', cat:'liabilities'},
  {id:'t6', term:'Loans Payable', pron:'/loʊnz ˈpeɪəbəl/', def:'Obligations to repay borrowed funds.', cat:'liabilities'},
  {id:'t7', term:'Bonds Payable', pron:'/bɒndz ˈpeɪəbəl/', def:'Long-term debt instruments payable by the company.', cat:'liabilities'},
  {id:'t8', term:'Common Stock', pron:'/ˈkɒmən stɒk/', def:'Shares representing ownership in a corporation.', cat:'equity'},
  {id:'t9', term:'Retained Earnings', pron:'/rɪˈteɪnd ˈɜːrnɪŋz/', def:'Cumulative net income kept in the business.', cat:'equity'},
  {id:'t10', term:'Sales Revenue', pron:'/seɪlz ˈrɛvənuː/', def:'Income from selling products or goods.', cat:'revenues'},
  {id:'t11', term:'Service Revenue', pron:'/ˈsɜːrvɪs ˈrɛvənuː/', def:'Income from providing services.', cat:'revenues'},
  {id:'t12', term:'Cost of Goods Sold (COGS)', pron:'/kɔːst əv ɡʊdz soʊld/', def:'Direct costs of producing goods sold.', cat:'expenses'},
  {id:'t13', term:'Operating Expenses', pron:'/ˈɒpəreɪtɪŋ ɪkˈspɛnsɪz/', def:'Costs of running daily operations.', cat:'expenses'},
  {id:'t14', term:'General Ledger', pron:'/ˈdʒɛnərəl ˈlɛdʒər/', def:'Primary accounting record for all accounts.', cat:'books'},
  {id:'t15', term:'Journal', pron:'/ˈdʒɜːrnəl/', def:'Chronological record of transactions.', cat:'books'},
  {id:'t16', term:'Trial Balance', pron:'/ˈtraɪəl ˈbæləns/', def:'Listing of all ledger balances to verify equality of debits and credits.', cat:'balances'},
  {id:'t17', term:'Adjusted Trial Balance', pron:'/əˈdʒʌstɪd ˈtraɪəl ˈbæləns/', def:'Prepared after adjustments to show accurate balances.', cat:'balances'},
  {id:'t18', term:'Post-Closing Trial Balance', pron:'/poʊst-ˈkloʊzɪŋ ˈtraɪəl ˈbæləns/', def:'Prepared after closing entries showing permanent accounts.', cat:'balances'}
];

function readStore(key, fallback){
  try { return JSON.parse(localStorage.getItem(key)) || fallback; } catch(e){ return fallback; }
}
function writeStore(key, value){ localStorage.setItem(key, JSON.stringify(value)); }

let terms = readStore(STORAGE_TERMS, defaultTerms.slice());
let favs = readStore(STORAGE_FAVS, []);
let dark = localStorage.getItem(STORAGE_DARK) === 'true';

const glossaryEl = document.getElementById('glossary');
const searchInput = document.getElementById('searchInput');
const tabs = Array.from(document.querySelectorAll('.tab'));
const sortAZBtn = document.getElementById('sortAZ');
const sortZABtn = document.getElementById('sortZA');
const addTermBtn = document.getElementById('addTermBtn');
const termModal = document.getElementById('termModal');
const termInput = document.getElementById('termInput');
const pronInput = document.getElementById('pronInput');
const defInput = document.getElementById('defInput');
const catInput = document.getElementById('catInput');
const saveTermBtn = document.getElementById('saveTermBtn');
const cancelTermBtn = document.getElementById('cancelTermBtn');
const darkModeBtn = document.getElementById('darkModeBtn');

let activeCategory = 'all';
let editingId = null;

// Initialize dark mode
if(dark){ document.body.classList.add('dark'); }

// Render functions
function render(){
  glossaryEl.innerHTML = '';
  const q = (searchInput.value || '').toLowerCase();

  let list = terms.filter(t => {
    const matchesSearch = t.term.toLowerCase().includes(q) || (t.def || '').toLowerCase().includes(q);
    if(!matchesSearch) return false;
    if(activeCategory === 'all') return true;
    if(activeCategory === 'favorites') return favs.includes(t.id);
    return t.cat === activeCategory;
  });

  // default sort by term
  list.forEach(item => {
    const card = document.createElement('article');
    card.className = 'card';
    card.innerHTML = `
      <button class="fav-btn ${favs.includes(item.id)?'active':''}" aria-label="toggle favorite" data-id="${item.id}">${favs.includes(item.id)?'★':'☆'}</button>
      <h3>${escapeHtml(item.term)}</h3>
      <div class="pron">${escapeHtml(item.pron||'')}</div>
      <p>${escapeHtml(item.def||'')}</p>
      <div class="actions">
        <button class="small-btn edit-btn" data-id="${item.id}">Edit</button>
        <button class="small-btn del-btn" data-id="${item.id}">Delete</button>
      </div>
    `;
    glossaryEl.appendChild(card);
  });
  attachCardEvents();
}

function attachCardEvents(){
  document.querySelectorAll('.fav-btn').forEach(btn=>{
    btn.onclick = ()=>{
      const id = btn.dataset.id;
      if(favs.includes(id)) favs = favs.filter(x=>x!==id);
      else favs.push(id);
      writeStore(STORAGE_FAVS, favs);
      render();
    };
  });
  document.querySelectorAll('.edit-btn').forEach(btn=>{
    btn.onclick = ()=>{
      const id = btn.dataset.id;
      startEdit(id);
    };
  });
  document.querySelectorAll('.del-btn').forEach(btn=>{
    btn.onclick = ()=>{
      const id = btn.dataset.id;
      if(confirm('Delete this term?')){ terms = terms.filter(t=>t.id!==id); writeStore(STORAGE_TERMS, terms); render(); }
    };
  });
}

// Utility
function escapeHtml(s){ return String(s).replace(/[&<>"']/g, c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]); }
function uid(){ return 'id-'+Date.now()+'-'+Math.floor(Math.random()*1000); }

// Events
searchInput.addEventListener('input', ()=>render());

tabs.forEach(tab=>{
  tab.addEventListener('click', ()=>{
    tabs.forEach(t=>t.classList.remove('active'));
    tab.classList.add('active');
    activeCategory = tab.dataset.cat;
    render();
  });
});

sortAZBtn.addEventListener('click', ()=>{
  terms.sort((a,b)=>a.term.localeCompare(b.term));
  writeStore(STORAGE_TERMS, terms);
  render();
});
sortZABtn.addEventListener('click', ()=>{
  terms.sort((a,b)=>b.term.localeCompare(a.term));
  writeStore(STORAGE_TERMS, terms);
  render();
});

// Modal controls
addTermBtn.addEventListener('click', ()=>{
  editingId = null;
  termInput.value=''; pronInput.value=''; defInput.value=''; catInput.value='assets';
  termModal.setAttribute('aria-hidden','false');
});
cancelTermBtn.addEventListener('click', ()=>{ termModal.setAttribute('aria-hidden','true'); });

// Save
saveTermBtn.addEventListener('click', ()=>{
  const term = termInput.value.trim(); const pron = pronInput.value.trim(); const def = defInput.value.trim(); const cat = catInput.value;
  if(!term || !def) return alert('Please fill term and definition');
  if(editingId){
    terms = terms.map(t=> t.id===editingId ? {...t, term, pron, def, cat} : t);
  } else {
    const newItem = {id: uid(), term, pron, def, cat};
    terms.push(newItem);
  }
  writeStore(STORAGE_TERMS, terms);
  termModal.setAttribute('aria-hidden','true');
  render();
});

// Edit flow
function startEdit(id){
  const it = terms.find(t=>t.id===id);
  if(!it) return;
  editingId = id;
  termInput.value = it.term; pronInput.value = it.pron || ''; defInput.value = it.def || ''; catInput.value = it.cat;
  termModal.setAttribute('aria-hidden','false');
}

// Dark mode button
darkModeBtn.addEventListener('click', ()=>{
  document.body.classList.toggle('dark');
  dark = !dark;
  localStorage.setItem(STORAGE_DARK, dark);
});

// Init
render();
