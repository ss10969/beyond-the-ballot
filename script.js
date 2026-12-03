const topics = { "Tuition": ["2026–27 UMD differential tuition", "University fee policy · 2026–27", "Full-time students in designated programs pay an additional $1,687 per semester. UMD offers a differential tuition grant to qualifying students.", "https://financialaid.umd.edu/resources-policies/differential-tuition-faqs"], "Housing": ["Maryland renter protections", "State law · October 1, 2026", "New rules address rental applications involving income-based housing subsidies and give eligible tenants an option to report positive rental payment history.", "https://dhcd.maryland.gov/news-stories/public-notices/2026-maryland-laws-impacting-housing-providers-will-take-effect-oct-1-2026"], "Transportation": ["Metro FY2027 budget", "Adopted April 23, 2026", "WMATA approved a budget that maintains fares and expands service, with additional bus and rail changes scheduled for December 2026.", "https://www.wmata.com/news/wmata-board-of-directors-adopts-fy2027-budget-with-expanded-service-and-no-fare-increase.html"], "Cost of Living": ["Minimum wage rules", "Maryland labor standards · 2026", "Maryland sets wage standards, and some counties have higher local minimum wages. Check the applicable rate for your workplace and any exceptions.", "https://labor.md.gov/labor/wages/wagehrfacts.shtml"], "Campus Resources": ["UMD student support and fees", "University policy · 2026–27", "Mandatory student fees help fund services including Shuttle-UM and sustainability initiatives. Review the fee breakdown to understand what your payment supports.", "https://www.academiccatalog.umd.edu/undergraduate/fees-expenses-financial-aid/explanation-fees/"], "Future Opportunities": ["Maryland apprenticeship incentives", "State program · launched January 28, 2026", "A $5 million initiative announced in January helps employers recruit and train registered apprentices. Payments go to eligible employers, not directly to students.", "https://www.labor.maryland.gov/whatsnews/govmoorelaunches5mincentiveprogramtoexpandmdapprenticeship.shtml"] };
const SHEETS_ENDPOINT = 'https://script.google.com/macros/s/AKfycbx7zpvWCsUTEvm351iAsMLp6keydJ0kyHwB2IEqUDysu0Vo0Q8vqGrXEx8GpcJwitIxeA/exec';
const key = 'beyond-ballot-v2';
const form = document.getElementById('ballot'), result = document.getElementById('result'), error = document.getElementById('error');
for (const topic of Object.keys(topics)) {
    const l = document.createElement('label');
    l.className = 'choice';
    const i = document.createElement('input');
    i.type = 'checkbox';
    i.autocomplete = 'off';
    i.name = 'issues';
    i.value = topic;
    l.append(i, document.createTextNode(topic));
    document.getElementById('choices').append(l);
}
function get() { return [...form.querySelectorAll('[name=issues]:checked')].map(x => x.value); }
function show(issues, msg) { result.hidden = false; result.innerHTML = '<div class="reveal"><b>02 / YOUR LIFE & PUBLIC POLICY</b><h2 style="font-size:clamp(32px,6vw,60px)">POLITICS CAN IMPROVE YOUR LIFE!</h2><p>Public policy can affect the issues you selected. Explore what recent decisions do, who they apply to, and what questions remain.</p></div><p class="small">' + msg + ' · Sources reviewed December 2, 2026. This is a curated snapshot, not a live feed.</p>'; for (const topic of issues) {
    if (!topics[topic])
        continue;
    const [title, date, desc, url] = topics[topic];
    const div = document.createElement('article');
    div.className = 'resource';
    const tag = document.createElement('p');
    tag.className = 'small';
    tag.textContent = topic.toUpperCase() + ' / ' + date;
    const h = document.createElement('h2');
    h.textContent = title;
    const p = document.createElement('p');
    p.textContent = desc;
    const a = document.createElement('a');
    a.href = url;
    a.target = '_blank';
    a.rel = 'noopener noreferrer';
    a.textContent = 'Read the official source ↗';
    div.append(tag, h, p, a);
    result.append(div);
} const c = document.createElement('div'); c.className = 'cta'; c.innerHTML = '<h2>START WITH A QUESTION.</h2><p>Read the original sources, compare perspectives, and consider what the policy means for you.</p><a href="https://www.usa.gov/voting" target="_blank" rel="noopener noreferrer">Explore nonpartisan civic information ↗</a>'; result.append(c); }
try {
    localStorage.removeItem(key);
}
catch { }
function freshBallot() { form.reset(); for (const i of form.querySelectorAll('input[type=checkbox]'))
    i.checked = false; result.hidden = true; result.replaceChildren(); error.textContent = ''; }
freshBallot();
window.addEventListener('pageshow', freshBallot);
let pending = null;
let busy = false;
form.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (busy)
        return;
    const issues = get();
    if (!issues.length) {
        error.textContent = 'Please choose at least one issue.';
        return;
    }
    error.textContent = '';
    let msg = 'Your selected topics';
    show(issues, msg);
    result.scrollIntoView({ behavior: 'smooth' });
    if (!document.getElementById('consent').checked)
        return;
    if (!/^https:\/\/script\.google\.com\/macros\/s\/[^/]+\/exec$/.test(SHEETS_ENDPOINT)) {
        error.textContent = 'Anonymous recording is not configured yet. You can still explore resources.';
        return;
    }
    const source = location.hash === '#paper' || document.getElementById('photo').files.length ? 'Print' : 'Digital';
    const signature = JSON.stringify([issues, source]);
    try {
        pending = JSON.parse(localStorage.getItem('ballot-pending') || 'null');
    }
    catch { }
    if (!pending || pending.signature !== signature) {
        pending = { signature, id: crypto.randomUUID ? crypto.randomUUID() : Date.now() + '-' + Math.random().toString(36).slice(2) + '-' + Math.random().toString(36).slice(2) };
        try {
            localStorage.setItem('ballot-pending', JSON.stringify(pending));
        }
        catch { }
    }
    busy = true;
    const btn = form.querySelector('[type=submit]');
    btn.disabled = true;
    document.getElementById('reset').disabled = true;
    error.textContent = 'Sending anonymous selections…';
    try {
        const r = await fetch(SHEETS_ENDPOINT, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=UTF-8' }, body: JSON.stringify({ id: pending.id, issues, source }), redirect: 'follow' });
        const d = await r.json();
        if (!r.ok || !d.ok)
            throw Error('Not confirmed');
        try {
            localStorage.removeItem('ballot-pending');
        }
        catch { }
        pending = null;
        error.textContent = 'Anonymous selections recorded.';
        show(issues, 'Anonymous selections recorded');
    }
    catch {
        error.textContent = 'Recording could not be confirmed. Submit again to retry; your resources remain available.';
    }
    finally {
        busy = false;
        btn.disabled = false;
        document.getElementById('reset').disabled = false;
    }
});
document.getElementById('reset').onclick = () => { form.reset(); try {
    localStorage.removeItem(key);
}
catch { } result.hidden = true; result.replaceChildren(); error.textContent = ''; };
let url;
document.getElementById('photo').onchange = e => { if (url)
    URL.revokeObjectURL(url); const img = document.getElementById('preview'), f = e.target.files[0]; if (f) {
    url = URL.createObjectURL(f);
    img.src = url;
    img.style.display = 'block';
}
else {
    img.removeAttribute('src');
    img.style.display = 'none';
} };
if (location.hash === '#paper')
    document.getElementById('paper').open = true;
