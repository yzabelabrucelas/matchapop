// PASTE YOUR FIREBASE SETTINGS HERE (Firebase console > Project settings > Your apps)
const firebaseConfig = {
  apiKey: "AIzaSyAC9U2djimxO7FPq07Twt9wucV9yRZpG1M",
  authDomain: "matchapop-e0e27.firebaseapp.com",
  projectId: "matchapop-e0e27",
  appId: "1:148727830657:web:008442ea667f34ee759580",
};
const KEY = "matchaHub";
const $ = (id) => document.getElementById(id);
const esc = (s) =>
  String(s ?? "").replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const rows = (t) =>
  (t || "")
    .split("\n")
    .filter((x) => x.trim())
    .map((x) => x.split("|").map((y) => y.trim()));

const sample = {
  name: "BGC Matcha Weekend",
  desc: "A weekend of ceremonial matcha, oat milk lattes, hojicha pours and matcha pastries.",
  start: "2026-11-14",
  end: "2026-11-15",
  time: "10:00 AM - 8:00 PM",
  venue: "High Street South Corporate Plaza",
  address: "26th Street corner 9th Avenue, Bonifacio Global City, Taguig",
  entry: "Free Admission",
  featured: "Uji Ceremonial Flights",
  payment: "Cash, GCash & Cards",
  policy: "Pet-Friendly Courtyard",
  parking: "Basement parking at High Street South.",
  transit: "BGC Bus from Ayala.",
  tip: "Arrive before 11:30 AM for shorter queues.",
  booths: 12,
  merchants:
    "Sample Whisk Bar | 1 | Drinks\nSample Leaf Bakery | 4 | Pastries\nSample Chawan Studio | 7 | Crafts",
};

let events = [sample],
  current = 0,
  editing = null,
  tab = "overview",
  booth = null;
try {
  events = JSON.parse(localStorage.getItem(KEY)) || events;
} catch (e) {}
// Convert merchants saved as text lines into records
events.forEach((e) => {
  if (!Array.isArray(e.merchants))
    e.merchants = rows(e.merchants).map(([name, booth, category, ...l]) => ({
      name,
      booth,
      category,
      instagram: l.find((u) => /instagram/i.test(u)) || "",
      facebook: l.find((u) => /facebook|fb\./i.test(u)) || "",
      other: l.find((u) => !/instagram|facebook|fb\./i.test(u)) || "",
    }));
});
const links = (m) =>
  socials([m.instagram, m.facebook, m.other].filter(Boolean));
let auth = null,
  col = null;
if (firebaseConfig.apiKey) {
  firebase.initializeApp(firebaseConfig);
  auth = firebase.auth();
  col = firebase.firestore().collection("events");
}
const failed = (err) => alert("Not saved: " + err.message);
const save = () => {
  const e = events[current];
  if (!col || !e) return;
  e.id = e.id || col.doc().id;
  col.doc(e.id).set(e).catch(failed);
};

const date = (d) =>
  new Date(d + "T00:00").toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
const status = (e) => {
  const n = new Date().toLocaleDateString("en-CA");
  return n < e.start
    ? "Upcoming"
    : n > (e.end || e.start)
      ? "Past"
      : "Happening now";
};
const card = (icon, label, val, pink) =>
  `<div class="col-sm-6 col-lg-3"><div class="box d-flex gap-3"><span class="ico ${pink}"><i class="bi ${icon}"></i></span><div><small class="text-muted">${label}</small><div class="fw-bold">${esc(val) || "To be announced"}</div></div></div></div>`;
const note = (icon, title, text) =>
  text
    ? `<div class="d-flex gap-3 mt-3"><span class="ico"><i class="bi ${icon}"></i></span><div><b>${title}</b><div class="text-muted small">${esc(text)}</div></div></div>`
    : "";
