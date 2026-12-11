// =========================================================
// Hussain Zia: portfolio interactions
// =========================================================

const $ = (selector) => document.querySelector(selector);
const $$ = (selector) => [...document.querySelectorAll(selector)];
const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

// ---------- Footer year ----------
$("#year").textContent = new Date().getFullYear();

// ---------- Mobile menu ----------
const toggle = $(".nav-toggle");
const menu = $("#navMenu");

function setMenu(open) {
    menu.classList.toggle("open", open);
    toggle.setAttribute("aria-expanded", String(open));
    toggle.setAttribute("aria-label", open ? "Close menu" : "Open menu");
}

toggle.addEventListener("click", () => setMenu(!menu.classList.contains("open")));
$$("#navMenu a").forEach((link) => link.addEventListener("click", () => setMenu(false)));
document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") setMenu(false);
});

// ---------- Navbar border + active link while scrolling ----------
const nav = $(".nav");
const sections = $$("main section[id]");
const navLinks = $$("#navMenu a");

function onScroll() {
    nav.classList.toggle("scrolled", window.scrollY > 10);
    const offset = window.scrollY + 140;
    let current = "";
    sections.forEach((section) => {
        if (section.offsetTop <= offset) current = section.id;
    });
    navLinks.forEach((link) => link.classList.toggle("active", link.getAttribute("href") === `#${current}`));
}

window.addEventListener("scroll", onScroll, { passive: true });
onScroll();

// ---------- Rotating focus words in the hero ----------
const words = ["Embedded Systems", "Robotics", "ROS 2", "Computer Vision", "Mechatronics", "Simulation", "Quantum Control", "Machine Learning", "IoT", "Intelligent Automation"];
const rotator = $("#rotator");

if (!reduceMotion) {
    let wordIndex = 0;
    let charIndex = words[0].length;
    let deleting = true;

    const tick = () => {
        const word = words[wordIndex];
        charIndex += deleting ? -1 : 1;
        rotator.textContent = word.slice(0, charIndex);

        let delay = deleting ? 45 : 85;
        if (!deleting && charIndex === word.length) {
            deleting = true;
            delay = 1800;
        } else if (deleting && charIndex === 0) {
            deleting = false;
            wordIndex = (wordIndex + 1) % words.length;
            delay = 300;
        }
        setTimeout(tick, delay);
    };
    setTimeout(tick, 2000);
}

// ---------- Digital business card ----------
const card = $("#bizCard");

function flipCard() {
    const flipped = card.classList.toggle("flipped");
    card.setAttribute("aria-pressed", String(flipped));
}

card.addEventListener("click", flipCard);
$("#flipCard").addEventListener("click", flipCard);

// Builds a contact file (vCard) that phones and email apps can import
$("#saveContact").addEventListener("click", () => {
    const vcard = [
        "BEGIN:VCARD",
        "VERSION:3.0",
        "N:Zia;Hussain;;;",
        "FN:Hussain Zia",
        "TITLE:Mechatronics Engineering Student",
        "ORG:Bahria University Karachi Campus",
        "EMAIL;TYPE=INTERNET:hussainzia1847h@gmail.com",
        "ADR;TYPE=HOME:;;;Karachi;;;Pakistan",
        "URL:https://hussainzia.github.io/",
        "X-SOCIALPROFILE;TYPE=linkedin:https://www.linkedin.com/in/hussain-zia-24470a265",
        "X-SOCIALPROFILE;TYPE=github:https://github.com/hussainzia",
        "NOTE:Seeking research projects and an international exchange program (bachelor's) | LinkedIn: linkedin.com/in/hussain-zia-24470a265 | GitHub: github.com/hussainzia",
        "END:VCARD",
    ].join("\r\n");

    const url = URL.createObjectURL(new Blob([vcard], { type: "text/vcard" }));
    const link = Object.assign(document.createElement("a"), { href: url, download: "Hussain-Zia.vcf" });
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
});

// ---------- Reveal sections as they scroll into view ----------
const revealItems = $$(".reveal");

