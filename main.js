// Campo de estrelas no fundo (leve, com cintilação suave)
(() => {
  const canvas = document.getElementById("stars");
  const ctx = canvas.getContext("2d");
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  let stars = [];
  let w, h, dpr;

  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    w = canvas.width = innerWidth * dpr;
    h = canvas.height = innerHeight * dpr;
    const count = Math.round((innerWidth * innerHeight) / 5500);
    stars = Array.from({ length: count }, () => ({
      x: Math.random() * w,
      y: Math.random() * h,
      r: (Math.random() * 0.9 + 0.2) * dpr,
      a: Math.random() * 0.6 + 0.15,
      s: Math.random() * 0.02 + 0.004,
      p: Math.random() * Math.PI * 2,
    }));
  }

  function draw(t = 0) {
    ctx.clearRect(0, 0, w, h);
    for (const s of stars) {
      const alpha = reduce ? s.a : s.a * (0.6 + 0.4 * Math.sin(t * s.s * 0.1 + s.p));
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(200, 215, 255, ${alpha})`;
      ctx.fill();
    }
    if (!reduce) requestAnimationFrame(draw);
  }

  resize();
  addEventListener("resize", resize);
  draw();
})();

// Borda da navegação ao rolar e menu no celular
const nav = document.querySelector(".nav");
addEventListener("scroll", () => nav.classList.toggle("scrolled", scrollY > 8), { passive: true });
const toggle = document.querySelector(".nav-toggle");
toggle.addEventListener("click", () => {
  const open = nav.classList.toggle("open");
  toggle.setAttribute("aria-expanded", String(open));
});
document.querySelectorAll(".nav-links a").forEach((a) =>
  a.addEventListener("click", () => {
    nav.classList.remove("open");
    toggle.setAttribute("aria-expanded", "false");
  })
);

// Revela elementos ao entrar na tela
const toReveal = document.querySelectorAll(
  ".reveal, .h2, .h3, .lead, .ba-card, .product-card, .window, .step, .use, .detail, .feature, .crm-card"
);
toReveal.forEach((el) => el.classList.add("reveal"));
const io = new IntersectionObserver(
  (entries) =>
    entries.forEach((e) => {
      if (e.isIntersecting) {
        e.target.classList.add("in");
        io.unobserve(e.target);
      }
    }),
  { threshold: 0.12 }
);
toReveal.forEach((el, i) => {
  if (el.closest(".hero")) el.style.transitionDelay = `${Math.min(i, 6) * 80}ms`;
  io.observe(el);
});

// Formulário de contato → tabela site_leads no Supabase (só inserção, via RLS)
const form = document.getElementById("lead-form");
const msg = form.querySelector(".form-msg");
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

function setMsg(text, kind = "") {
  msg.textContent = text;
  msg.className = `form-msg mono ${kind}`;
}

function validContact(v) {
  if (EMAIL.test(v)) return true;
  const digits = v.replace(/\D/g, "");
  return /^[\d\s()+.-]+$/.test(v) && digits.length >= 10 && digits.length <= 13;
}

form.addEventListener("submit", async (e) => {
  e.preventDefault();
  const contact = form.contato.value.trim();
  const interest = document.querySelector('input[name="interest"]:checked')?.value || "ambos";

  // Robô preencheu o campo-isca: finge que deu certo e não envia nada
  if (form.empresa.value) {
    form.classList.add("sent");
    setMsg("Recebido! Logo a gente fala com você.", "ok");
    return;
  }
  if (!validContact(contact)) {
    setMsg("Digite um e-mail ou um WhatsApp com DDD.", "err");
    form.contato.focus();
    return;
  }

  const { supabaseUrl, supabaseKey } = window.SITE_CONFIG || {};
  if (!supabaseUrl || !supabaseKey) {
    setMsg("Formulário indisponível no momento. Tente mais tarde.", "err");
    return;
  }

  form.classList.add("sending");
  setMsg("Enviando…");
  try {
    const res = await fetch(`${supabaseUrl}/rest/v1/site_leads`, {
      method: "POST",
      headers: {
        apikey: supabaseKey,
        "Content-Type": "application/json",
        Prefer: "return=minimal",
      },
      body: JSON.stringify({
        contact,
        interest,
        page: location.href.slice(0, 300),
        user_agent: navigator.userAgent.slice(0, 400),
      }),
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    form.classList.add("sent");
    setMsg("Recebido! Logo a gente fala com você.", "ok");
  } catch (err) {
    console.error("Falha ao enviar contato:", err);
    setMsg("Não deu para enviar agora. Tente de novo em instantes.", "err");
  } finally {
    form.classList.remove("sending");
  }
});

// Atende: alterna entre o exemplo de encomendas e o de serviços
const tabs = document.querySelectorAll(".mode-tab");
const panels = document.querySelectorAll("#atende [data-panel]");
tabs.forEach((tab) =>
  tab.addEventListener("click", () => {
    tabs.forEach((t) => {
      const on = t === tab;
      t.classList.toggle("on", on);
      t.setAttribute("aria-selected", String(on));
    });
    panels.forEach((p) => {
      const show = p.dataset.panel === tab.dataset.mode;
      p.hidden = !show;
      p.classList.toggle("swap", show);
    });
  })
);
