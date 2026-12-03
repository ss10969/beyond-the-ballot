// Policy resources by topic
const topics = {
    "Tuition": [
        "2026–27 UMD differential tuition",
        "University fee policy · 2026–27",
        "Full-time students in designated programs pay an additional $1,687 per semester. UMD offers a differential tuition grant to qualifying students.",
        "https://financialaid.umd.edu/resources-policies/differential-tuition-faqs"
    ],
    "Housing": [
        "Maryland renter protections",
        "State law · October 1, 2026",
        "New rules address rental applications involving income-based housing subsidies and give eligible tenants an option to report positive rental payment history.",
        "https://dhcd.maryland.gov/news-stories/public-notices/2026-maryland-laws-impacting-housing-providers-will-take-effect-oct-1-2026"
    ],
    "Transportation": [
        "Metro FY2027 budget",
        "Adopted April 23, 2026",
        "WMATA approved a budget that maintains fares and expands service, with additional bus and rail changes scheduled for December 2026.",
        "https://www.wmata.com/news/wmata-board-of-directors-adopts-fy2027-budget-with-expanded-service-and-no-fare-increase.html"
    ],
    "Cost of Living": [
        "Minimum wage rules",
        "Maryland labor standards · 2026",
        "Maryland sets wage standards, and some counties have higher local minimum wages. Check the applicable rate for your workplace and any exceptions.",
        "https://labor.md.gov/labor/wages/wagehrfacts.shtml"
    ],
    "Campus Resources": [
        "UMD student support and fees",
        "University policy · 2026–27",
        "Mandatory student fees help fund services including Shuttle-UM and sustainability initiatives. Review the fee breakdown to understand what your payment supports.",
        "https://www.academiccatalog.umd.edu/undergraduate/fees-expenses-financial-aid/explanation-fees/"
    ],
    "Future Opportunities": [
        "Maryland apprenticeship incentives",
        "State program · launched January 28, 2026",
        "A $5 million initiative announced in January helps employers recruit and train registered apprentices. Payments go to eligible employers, not directly to students.",
        "https://www.labor.maryland.gov/whatsnews/govmoorelaunches5mincentiveprogramtoexpandmdapprenticeship.shtml"
    ]
};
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
function get() {
    return [...form.querySelectorAll('[name=issues]:checked')].map(x => x.value);
}

// Render the selected policy resources
function show(issues, msg) {
    result.hidden = false;
    result.innerHTML = '<div class="reveal"><b>02 / YOUR LIFE & PUBLIC POLICY</b><h2 style="font-size:clamp(32px,6vw,60px)">POLITICS CAN IMPROVE YOUR LIFE!</h2><p>Public policy can affect the issues you selected. Explore what recent decisions do, who they apply to, and what questions remain.</p></div><p class="small">' + msg + ' · Sources reviewed December 2, 2026. This is a curated snapshot, not a live feed.</p>';
    for (const topic of issues) {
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
    }
    const c = document.createElement('div');
    c.className = 'cta';
    c.innerHTML = '<h2>START WITH A QUESTION.</h2><p>Read the original sources, compare perspectives, and consider what the policy means for you.</p><a href="https://www.usa.gov/voting" target="_blank" rel="noopener noreferrer">Explore nonpartisan civic information ↗</a>';
    result.append(c);
}
// Screen navigation and anonymous recording
const ballotView = document.getElementById('ballot-view');
const resultView = document.getElementById('result-view');
const status = document.getElementById('record-status');
const retry = document.getElementById('retry');
const back = document.getElementById('back');
const consent = document.getElementById('consent');
let busy = false;
let pending = null;
let recordedSignature = null;

function freshBallot() {
    form.reset();
    form.querySelectorAll('input[type=checkbox]').forEach(input => input.checked = false);
    ballotView.hidden = false;
    resultView.hidden = true;
    result.replaceChildren();
    error.textContent = '';
    status.textContent = '';
    retry.hidden = true;
}

freshBallot();
window.addEventListener('pageshow', event => {
    if (event.persisted) freshBallot();
});

function openResults(issues) {
    show(issues, 'Your selected topics');
    ballotView.hidden = true;
    resultView.hidden = false;
    window.scrollTo(0, 0);
    const heading = result.querySelector('h2');
    heading.tabIndex = -1;
    heading.focus({ preventScroll: true });
}

async function recordBallot(issues) {
    if (busy) return;
    const source = location.hash === '#paper' || document.getElementById('photo').files.length ? 'Print' : 'Digital';
    const signature = JSON.stringify([issues, source]);
    if (recordedSignature === signature) {
        status.textContent = 'Anonymous selections already recorded.';
        return;
    }
    try {
        pending = JSON.parse(localStorage.getItem('ballot-pending') || 'null');
    } catch { }
    if (!pending || pending.signature !== signature) {
        pending = { signature, id: crypto.randomUUID ? crypto.randomUUID() : Date.now() + '-' + Math.random().toString(36).slice(2) };
        try { localStorage.setItem('ballot-pending', JSON.stringify(pending)); } catch { }
    }
    busy = true;
    back.disabled = true;
    retry.hidden = true;
    status.textContent = 'Sending anonymous selections…';
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 15000);
    try {
        const response = await fetch(SHEETS_ENDPOINT, {
            method: 'POST',
            headers: { 'Content-Type': 'text/plain;charset=UTF-8' },
            body: JSON.stringify({ id: pending.id, issues, source }),
            redirect: 'follow',
            signal: controller.signal
        });
        const data = await response.json();
        if (!response.ok || !data.ok) throw new Error('Not confirmed');
        recordedSignature = signature;
        try { localStorage.removeItem('ballot-pending'); } catch { }
        pending = null;
        status.textContent = 'Anonymous selections recorded.';
    } catch {
        status.textContent = 'Recording could not be confirmed. Your resources are still available.';
        retry.hidden = false;
    } finally {
        clearTimeout(timer);
        busy = false;
        back.disabled = false;
    }
}

form.addEventListener('submit', event => {
    event.preventDefault();
    const issues = get();
    if (!issues.length) {
        error.textContent = 'Please choose at least one issue.';
        return;
    }
    error.textContent = '';
    status.textContent = '';
    retry.hidden = true;
    openResults(issues);
    if (consent.checked) recordBallot(issues);
});

retry.addEventListener('click', () => {
    if (consent.checked) recordBallot(get());
});
back.addEventListener('click', () => {
    resultView.hidden = true;
    ballotView.hidden = false;
    window.scrollTo(0, 0);
});
document.getElementById('reset').addEventListener('click', freshBallot);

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