if ("IntersectionObserver" in window && !reduceMotion) {
    const observer = new IntersectionObserver(
        (entries) => {
            entries.forEach((entry) => {
                if (entry.isIntersecting) {
                    entry.target.classList.add("visible");
                    observer.unobserve(entry.target);
                }
            });
        },
        { threshold: 0.12 }
    );
    revealItems.forEach((item) => observer.observe(item));
} else {
    revealItems.forEach((item) => item.classList.add("visible"));
}

// ---------- Interactive robot arm (two-joint inverse kinematics) ----------
(() => {
    const svg = $("#arm");
    if (!svg) return;
    const NS = "http://www.w3.org/2000/svg";
    const S = { x: 200, y: 321 }; // shoulder
    const L1 = 110, L2 = 95, G = 37, FLOOR = 362, B = 26;
    const blocks = [
        { x: 62, c: "#22d3ee" },
        { x: 104, c: "#1e9bff" },
        { x: 338, c: "#8b5cf6" },
    ].map((b) => {
        const el = document.createElementNS(NS, "g");
        el.innerHTML = `<rect x="-13" y="-13" width="26" height="26" rx="4" fill="${b.c}"/><rect x="-13" y="-13" width="26" height="6" rx="3" fill="#fff" opacity=".3"/>`;
        $("#blocks").append(el);
        return { ...b, y: FLOOR - B / 2, vy: 0, el };
    });

    let a1 = 1.9, q2 = -1.3;
    let target = { x: 280, y: 200 };
    let held = null, intent = null, intentAt = 0, lastInput = -1e9;
    const t0 = performance.now();

    function solve(tx, ty) {
        const wx = tx - S.x, wy = S.y - (ty - G);
        const d = Math.max(30, Math.min(L1 + L2 - 2, Math.hypot(wx, wy)));
        const c = (d * d - L1 * L1 - L2 * L2) / (2 * L1 * L2);
        const bend = Math.acos(Math.max(-1, Math.min(1, c)));
        let line = Math.atan2(wy, wx);
        if (line < -Math.PI / 2) line += 2 * Math.PI;
        const off = Math.atan2(L2 * Math.sin(bend), L1 + L2 * Math.cos(bend));
        const side = wx >= 0 ? 1 : -1; // keep the elbow up on both sides
        return [line + side * off, -side * bend];
    }

    function joints() {
        const E = { x: S.x + L1 * Math.cos(a1), y: S.y - L1 * Math.sin(a1) };
        const W = { x: E.x + L2 * Math.cos(a1 + q2), y: E.y - L2 * Math.sin(a1 + q2) };
        return { E, W, T: { x: W.x, y: W.y + G } };
    }

    function toSvg(event) {
        const p = svg.createSVGPoint();
        p.x = event.clientX;
        p.y = event.clientY;
        const m = svg.getScreenCTM();
        return m ? p.matrixTransform(m.inverse()) : target;
    }

    function aimAt(event) {
        const p = toSvg(event);
        target = { x: Math.max(20, Math.min(380, p.x)), y: Math.max(30, Math.min(FLOOR - 4, p.y)) };
        lastInput = performance.now();
    }

    svg.addEventListener("pointermove", (e) => { if (e.pointerType === "mouse") aimAt(e); });
    svg.addEventListener("pointerdown", (e) => {
        aimAt(e);
        intent = held ? "drop" : "grab";
        intentAt = performance.now();
        $("#aim").classList.add("on");
    });

    function restingY(b) {
        let y = FLOOR - B / 2;
        blocks.forEach((o) => {
            if (o !== b && o !== held && Math.abs(o.x - b.x) < B - 2 && o.y > b.y) y = Math.min(y, o.y - B);
        });
        return y;
    }

    function act(T) {
        if (intent === "grab") {
            let best = null, dist = 40;
            blocks.forEach((b) => {
                const d = Math.hypot(b.x - T.x, b.y - (T.y - 12));
                if (d < dist) { dist = d; best = b; }
            });
            held = best;
        } else if (held) {
            held.vy = 0;
            held = null;
        }
        intent = null;
        $("#aim").classList.remove("on");
    }

    const set = (id, attrs) => Object.entries(attrs).forEach(([k, v]) => $(id).setAttribute(k, v));
    const deg = (r) => (r * 180) / Math.PI;

    function frame(now) {
        if (!reduceMotion && !intent && now - lastInput > 3500) {
            const t = (now - t0) / 1000;
            target = { x: 200 + 120 * Math.sin(t * 0.5), y: 190 + 60 * Math.sin(t) };
        }
        const [A1, Q2] = solve(target.x, target.y);
        const k = reduceMotion ? 1 : 0.12;
        a1 += (A1 - a1) * k;
        q2 += (Q2 - q2) * k;
        const { E, W, T } = joints();

        set("#link1", { transform: `translate(${S.x} ${S.y}) rotate(${deg(Math.atan2(E.y - S.y, E.x - S.x))})` });
        set("#link2", { transform: `translate(${E.x} ${E.y}) rotate(${deg(Math.atan2(W.y - E.y, W.x - E.x))})` });
        set("#grip", { transform: `translate(${W.x} ${W.y})` });
        const open = held ? 16 : intent === "grab" ? 20 : 8;
        set("#fingerL", { x: -open - 3 });
        set("#fingerR", { x: open - 3 });
        [["#j1", S], ["#l1", S], ["#j2", E], ["#l2", E], ["#j3", W], ["#l3", W]].forEach(([id, p]) => set(id, { cx: p.x, cy: p.y }));
        set("#aim", { cx: target.x, cy: target.y });

        if (intent && (Math.hypot(T.x - target.x, T.y - target.y) < 8 || now - intentAt > 1800)) act(T);

        blocks.forEach((b) => {
            if (b === held) {
                b.x = T.x;
                b.y = T.y - 12;
            } else {
                const rest = restingY(b);
                if (b.y < rest) {
                    b.vy += reduceMotion ? 40 : 0.8;
                    b.y = Math.min(rest, b.y + b.vy);
                } else {
                    b.y = rest;
                    b.vy = 0;
                }
            }
            b.el.setAttribute("transform", `translate(${b.x} ${b.y})`);
        });

        $("#angle1").textContent = `${Math.round(deg(a1))}°`;
        $("#angle2").textContent = `${Math.round(deg(q2))}°`;
        requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
})();

// ---------- Project filters ----------
(() => {
    const buttons = $$(".filter");
    const cards = $$("#projectGrid .project-card");
    buttons.forEach((button) =>
        button.addEventListener("click", () => {
            const tag = button.dataset.filter;
            buttons.forEach((b) => b.setAttribute("aria-pressed", String(b === button)));
            cards.forEach((card) => {
                card.hidden = tag !== "all" && !card.dataset.tags.split(" ").includes(tag);
                if (!card.hidden) card.classList.add("visible");
            });
        })
    );
})();

// ---------- Lab: dual-axis solar tracker ----------
(() => {
    const svg = $("#solar");
    if (!svg) return;
    const P = { x: 300, y: 262 }; // tracker pivot
    const toXY = (az, el) => ({ x: 300 + (az / 90) * 260, y: 262 - (el / 90) * 240 });
    const rad = (d) => (d * Math.PI) / 180;
    const bars = $$("#ldr div");
    const playBtn = $("#dayCycle");

    let sun = { az: 45, el: 55 };
    let pan = -40, tilt = 15;
    let playing = false, dayT = 0.2, dragging = false;

    // dashed path the sun follows during "Play a day"
    const dayPos = (u) => ({ az: -80 + 160 * u, el: 6 + 68 * Math.sin(Math.PI * u) });
    let d = "";
    for (let i = 0; i <= 40; i++) {
        const p = toXY(dayPos(i / 40).az, dayPos(i / 40).el);
        d += `${i ? "L" : "M"}${p.x.toFixed(1)} ${p.y.toFixed(1)}`;
    }
    $("#dayPath").setAttribute("d", d);

    function setPlaying(on) {
        playing = on;
        playBtn.textContent = on ? "Pause the day" : "Play a day";
        playBtn.setAttribute("aria-pressed", String(on));
    }
    playBtn.addEventListener("click", () => {
        if (!playing && dayT >= 1) dayT = 0;
        setPlaying(!playing);
    });

    function moveSun(event) {
        const p = svg.createSVGPoint();
        p.x = event.clientX;
        p.y = event.clientY;
        const m = svg.getScreenCTM();
        if (!m) return;
        const q = p.matrixTransform(m.inverse());
        sun = {
            az: Math.max(-85, Math.min(85, ((q.x - 300) / 260) * 90)),
            el: Math.max(4, Math.min(85, ((262 - q.y) / 240) * 90)),
        };
    }
    svg.addEventListener("pointerdown", (e) => {
        dragging = true;
        setPlaying(false);
        svg.classList.add("dragging");
        svg.setPointerCapture(e.pointerId);
        moveSun(e);
    });
    svg.addEventListener("pointermove", (e) => { if (dragging) moveSun(e); });
    const stop = () => { dragging = false; svg.classList.remove("dragging"); };
    svg.addEventListener("pointerup", stop);
    svg.addEventListener("pointercancel", stop);

    // Four LDRs behind a cross-shaped shade wall: the side facing the sun reads brighter
    function readSensors() {
        const eAz = Math.max(-90, Math.min(90, sun.az - pan));
        const eEl = Math.max(-90, Math.min(90, sun.el - tilt));
        const facing = Math.max(0, Math.cos(rad(eAz)) * Math.cos(rad(eEl)));
        const base = 150 + 700 * facing;
        const h = 0.6 * Math.sin(rad(eAz)), v = 0.6 * Math.sin(rad(eEl));
        const clamp = (x) => Math.round(Math.max(0, Math.min(1023, x)));
        return {
            facing,
            tl: clamp(base * (1 - h + v)), tr: clamp(base * (1 + h + v)),
            bl: clamp(base * (1 - h - v)), br: clamp(base * (1 + h - v)),
        };
    }

    const TOLERANCE = 24, STEP = 0.6;
    const set = (id, attrs) => Object.entries(attrs).forEach(([k, v]) => $(id).setAttribute(k, v));

    function frame() {
        if (playing) {
            dayT += 1 / 720;
            if (dayT >= 1) { dayT = 1; setPlaying(false); }
            sun = dayPos(dayT);
        }
        const r = readSensors();
        const horiz = r.tr + r.br - (r.tl + r.bl);
        const vert = r.tl + r.tr - (r.bl + r.br);
        if (Math.abs(horiz) > TOLERANCE) pan = Math.max(-90, Math.min(90, pan + STEP * Math.sign(horiz)));
        if (Math.abs(vert) > TOLERANCE) tilt = Math.max(0, Math.min(90, tilt + STEP * Math.sign(vert)));

        const S = toXY(sun.az, sun.el);
        const V = toXY(pan, tilt);
        const ang = Math.atan2(V.y - P.y, V.x - P.x);
        set("#sun", { transform: `translate(${S.x} ${S.y})` });
        set("#panel", { transform: `translate(${P.x} ${P.y}) rotate(${(ang * 180) / Math.PI + 90})` });
        set("#normal", { x1: P.x, y1: P.y, x2: P.x + Math.cos(ang) * 110, y2: P.y + Math.sin(ang) * 110 });
        set("#ray", { x1: S.x, y1: S.y, x2: P.x, y2: P.y });

        [r.tl, r.tr, r.bl, r.br].forEach((value, i) => {
            bars[i].querySelector("b").style.width = `${(value / 1023) * 100}%`;
            bars[i].querySelector("em").textContent = value;
        });
        $("#power").textContent = Math.round(r.facing * 100);
        $("#pan").textContent = `${Math.round(pan)}°`;
        $("#tilt").textContent = `${Math.round(tilt)}°`;
        requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
})();