const socials = (links) =>
  links
    .filter((u) => /^https?:\/\//i.test(u))
    .map((u) => {
      const [icon, label] = /instagram\./i.test(u)
        ? ["instagram", "Instagram"]
        : /facebook\.|fb\./i.test(u)
          ? ["facebook", "Facebook"]
          : /tiktok\./i.test(u)
            ? ["tiktok", "TikTok"]
            : ["link-45deg", "Website"];
      return `<a class="btn btn-sm btn-outline-success me-1 mt-2" href="${esc(u)}" target="_blank" rel="noopener"><i class="bi bi-${icon}"></i> ${label}</a>`;
    })
    .join("") ||
  '<p class="small text-muted mt-2 mb-0">Social links coming soon.</p>';
let sel = null,
  pick = "";
const upload = (label) =>
  `<label class="btn btn-sm btn-green org mb-2">${label}<input type="file" id="planFile" accept="image/*" hidden></label>`;
function photoPlan(e) {
  const hit = e.merchants.includes(sel) ? sel : null;
  return `<div class="row g-3"><div class="col-lg-8"><div class="box">
  ${upload("Change photo")} <button class="btn btn-sm btn-outline-danger org mb-2" data-act="planDel">Remove photo</button>
  <div class="org w-100 mb-2"><select class="form-select" id="pick" aria-label="Merchant to place"><option value="">Choose a merchant, then tap the plan to place it</option>${e.merchants.map((m, i) => `<option value="${i}" ${String(i) === pick ? "selected" : ""}>${esc(m.name)}${m.x != null ? " (placed)" : ""}</option>`).join("")}</select></div>
  <div class="position-relative"><img id="planImg" src="${esc(e.plan)}" class="w-100 rounded-3" alt="Floor plan">${e.merchants.map((m, i) => (m.x != null ? `<button class="pin ${m === hit ? "sel" : ""}" style="left:${+m.x}%;top:${+m.y}%" data-pin="${i}">${esc(m.name)}</button>` : "")).join("")}</div></div></div>
  <div class="col-lg-4"><div class="box">${hit ? `<h3 class="h5">${esc(hit.name)}</h3><p class="text-muted">${esc(hit.category)}</p>${links(hit)}` : "Select a merchant on the plan to see their social media links."}</div></div></div>`;
}
async function setPlan(file) {
  const e = events[current];
  try {
    const img = await createImageBitmap(file),
      scale = Math.min(1, 1400 / img.width),
      c = document.createElement("canvas");
    c.width = img.width * scale;
    c.height = img.height * scale;
    const x = c.getContext("2d");
    x.fillStyle = "#fff";
    x.fillRect(0, 0, c.width, c.height);
    x.drawImage(img, 0, 0, c.width, c.height);
    e.plan = c.toDataURL("image/jpeg", 0.8);
  } catch (err) {
    alert("That image could not be read. Try a JPG or PNG.");
    return;
  }
  e.merchants.forEach((m) => {
    delete m.x;
    delete m.y;
  });
  pick = "";
  save();
  render();
}
const views = {
  overview: (e) => {
    const q = encodeURIComponent(e.venue + ", " + e.address);
    return `<div class="row g-3">
${card("bi-ticket-perforated", "Entry info", e.entry, "")}${card("bi-star-fill", "Featured drinks", e.featured, "pink")}${card("bi-wallet2", "Payment", e.payment, "")}${card("bi-heart-fill", "Venue policy", e.policy, "pink")}
<div class="col-lg-5"><div class="box"><h2 class="h4">Venue & Directions</h2>
<div class="p-3 rounded-3" style="background:var(--soft)"><b>${esc(e.venue)}</b><p class="small text-muted">${esc(e.address)}</p>
<button class="btn btn-sm btn-light border" data-act="copy">Copy Address</button> <a class="btn btn-sm btn-green" target="_blank" rel="noopener" href="https://www.google.com/maps/dir/?api=1&destination=${q}">Get Directions</a></div>
${note("bi-p-square", "Parking", e.parking)}${note("bi-bus-front", "Transit Notes", e.transit)}
${e.tip ? `<div class="p-3 mt-3 rounded-3 small" style="background:var(--blush)"><b>Tip for visitors</b><br>${esc(e.tip)}</div>` : ""}</div></div>
<div class="col-lg-7"><div class="box d-flex flex-column"><h2 class="h5"><i class="bi bi-map"></i> Map Preview</h2><iframe title="Map" loading="lazy" src="https://www.google.com/maps?q=${q}&output=embed"></iframe></div></div></div>`;
  },
  merchants: (e) =>
    `<div class="d-flex gap-2 mb-3"><input class="form-control" id="search" placeholder="Search merchants or category" aria-label="Search merchants"><button class="btn btn-green org text-nowrap" data-act="madd">Add merchant</button></div><div class="row g-3">${e.merchants.map((m, i) => `<div class="col-md-4 merchant"><div class="box"><h3 class="h5">${esc(m.name)}</h3><span class="badge text-bg-light">${esc(m.category)}</span><p class="mt-2 mb-0">${m.booth ? "Booth " + esc(m.booth) : "No booth yet"}</p>${links(m)}<div class="mt-2"><button class="btn btn-sm btn-light border org" data-act="medit" data-i="${i}">Edit</button> <button class="btn btn-sm btn-outline-danger org" data-act="mdel" data-i="${i}">Delete</button></div></div></div>`).join("") || "<p>No merchants yet.</p>"}</div>`,
  floor: (e) => {
    if (e.plan) return photoPlan(e);
    const m = e.merchants,
      hit = m.find((x) => +x.booth === booth);
    return `<div class="row g-3"><div class="col-lg-8"><div class="box">${upload("Upload floor plan photo")}<p class="text-center text-muted">Main stage</p><div class="booths">${Array.from({ length: +e.booths || 0 }, (_, i) => `<button class="booth ${m.some((x) => +x.booth === i + 1) ? "taken" : ""} ${booth === i + 1 ? "sel" : ""}" data-booth="${i + 1}">${esc(m.find((x) => +x.booth === i + 1)?.name) || "Available"}</button>`).join("")}</div><p class="text-center text-muted mt-3 mb-0">Entrance</p></div></div>
<div class="col-lg-4"><div class="box">${booth ? `<h3 class="h5">${hit ? esc(hit.name) : "Available booth"}</h3><p class="text-muted">Booth ${booth}</p>${hit ? links(hit) : ""}` : "Select a merchant to see their social media links."}</div></div></div>`;
  },
  menu: (e) =>
    `<h2 class="h4">Full Menu Board</h2><p class="text-muted">See each merchant's latest menu on their social media.</p><div class="row g-3">${e.merchants.map((m) => `<div class="col-md-4"><div class="box"><h3 class="h5 mb-1">${esc(m.name)}</h3><small class="text-muted">${m.booth ? "Booth " + esc(m.booth) : ""}</small><div>${links(m)}</div></div></div>`).join("") || "<p>No merchants yet.</p>"}</div>`,
};
const tabs = [
  ["overview", "bi-compass", "Overview & Location"],
  ["merchants", "bi-shop", "Merchants Directory"],
  ["floor", "bi-grid", "Interactive Floor Plan"],
  ["menu", "bi-cup-hot", "Full Menu Board"],
];

let page = "events",
  letter = "";
const firstLetter = (name) => {
  const c = name.trim()[0]?.toUpperCase() || "#";
  return /[A-Z]/.test(c) ? c : "#";
};
function letterBar() {
  const used = new Set(allMerchants().map((m) => firstLetter(m.name)));
  if (!used.has(letter)) letter = "";
  return `<div class="d-flex flex-wrap gap-1 mb-3" aria-label="Filter merchants by first letter">${["", ..."ABCDEFGHIJKLMNOPQRSTUVWXYZ", ...(used.has("#") ? ["#"] : [])].map((l) => `<button class="btn btn-sm az ${l === letter ? "btn-green" : "btn-light border"}" data-letter="${l}" ${l && !used.has(l) ? "disabled" : ""}>${l || "All"}</button>`).join("")}</div>`;
}
// Merge merchants with the same name across all events
function allMerchants() {
  const found = new Map();
  events.forEach((e, i) =>
    e.merchants.forEach((m) => {
      const key = m.name.trim().toLowerCase();
      const x = found.get(key) || {
        name: m.name,
        category: "",
        instagram: "",
        facebook: "",
        other: "",
        joined: new Map(),
      };
      ["category", "instagram", "facebook", "other"].forEach(
        (k) => (x[k] = x[k] || m[k] || ""),
      );
      x.joined.set(i, e);
      found.set(key, x);
    }),
  );
  return [...found.values()].sort((a, b) => a.name.localeCompare(b.name));
}
const directory = () =>
  `<h1 class="h3">Matcha Merchants</h1><input class="form-control mb-3" id="search" placeholder="Search merchant, category or event" aria-label="Search merchants">${letterBar()}<div class="row g-3">${
    allMerchants()
      .map(
        (m) =>
          `<div class="col-md-4 merchant" data-first="${firstLetter(m.name)}" ${letter && firstLetter(m.name) !== letter ? "hidden" : ""}><div class="box"><h2 class="h5">${esc(m.name)}</h2><span class="badge text-bg-light">${esc(m.category)}</span><div>${links(m)}</div><p class="small fw-bold mt-3 mb-1">Events</p>${[...m.joined].map(([i, e]) => `<button class="btn btn-sm btn-light border text-start w-100 mb-1" data-go="${i}">${esc(e.name)}<small class="d-block text-muted">${date(e.start)} · ${status(e)}</small></button>`).join("")}</div></div>`,
      )
      .join("") || "<p>No merchants yet.</p>"
  }</div>`;

let opened = false,
  showPast = false;
// Events tab: a list grouped by month
function eventList() {
  const all = events
    .map((e, i) => [e, i])
    .sort(([a], [b]) => a.start.localeCompare(b.start));
  const past = all.filter(([e]) => status(e) === "Past").length;
  const months = new Map();
  all
    .filter(([e]) => showPast || status(e) !== "Past")
    .forEach(([e, i]) => {
      const month = new Date(e.start + "T00:00").toLocaleDateString("en-US", {
        month: "long",
        year: "numeric",
      });
      if (!months.has(month)) months.set(month, []);
      months.get(month).push([e, i]);
    });
  const list = [...months]
    .map(
      ([month, items]) =>
        `<h2 class="h4 mt-4">${month}</h2><div class="row g-3">${items.map(([e, i]) => `<div class="col-md-6 col-lg-4"><button class="box w-100 text-start" data-open="${i}"><span class="badge rounded-pill text-bg-success">${status(e)}</span><span class="serif d-block fs-4 mt-2">${esc(e.name)}</span><span class="d-block small"><i class="bi bi-calendar3"></i> ${date(e.start)}${e.end && e.end !== e.start ? " to " + date(e.end) : ""}</span><span class="d-block small"><i class="bi bi-clock"></i> ${esc(e.time) || "Time to be announced"}</span><span class="d-block small"><i class="bi bi-geo-alt-fill"></i> ${esc(e.venue)}</span><span class="d-block small text-muted mt-2">${e.merchants.length} merchants</span></button></div>`).join("")}</div>`,
    )
    .join("");
  return `<h1 class="h3">Matcha Events</h1>${past ? `<button class="btn btn-sm btn-light border" data-past>${showPast ? "Hide" : "Show"} past events (${past})</button>` : ""}${list || '<p class="mt-3">No upcoming events yet. Check back soon.</p>'}`;
}

function render() {
  document
    .querySelectorAll("[data-page]")
    .forEach((b) => b.classList.toggle("active", b.dataset.page === page));
  $("picker").hidden = page === "all" || !opened;
  const e = events[current];
  if (page === "all") {
    $("app").innerHTML = directory();
    return;
  }
  if (!opened || !e) {
    $("app").innerHTML = eventList();
    return;
  }
  $("picker").innerHTML = events
    .map(
      (x, i) =>
        `<option value="${i}" ${i === current ? "selected" : ""}>${esc(x.name)}</option>`,
    )
    .join("");
  if (!e) {
    $("app").innerHTML =
      '<p class="text-center">No events yet. Log in as organizer, then select “Add event”.</p>';
    return;
  }
  $("app").innerHTML =
    `<button class="btn btn-sm btn-light border mb-3" data-back><i class="bi bi-arrow-left"></i> All events</button><section class="box hero mb-3 p-4"><div class="row align-items-center g-3"><div class="col-lg-8">
  <span class="badge rounded-pill text-bg-success">${status(e)}</span><h1 class="display-5 mt-2">${esc(e.name)}</h1><p class="text-muted">${esc(e.desc)}</p>
  <div class="d-flex flex-wrap gap-3 small"><span><i class="bi bi-calendar3"></i> ${date(e.start)}${e.end && e.end !== e.start ? " to " + date(e.end) : ""}</span><span><i class="bi bi-clock"></i> ${esc(e.time)}</span><span><i class="bi bi-geo-alt-fill"></i> ${esc(e.venue)}</span></div>
  <div class="mt-3"><button class="btn btn-sm btn-green org" data-act="edit">Edit event</button> <button class="btn btn-sm btn-outline-danger org" data-act="del">Delete event</button></div></div>
  <div class="col-lg-4"><div class="row text-center">${[
    ["Merchants", e.merchants.length],
    ["Booths", +e.booths || 0],
  ]
    .map(
      ([l, n]) =>
        `<div class="col"><div class="serif fs-3">${n}</div><small class="text-muted">${l}</small></div>`,
    )
    .join("")}</div></div></div></section>
  <ul class="nav nav-pills nav-fill box p-2 mb-3">${tabs.map(([k, i, l]) => `<li class="nav-item"><button class="nav-link ${k === tab ? "active" : ""}" data-tab="${k}"><i class="bi ${i}"></i> ${l}</button></li>`).join("")}</ul>${views[tab](e)}`;
}

const fields = [
  ["name", "Event name"],
  ["desc", "Description"],
  ["start", "Start date", "date"],
  ["end", "End date", "date"],
  ["time", "Time"],
  ["venue", "Venue name"],
  ["address", "Address"],
  ["entry", "Entry info"],
  ["featured", "Featured drinks"],
  ["payment", "Payment"],
  ["policy", "Venue policy"],
  ["parking", "Parking"],
  ["transit", "Transit notes"],
  ["tip", "Visitor tip"],
  ["booths", "Number of booths", "number"],
];
function openForm(e) {
  editing = e;
  $("fields").innerHTML = fields
    .map(
      ([k, l, t]) =>
        `<label class="${t === "area" ? "col-12" : "col-md-6"}">${l}${t === "area" ? `<textarea class="form-control" rows="4" name="${k}">${esc(e?.[k])}</textarea>` : `<input class="form-control" name="${k}" type="${t || "text"}" value="${esc(e?.[k])}" ${k === "name" || k === "start" ? "required" : ""}>`}</label>`,
    )
    .join("");
  bootstrap.Modal.getOrCreateInstance($("modal")).show();
}
$("form").onsubmit = (ev) => {
  ev.preventDefault();
  const data = Object.fromEntries(new FormData(ev.target));
  data.merchants = editing ? editing.merchants : [];
  data.plan = editing?.plan || "";
  if (editing) {
    data.id = editing.id;
    events[current] = data;
  } else current = events.push(data) - 1;
  opened = true;
  save();
  booth = null;
  render();
  bootstrap.Modal.getInstance($("modal")).hide();
};
let mindex = -1;
function openMerchant(i) {
  mindex = i;
  $("mform").reset();
  const m = events[current].merchants[i];
  if (m)
    for (const f of $("mform").elements) if (f.name) f.value = m[f.name] || "";
  bootstrap.Modal.getOrCreateInstance($("mmodal")).show();
}
$("mform").onsubmit = (ev) => {
  ev.preventDefault();
  const data = Object.fromEntries(new FormData(ev.target)),
    e = events[current];
  if (+data.booth > +e.booths) {
    alert(`This event has ${+e.booths || 0} booths.`);
    return;
  }
  if (
    data.booth &&
    e.merchants.some((m, i) => i !== mindex && +m.booth === +data.booth)
  ) {
    alert("That booth is already taken.");
    return;
  }
  if (mindex < 0) e.merchants.push(data);
  else Object.assign(e.merchants[mindex], data);
  save();
  render();
  bootstrap.Modal.getInstance($("mmodal")).hide();
};
$("picker").onchange = (e) => {
  pick = "";
  current = +e.target.value;
  booth = null;
  render();
};
$("orgBtn").onclick = () => {
  if (!auth) return alert("Organizer login is not set up yet.");
  if (auth.currentUser) return auth.signOut();
  const google = new firebase.auth.GoogleAuthProvider();
  google.setCustomParameters({ prompt: "select_account" });
  auth
    .signInWithPopup(google)
    .catch((err) => alert("Sign-in failed: " + err.message));
};
document.addEventListener("click", (ev) => {
  const b = ev.target.closest(
    "[data-act],[data-tab],[data-booth],[data-pin],[data-page],[data-go],[data-letter],[data-open],[data-back],[data-past]",
  );
  if (!b) {
    if (
      ev.target.id === "planImg" &&
      pick !== "" &&
      document.body.classList.contains("organizer")
    ) {
      const r = ev.target.getBoundingClientRect(),
        m = events[current].merchants[+pick];
      if (m) {
        m.x = (((ev.clientX - r.left) / r.width) * 100).toFixed(2);
        m.y = (((ev.clientY - r.top) / r.height) * 100).toFixed(2);
        sel = m;
        pick = "";
        save();
        render();
      }
    }
    return;
  }
  if (b.dataset.letter !== undefined) {
    letter = b.dataset.letter;
    $("search").value = "";
    render();
  }
  if (b.dataset.page) {
    page = b.dataset.page;
    opened = false;
    render();
  }
  if (b.dataset.open) {
    current = +b.dataset.open;
    opened = true;
    tab = "overview";
    pick = "";
    booth = null;
    render();
    scrollTo(0, 0);
  }
  if (b.dataset.back !== undefined) {
    opened = false;
    render();
  }
  if (b.dataset.past !== undefined) {
    showPast = !showPast;
    render();
  }
  if (b.dataset.go) {
    opened = true;
    current = +b.dataset.go;
    page = "events";
    tab = "merchants";
    pick = "";
    booth = null;
    render();
    scrollTo(0, 0);
  }
  if (b.dataset.pin) {
    sel = events[current].merchants[+b.dataset.pin];
    render();
  }
  if (
    b.dataset.act === "planDel" &&
    confirm("Remove the floor plan photo and its pins?")
  ) {
    events[current].plan = "";
    events[current].merchants.forEach((m) => {
      delete m.x;
      delete m.y;
    });
    pick = "";
    save();
    render();
  }
  const { act, tab: t, booth: n } = b.dataset;
  if (t) {
    tab = t;
    render();
  }
  if (n) {
    booth = +n;
    render();
  }
  if (act === "add") {
    page = "events";
    render();
    openForm(null);
  }
  if (act === "madd") openMerchant(-1);
  if (act === "medit") openMerchant(+b.dataset.i);
  if (act === "mdel" && confirm("Delete this merchant?")) {
    events[current].merchants.splice(+b.dataset.i, 1);
    save();
    render();
  }
  if (act === "edit") openForm(events[current]);
  if (act === "del" && confirm("Delete this event?")) {
    const [gone] = events.splice(current, 1);
    current = 0;
    opened = false;
    if (col && gone.id) col.doc(gone.id).delete().catch(failed);
    render();
  }
  if (act === "copy")
    navigator.clipboard.writeText(events[current].address).then(
      () => (b.textContent = "Copied"),
      () => (b.textContent = "Copy failed"),
    );
});
document.addEventListener("change", (ev) => {
  if (ev.target.id === "planFile" && ev.target.files[0])
    setPlan(ev.target.files[0]);
  if (ev.target.id === "pick") pick = ev.target.value;
});
document.addEventListener("input", (ev) => {
  if (ev.target.id !== "search") return;
  const q = ev.target.value.toLowerCase();
  document
    .querySelectorAll(".merchant")
    .forEach(
      (c) =>
        (c.hidden =
          !c.textContent.toLowerCase().includes(q) ||
          (page === "all" && letter !== "" && c.dataset.first !== letter)),
    );
});
render();
if (col) {
  col.onSnapshot(
    (snap) => {
      const id = events[current]?.id,
        name = sel?.name;
      events = snap.docs
        .map((d) => d.data())
        .sort((a, b) => a.start.localeCompare(b.start));
      current = Math.max(
        0,
        events.findIndex((e) => e.id === id),
      );
      sel = events[current]?.merchants.find((m) => m.name === name) || null;
      render();
    },
    (err) => alert("Could not load events: " + err.message),
  );
  auth.onAuthStateChanged(async (user) => {
    document.body.classList.toggle("organizer", !!user);
    $("orgBtn").textContent = user ? "Log out" : "Organizer Login";
    if (!user) return;
    // First login: copy events saved earlier in this browser to the database
    try {
      const old = JSON.parse(localStorage.getItem(KEY));
      if (old && (await col.get()).empty) {
        for (const e of old) {
          e.id = col.doc().id;
          if (!Array.isArray(e.merchants)) e.merchants = [];
          await col.doc(e.id).set(e);
        }
      }
    } catch (err) {
      failed(err);
    }
  });
}
// PASTE YOUR FIREBASE SETTINGS HERE (Firebase console > Project settings > Your apps)
const firebaseConfig = {
  apiKey: "AIzaSyAC9U2djimxO7FPq07Twt9wucV9yRZpG1M",
  authDomain: "matchapop-e0e27.firebaseapp.com",
  projectId: "matchapop-e0e27",
  appId: "1:148727830657:web:008442ea667f34ee759580",
};
const KEY = "matchaHub";
const $ = (id) => document.getElementById(id);
const esc = (s) =>
  String(s ?? "").replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const rows = (t) =>
  (t || "")
    .split("\n")
    .filter((x) => x.trim())
    .map((x) => x.split("|").map((y) => y.trim()));

const sample = {
  name: "BGC Matcha Weekend",
  desc: "A weekend of ceremonial matcha, oat milk lattes, hojicha pours and matcha pastries.",
  start: "2026-11-14",
  end: "2026-11-15",
  time: "10:00 AM - 8:00 PM",
  venue: "High Street South Corporate Plaza",
  address: "26th Street corner 9th Avenue, Bonifacio Global City, Taguig",
  entry: "Free Admission",
  featured: "Uji Ceremonial Flights",
  payment: "Cash, GCash & Cards",
  policy: "Pet-Friendly Courtyard",
  parking: "Basement parking at High Street South.",
  transit: "BGC Bus from Ayala.",
  tip: "Arrive before 11:30 AM for shorter queues.",
  booths: 12,
  merchants:
    "Sample Whisk Bar | 1 | Drinks\nSample Leaf Bakery | 4 | Pastries\nSample Chawan Studio | 7 | Crafts",
};

let events = [sample],
  current = 0,
  editing = null,
  tab = "overview",
  booth = null;
try {
  events = JSON.parse(localStorage.getItem(KEY)) || events;
} catch (e) {}
// Convert merchants saved as text lines into records
events.forEach((e) => {
  if (!Array.isArray(e.merchants))
    e.merchants = rows(e.merchants).map(([name, booth, category, ...l]) => ({
      name,
      booth,
      category,
      instagram: l.find((u) => /instagram/i.test(u)) || "",
      facebook: l.find((u) => /facebook|fb\./i.test(u)) || "",
      other: l.find((u) => !/instagram|facebook|fb\./i.test(u)) || "",
    }));
});
const links = (m) =>
  socials([m.instagram, m.facebook, m.other].filter(Boolean));
let auth = null,
  col = null;
if (firebaseConfig.apiKey) {
  firebase.initializeApp(firebaseConfig);
  auth = firebase.auth();
  col = firebase.firestore().collection("events");
}
const failed = (err) => alert("Not saved: " + err.message);
const save = () => {
  const e = events[current];
  if (!col || !e) return;
  e.id = e.id || col.doc().id;
  col.doc(e.id).set(e).catch(failed);
};

const date = (d) =>
  new Date(d + "T00:00").toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
const status = (e) => {
  const n = new Date().toLocaleDateString("en-CA");
  return n < e.start
    ? "Upcoming"
    : n > (e.end || e.start)
      ? "Past"
      : "Happening now";
};
const card = (icon, label, val, pink) =>
  `<div class="col-sm-6 col-lg-3"><div class="box d-flex gap-3"><span class="ico ${pink}"><i class="bi ${icon}"></i></span><div><small class="text-muted">${label}</small><div class="fw-bold">${esc(val) || "To be announced"}</div></div></div></div>`;
const note = (icon, title, text) =>
  text
    ? `<div class="d-flex gap-3 mt-3"><span class="ico"><i class="bi ${icon}"></i></span><div><b>${title}</b><div class="text-muted small">${esc(text)}</div></div></div>`
    : "";
const socials = (links) =>
  links
    .filter((u) => /^https?:\/\//i.test(u))
    .map((u) => {
      const [icon, label] = /instagram\./i.test(u)
        ? ["instagram", "Instagram"]
        : /facebook\.|fb\./i.test(u)
          ? ["facebook", "Facebook"]
          : /tiktok\./i.test(u)
            ? ["tiktok", "TikTok"]
            : ["link-45deg", "Website"];
      return `<a class="btn btn-sm btn-outline-success me-1 mt-2" href="${esc(u)}" target="_blank" rel="noopener"><i class="bi bi-${icon}"></i> ${label}</a>`;
    })
    .join("") ||
  '<p class="small text-muted mt-2 mb-0">Social links coming soon.</p>';
let sel = null,
  pick = "";
const upload = (label) =>
  `<label class="btn btn-sm btn-green org mb-2">${label}<input type="file" id="planFile" accept="image/*" hidden></label>`;
function photoPlan(e) {
  const hit = e.merchants.includes(sel) ? sel : null;
  return `<div class="row g-3"><div class="col-lg-8"><div class="box">
  ${upload("Change photo")} <button class="btn btn-sm btn-outline-danger org mb-2" data-act="planDel">Remove photo</button>
  <div class="org w-100 mb-2"><select class="form-select" id="pick" aria-label="Merchant to place"><option value="">Choose a merchant, then tap the plan to place it</option>${e.merchants.map((m, i) => `<option value="${i}" ${String(i) === pick ? "selected" : ""}>${esc(m.name)}${m.x != null ? " (placed)" : ""}</option>`).join("")}</select></div>
  <div class="position-relative"><img id="planImg" src="${esc(e.plan)}" class="w-100 rounded-3" alt="Floor plan">${e.merchants.map((m, i) => (m.x != null ? `<button class="pin ${m === hit ? "sel" : ""}" style="left:${+m.x}%;top:${+m.y}%" data-pin="${i}">${esc(m.name)}</button>` : "")).join("")}</div></div></div>
  <div class="col-lg-4"><div class="box">${hit ? `<h3 class="h5">${esc(hit.name)}</h3><p class="text-muted">${esc(hit.category)}</p>${links(hit)}` : "Select a merchant on the plan to see their social media links."}</div></div></div>`;
}
async function setPlan(file) {
  const e = events[current];
  try {
    const img = await createImageBitmap(file),
      scale = Math.min(1, 1400 / img.width),
      c = document.createElement("canvas");
    c.width = img.width * scale;
    c.height = img.height * scale;
    const x = c.getContext("2d");
    x.fillStyle = "#fff";
    x.fillRect(0, 0, c.width, c.height);
    x.drawImage(img, 0, 0, c.width, c.height);
    e.plan = c.toDataURL("image/jpeg", 0.8);
  } catch (err) {
    alert("That image could not be read. Try a JPG or PNG.");
    return;
  }
  e.merchants.forEach((m) => {
    delete m.x;
    delete m.y;
  });
  pick = "";
  save();
  render();
}
const views = {
  overview: (e) => {
    const q = encodeURIComponent(e.venue + ", " + e.address);
    return `<div class="row g-3">
${card("bi-ticket-perforated", "Entry info", e.entry, "")}${card("bi-star-fill", "Featured drinks", e.featured, "pink")}${card("bi-wallet2", "Payment", e.payment, "")}${card("bi-heart-fill", "Venue policy", e.policy, "pink")}
<div class="col-lg-5"><div class="box"><h2 class="h4">Venue & Directions</h2>
<div class="p-3 rounded-3" style="background:var(--soft)"><b>${esc(e.venue)}</b><p class="small text-muted">${esc(e.address)}</p>
<button class="btn btn-sm btn-light border" data-act="copy">Copy Address</button> <a class="btn btn-sm btn-green" target="_blank" rel="noopener" href="https://www.google.com/maps/dir/?api=1&destination=${q}">Get Directions</a></div>
${note("bi-p-square", "Parking", e.parking)}${note("bi-bus-front", "Transit Notes", e.transit)}
${e.tip ? `<div class="p-3 mt-3 rounded-3 small" style="background:var(--blush)"><b>Tip for visitors</b><br>${esc(e.tip)}</div>` : ""}</div></div>
<div class="col-lg-7"><div class="box d-flex flex-column"><h2 class="h5"><i class="bi bi-map"></i> Map Preview</h2><iframe title="Map" loading="lazy" src="https://www.google.com/maps?q=${q}&output=embed"></iframe></div></div></div>`;
  },
  merchants: (e) =>
    `<div class="d-flex gap-2 mb-3"><input class="form-control" id="search" placeholder="Search merchants or category" aria-label="Search merchants"><button class="btn btn-green org text-nowrap" data-act="madd">Add merchant</button></div><div class="row g-3">${e.merchants.map((m, i) => `<div class="col-md-4 merchant"><div class="box"><h3 class="h5">${esc(m.name)}</h3><span class="badge text-bg-light">${esc(m.category)}</span><p class="mt-2 mb-0">${m.booth ? "Booth " + esc(m.booth) : "No booth yet"}</p>${links(m)}<div class="mt-2"><button class="btn btn-sm btn-light border org" data-act="medit" data-i="${i}">Edit</button> <button class="btn btn-sm btn-outline-danger org" data-act="mdel" data-i="${i}">Delete</button></div></div></div>`).join("") || "<p>No merchants yet.</p>"}</div>`,
  floor: (e) => {
    if (e.plan) return photoPlan(e);
    const m = e.merchants,
      hit = m.find((x) => +x.booth === booth);
    return `<div class="row g-3"><div class="col-lg-8"><div class="box">${upload("Upload floor plan photo")}<p class="text-center text-muted">Main stage</p><div class="booths">${Array.from({ length: +e.booths || 0 }, (_, i) => `<button class="booth ${m.some((x) => +x.booth === i + 1) ? "taken" : ""} ${booth === i + 1 ? "sel" : ""}" data-booth="${i + 1}">${esc(m.find((x) => +x.booth === i + 1)?.name) || "Available"}</button>`).join("")}</div><p class="text-center text-muted mt-3 mb-0">Entrance</p></div></div>
<div class="col-lg-4"><div class="box">${booth ? `<h3 class="h5">${hit ? esc(hit.name) : "Available booth"}</h3><p class="text-muted">Booth ${booth}</p>${hit ? links(hit) : ""}` : "Select a merchant to see their social media links."}</div></div></div>`;
  },
  menu: (e) =>
    `<h2 class="h4">Full Menu Board</h2><p class="text-muted">See each merchant's latest menu on their social media.</p><div class="row g-3">${e.merchants.map((m) => `<div class="col-md-4"><div class="box"><h3 class="h5 mb-1">${esc(m.name)}</h3><small class="text-muted">${m.booth ? "Booth " + esc(m.booth) : ""}</small><div>${links(m)}</div></div></div>`).join("") || "<p>No merchants yet.</p>"}</div>`,
};
const tabs = [
  ["overview", "bi-compass", "Overview & Location"],
  ["merchants", "bi-shop", "Merchants Directory"],
  ["floor", "bi-grid", "Interactive Floor Plan"],
  ["menu", "bi-cup-hot", "Full Menu Board"],
];

let page = "events",
  letter = "";
const firstLetter = (name) => {
  const c = name.trim()[0]?.toUpperCase() || "#";
  return /[A-Z]/.test(c) ? c : "#";
};
function letterBar() {
  const used = new Set(allMerchants().map((m) => firstLetter(m.name)));
  if (!used.has(letter)) letter = "";
  return `<div class="d-flex flex-wrap gap-1 mb-3" aria-label="Filter merchants by first letter">${["", ..."ABCDEFGHIJKLMNOPQRSTUVWXYZ", ...(used.has("#") ? ["#"] : [])].map((l) => `<button class="btn btn-sm az ${l === letter ? "btn-green" : "btn-light border"}" data-letter="${l}" ${l && !used.has(l) ? "disabled" : ""}>${l || "All"}</button>`).join("")}</div>`;
}
// Merge merchants with the same name across all events
function allMerchants() {
  const found = new Map();
  events.forEach((e, i) =>
    e.merchants.forEach((m) => {
      const key = m.name.trim().toLowerCase();
      const x = found.get(key) || {
        name: m.name,
        category: "",
        instagram: "",
        facebook: "",
        other: "",
        joined: new Map(),
      };
      ["category", "instagram", "facebook", "other"].forEach(
        (k) => (x[k] = x[k] || m[k] || ""),
      );
      x.joined.set(i, e);
      found.set(key, x);
    }),
  );
  return [...found.values()].sort((a, b) => a.name.localeCompare(b.name));
}
const directory = () =>
  `<h1 class="h3">Matcha Merchants</h1><input class="form-control mb-3" id="search" placeholder="Search merchant, category or event" aria-label="Search merchants">${letterBar()}<div class="row g-3">${
    allMerchants()
      .map(
        (m) =>
          `<div class="col-md-4 merchant" data-first="${firstLetter(m.name)}" ${letter && firstLetter(m.name) !== letter ? "hidden" : ""}><div class="box"><h2 class="h5">${esc(m.name)}</h2><span class="badge text-bg-light">${esc(m.category)}</span><div>${links(m)}</div><p class="small fw-bold mt-3 mb-1">Events</p>${[...m.joined].map(([i, e]) => `<button class="btn btn-sm btn-light border text-start w-100 mb-1" data-go="${i}">${esc(e.name)}<small class="d-block text-muted">${date(e.start)} · ${status(e)}</small></button>`).join("")}</div></div>`,
      )
      .join("") || "<p>No merchants yet.</p>"
  }</div>`;

let opened = false,
  showPast = false;
// Events tab: a list grouped by month
function eventList() {
  const all = events
    .map((e, i) => [e, i])
    .sort(([a], [b]) => a.start.localeCompare(b.start));
  const past = all.filter(([e]) => status(e) === "Past").length;
  const months = new Map();
  all
    .filter(([e]) => showPast || status(e) !== "Past")
    .forEach(([e, i]) => {
      const month = new Date(e.start + "T00:00").toLocaleDateString("en-US", {
        month: "long",
        year: "numeric",
      });
      if (!months.has(month)) months.set(month, []);
      months.get(month).push([e, i]);
    });
  const list = [...months]
    .map(
      ([month, items]) =>
        `<h2 class="h4 mt-4">${month}</h2><div class="row g-3">${items.map(([e, i]) => `<div class="col-md-6 col-lg-4"><button class="box w-100 text-start" data-open="${i}"><span class="badge rounded-pill text-bg-success">${status(e)}</span><span class="serif d-block fs-4 mt-2">${esc(e.name)}</span><span class="d-block small"><i class="bi bi-calendar3"></i> ${date(e.start)}${e.end && e.end !== e.start ? " to " + date(e.end) : ""}</span><span class="d-block small"><i class="bi bi-clock"></i> ${esc(e.time) || "Time to be announced"}</span><span class="d-block small"><i class="bi bi-geo-alt-fill"></i> ${esc(e.venue)}</span><span class="d-block small text-muted mt-2">${e.merchants.length} merchants</span></button></div>`).join("")}</div>`,
    )
    .join("");
  return `<h1 class="h3">Matcha Events</h1>${past ? `<button class="btn btn-sm btn-light border" data-past>${showPast ? "Hide" : "Show"} past events (${past})</button>` : ""}${list || '<p class="mt-3">No upcoming events yet. Check back soon.</p>'}`;
}

function render() {
  document
    .querySelectorAll("[data-page]")
    .forEach((b) => b.classList.toggle("active", b.dataset.page === page));
  $("picker").hidden = page === "all" || !opened;
  const e = events[current];
  if (page === "all") {
    $("app").innerHTML = directory();
    return;
  }
  if (!opened || !e) {
    $("app").innerHTML = eventList();
    return;
  }
  $("picker").innerHTML = events
    .map(
      (x, i) =>
        `<option value="${i}" ${i === current ? "selected" : ""}>${esc(x.name)}</option>`,
    )
    .join("");
  if (!e) {
    $("app").innerHTML =
      '<p class="text-center">No events yet. Log in as organizer, then select “Add event”.</p>';
    return;
  }
  $("app").innerHTML =
    `<button class="btn btn-sm btn-light border mb-3" data-back><i class="bi bi-arrow-left"></i> All events</button><section class="box hero mb-3 p-4"><div class="row align-items-center g-3"><div class="col-lg-8">
  <span class="badge rounded-pill text-bg-success">${status(e)}</span><h1 class="display-5 mt-2">${esc(e.name)}</h1><p class="text-muted">${esc(e.desc)}</p>
  <div class="d-flex flex-wrap gap-3 small"><span><i class="bi bi-calendar3"></i> ${date(e.start)}${e.end && e.end !== e.start ? " to " + date(e.end) : ""}</span><span><i class="bi bi-clock"></i> ${esc(e.time)}</span><span><i class="bi bi-geo-alt-fill"></i> ${esc(e.venue)}</span></div>
  <div class="mt-3"><button class="btn btn-sm btn-green org" data-act="edit">Edit event</button> <button class="btn btn-sm btn-outline-danger org" data-act="del">Delete event</button></div></div>
  <div class="col-lg-4"><div class="row text-center">${[
    ["Merchants", e.merchants.length],
    ["Booths", +e.booths || 0],
  ]
    .map(
      ([l, n]) =>
        `<div class="col"><div class="serif fs-3">${n}</div><small class="text-muted">${l}</small></div>`,
    )
    .join("")}</div></div></div></section>
  <ul class="nav nav-pills nav-fill box p-2 mb-3">${tabs.map(([k, i, l]) => `<li class="nav-item"><button class="nav-link ${k === tab ? "active" : ""}" data-tab="${k}"><i class="bi ${i}"></i> ${l}</button></li>`).join("")}</ul>${views[tab](e)}`;
}

const fields = [
  ["name", "Event name"],
  ["desc", "Description"],
  ["start", "Start date", "date"],
  ["end", "End date", "date"],
  ["time", "Time"],
  ["venue", "Venue name"],
  ["address", "Address"],
  ["entry", "Entry info"],
  ["featured", "Featured drinks"],
  ["payment", "Payment"],
  ["policy", "Venue policy"],
  ["parking", "Parking"],
  ["transit", "Transit notes"],
  ["tip", "Visitor tip"],
  ["booths", "Number of booths", "number"],
];
function openForm(e) {
  editing = e;
  $("fields").innerHTML = fields
    .map(
      ([k, l, t]) =>
        `<label class="${t === "area" ? "col-12" : "col-md-6"}">${l}${t === "area" ? `<textarea class="form-control" rows="4" name="${k}">${esc(e?.[k])}</textarea>` : `<input class="form-control" name="${k}" type="${t || "text"}" value="${esc(e?.[k])}" ${k === "name" || k === "start" ? "required" : ""}>`}</label>`,
    )
    .join("");
  bootstrap.Modal.getOrCreateInstance($("modal")).show();
}
$("form").onsubmit = (ev) => {
  ev.preventDefault();
  const data = Object.fromEntries(new FormData(ev.target));
  data.merchants = editing ? editing.merchants : [];
  data.plan = editing?.plan || "";
  if (editing) {
    data.id = editing.id;
    events[current] = data;
  } else current = events.push(data) - 1;
  opened = true;
  save();
  booth = null;
  render();
  bootstrap.Modal.getInstance($("modal")).hide();
};
let mindex = -1;
function openMerchant(i) {
  mindex = i;
  $("mform").reset();
  const m = events[current].merchants[i];
  if (m)
    for (const f of $("mform").elements) if (f.name) f.value = m[f.name] || "";
  bootstrap.Modal.getOrCreateInstance($("mmodal")).show();
}
$("mform").onsubmit = (ev) => {
  ev.preventDefault();
  const data = Object.fromEntries(new FormData(ev.target)),
    e = events[current];
  if (+data.booth > +e.booths) {
    alert(`This event has ${+e.booths || 0} booths.`);
    return;
  }
  if (
    data.booth &&
    e.merchants.some((m, i) => i !== mindex && +m.booth === +data.booth)
  ) {
    alert("That booth is already taken.");
    return;
  }
  if (mindex < 0) e.merchants.push(data);
  else Object.assign(e.merchants[mindex], data);
  save();
  render();
  bootstrap.Modal.getInstance($("mmodal")).hide();
};
$("picker").onchange = (e) => {
  pick = "";
  current = +e.target.value;
  booth = null;
  render();
};
$("orgBtn").onclick = () => {
  if (!auth) return alert("Organizer login is not set up yet.");
  if (auth.currentUser) return auth.signOut();
  const google = new firebase.auth.GoogleAuthProvider();
  google.setCustomParameters({ prompt: "select_account" });
  auth
    .signInWithPopup(google)
    .catch((err) => alert("Sign-in failed: " + err.message));
};
document.addEventListener("click", (ev) => {
  const b = ev.target.closest(
    "[data-act],[data-tab],[data-booth],[data-pin],[data-page],[data-go],[data-letter],[data-open],[data-back],[data-past]",
  );
  if (!b) {
    if (
      ev.target.id === "planImg" &&
      pick !== "" &&
      document.body.classList.contains("organizer")
    ) {
      const r = ev.target.getBoundingClientRect(),
        m = events[current].merchants[+pick];
      if (m) {
        m.x = (((ev.clientX - r.left) / r.width) * 100).toFixed(2);
        m.y = (((ev.clientY - r.top) / r.height) * 100).toFixed(2);
        sel = m;
        pick = "";
        save();
        render();
      }
    }
    return;
  }
  if (b.dataset.letter !== undefined) {
    letter = b.dataset.letter;
    $("search").value = "";
    render();
  }
  if (b.dataset.page) {
    page = b.dataset.page;
    opened = false;
    render();
  }
  if (b.dataset.open) {
    current = +b.dataset.open;
    opened = true;
    tab = "overview";
    pick = "";
    booth = null;
    render();
    scrollTo(0, 0);
  }
  if (b.dataset.back !== undefined) {
    opened = false;
    render();
  }
  if (b.dataset.past !== undefined) {
    showPast = !showPast;
    render();
  }
  if (b.dataset.go) {
    opened = true;
    current = +b.dataset.go;
    page = "events";
    tab = "merchants";
    pick = "";
    booth = null;
    render();
    scrollTo(0, 0);
  }
  if (b.dataset.pin) {
    sel = events[current].merchants[+b.dataset.pin];
    render();
  }
  if (
    b.dataset.act === "planDel" &&
    confirm("Remove the floor plan photo and its pins?")
  ) {
    events[current].plan = "";
    events[current].merchants.forEach((m) => {
      delete m.x;
      delete m.y;
    });
    pick = "";
    save();
    render();
  }
  const { act, tab: t, booth: n } = b.dataset;
  if (t) {
    tab = t;
    render();
  }
  if (n) {
    booth = +n;
    render();
  }
  if (act === "add") {
    page = "events";
    render();
    openForm(null);
  }
  if (act === "madd") openMerchant(-1);
  if (act === "medit") openMerchant(+b.dataset.i);
  if (act === "mdel" && confirm("Delete this merchant?")) {
    events[current].merchants.splice(+b.dataset.i, 1);
    save();
    render();
  }
  if (act === "edit") openForm(events[current]);
  if (act === "del" && confirm("Delete this event?")) {
    const [gone] = events.splice(current, 1);
    current = 0;
    opened = false;
    if (col && gone.id) col.doc(gone.id).delete().catch(failed);
    render();
  }
  if (act === "copy")
    navigator.clipboard.writeText(events[current].address).then(
      () => (b.textContent = "Copied"),
      () => (b.textContent = "Copy failed"),
    );
});
document.addEventListener("change", (ev) => {
  if (ev.target.id === "planFile" && ev.target.files[0])
    setPlan(ev.target.files[0]);
  if (ev.target.id === "pick") pick = ev.target.value;
});
document.addEventListener("input", (ev) => {
  if (ev.target.id !== "search") return;
  const q = ev.target.value.toLowerCase();
  document
    .querySelectorAll(".merchant")
    .forEach(
      (c) =>
        (c.hidden =
          !c.textContent.toLowerCase().includes(q) ||
          (page === "all" && letter !== "" && c.dataset.first !== letter)),
    );
});
render();
if (col) {
  col.onSnapshot(
    (snap) => {
      const id = events[current]?.id,
        name = sel?.name;
      events = snap.docs
        .map((d) => d.data())
        .sort((a, b) => a.start.localeCompare(b.start));
      current = Math.max(
        0,
        events.findIndex((e) => e.id === id),
      );
      sel = events[current]?.merchants.find((m) => m.name === name) || null;
      render();
    },
    (err) => alert("Could not load events: " + err.message),
  );
  auth.onAuthStateChanged(async (user) => {
    document.body.classList.toggle("organizer", !!user);
    $("orgBtn").textContent = user ? "Log out" : "Organizer Login";
    if (!user) return;
    // First login: copy events saved earlier in this browser to the database
    try {
      const old = JSON.parse(localStorage.getItem(KEY));
      if (old && (await col.get()).empty) {
        for (const e of old) {
          e.id = col.doc().id;
          if (!Array.isArray(e.merchants)) e.merchants = [];
          await col.doc(e.id).set(e);
        }
      }
    } catch (err) {
      failed(err);
    }
  });
}
