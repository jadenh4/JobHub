const list = document.getElementById("list");
const form = document.getElementById("form");
const refreshBtn = document.getElementById("refresh");
const pick = document.getElementById("pick");
const out = document.getElementById("out");

async function fetchApps() {
  const res = await fetch("/api/apps");
  return await res.json();
}

function fmtDate(iso) {
  const d = new Date(iso);
  return d.toLocaleDateString();
}

function isDueSoon(followUpIso) {
  const now = new Date();
  const f = new Date(followUpIso);
  const diffDays = (f - now) / (1000 * 60 * 60 * 24);
  return diffDays <= 2;
}

function render(apps) {
  list.innerHTML = "";
  pick.innerHTML = "";

  if (!apps.length) {
    list.innerHTML = `<p class="hint">No applications yet. Add one 👆</p>`;
    return;
  }

  for (const a of apps) {
    const due = isDueSoon(a.follow_up_utc);
    const div = document.createElement("div");
    div.className = "item";
    div.innerHTML = `
      <div class="itemMain">
        <div class="title">${a.company} — ${a.role}</div>
        <div class="meta">
          <span class="pill">${a.status}</span>
          <span class="pill ${due ? "warn" : ""}">
            Follow up: ${fmtDate(a.follow_up_utc)}
          </span>
        </div>
        ${a.link ? `<a class="link" href="${a.link}" target="_blank">Open posting</a>` : ""}
      </div>

      <div class="itemActions">
        <select data-id="${a.id}" class="statusSel">
          ${["Applied","Interview","Offer","Rejected"]
            .map(s => `<option ${a.status===s ? "selected":""}>${s}</option>`)
            .join("")}
        </select>
        <button data-del="${a.id}" class="danger">Delete</button>
      </div>
    `;
    list.appendChild(div);

    const opt = document.createElement("option");
    opt.value = a.id;
    opt.textContent = `${a.company} — ${a.role}`;
    pick.appendChild(opt);
  }

  document.querySelectorAll(".statusSel").forEach(sel => {
    sel.addEventListener("change", async (e) => {
      const id = e.target.getAttribute("data-id");
      await fetch(`/api/apps/${id}`, {
        method: "PATCH",
        headers: {"Content-Type":"application/json"},
        body: JSON.stringify({ status: e.target.value })
      });
      load();
    });
  });

  document.querySelectorAll("button[data-del]").forEach(btn => {
    btn.addEventListener("click", async () => {
      const id = btn.getAttribute("data-del");
      await fetch(`/api/apps/${id}`, { method: "DELETE" });
      load();
    });
  });
}

async function load() {
  const apps = await fetchApps();
  render(apps);
}

form.addEventListener("submit", async (e) => {
  e.preventDefault();
  const fd = new FormData(form);
  const payload = Object.fromEntries(fd.entries());

  const res = await fetch("/api/apps", {
    method: "POST",
    headers: {"Content-Type":"application/json"},
    body: JSON.stringify(payload)
  });

  if (!res.ok) {
    alert("Company and role are required.");
    return;
  }

  form.reset();
  load();
});

document.getElementById("gen").addEventListener("click", async () => {
  const apps = await fetchApps();
  const chosen = apps.find(a => String(a.id) === pick.value);
  if (!chosen) return;

  out.value =
`Subject: Following up on my application for ${chosen.role}

Hi ${chosen.company} team,

I hope you're doing well. I wanted to follow up on my application for the ${chosen.role} position submitted on ${fmtDate(chosen.created_utc)}.

I’m still very interested in the role and would love to know if there are any updates on the hiring timeline. If helpful, I’m happy to provide anything else (portfolio, references, or additional info).

Thank you for your time,
Jaden`;
});

refreshBtn.addEventListener("click", load);

// PWA install button handling
let deferredPrompt;
const installBtn = document.getElementById("installBtn");

window.addEventListener("beforeinstallprompt", (e) => {
  e.preventDefault();
  deferredPrompt = e;
  installBtn.hidden = false;
});

installBtn.addEventListener("click", async () => {
  installBtn.hidden = true;
  if (!deferredPrompt) return;
  deferredPrompt.prompt();
  await deferredPrompt.userChoice;
  deferredPrompt = null;
});

load();
