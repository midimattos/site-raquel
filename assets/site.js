/* Raquel Arte Tattoo — scripts do site */
(() => {
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const esc = s => String(s).replace(/[&<>"']/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]));
  const getJSON = u => fetch(u, { cache: 'no-cache' }).then(r => r.json());
  let WA = '5553984489266';
  const waLink = t => `https://wa.me/${WA}?text=${encodeURIComponent(t)}`;
  const brl = n => 'R$ ' + Number(n).toLocaleString('pt-BR');

  /* menu */
  const burger = $('#burger'), nav = $('#nav');
  burger?.addEventListener('click', () => {
    const o = nav.classList.toggle('open');
    burger.setAttribute('aria-expanded', o);
  });

  /* botão flutuante: na página inicial só aparece depois do topo */
  const fab = $('.fab');
  if (fab && $('.hero')) {
    const t = () => { fab.style.visibility = scrollY > 520 ? 'visible' : 'hidden'; };
    addEventListener('scroll', t, { passive: true }); t();
  }

  /* anel de folhas em volta do logo */
  const ring = $('#ring');
  if (ring) {
    const leaf = (x, y, a, s) => `<path transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${a.toFixed(1)}) scale(${s})" d="M0 0C6-8 18-8 24 0C18 8 6 8 0 0ZM0 0H22"/>`;
    let r = '<g fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"><circle cx="200" cy="200" r="186" stroke-dasharray="1 7"/>';
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * Math.PI * 2;
      r += leaf(200 + Math.cos(a) * 176, 200 + Math.sin(a) * 176, a * 180 / Math.PI + (i % 2 ? 60 : 120), .9);
    }
    ring.innerHTML = r + '</g>';
  }

  /* agenda + contatos (content/config.json) */
  getJSON('/content/config.json').then(c => {
    if (c.whatsapp) WA = String(c.whatsapp).replace(/\D/g, '');
    const open = !!c.agenda_aberta;
    const txt = open ? c.texto_agenda_aberta : c.texto_agenda_fechada;
    $$('.ag-t').forEach(e => (e.textContent = txt));
    $$('.ag-l').forEach(e => {
      e.textContent = open ? 'Pedir orçamento' : 'Chamar no WhatsApp';
      e.href = open ? '/orcamento/' : waLink('Olá, Raquel! Quero entrar na lista de espera.');
    });
    $$('.abar,.status').forEach(e => { e.classList.add('on'); e.classList.toggle('closed', !open); });
    document.dispatchEvent(new Event('config'));
  }).catch(() => {});

  /* lightbox */
  const lb = $('#lb');
  let items = [], idx = 0;
  const show = i => {
    idx = (i + items.length) % items.length;
    const it = items[idx];
    lb.classList.remove('zoom');
    $('#lb-img').src = it.src;
    $('#lb-img').alt = it.alt;
    $('#lb-t').textContent = it.t;
    $('#lb-d').textContent = it.d || '';
    $('.nav', lb).style.visibility = items.length > 1 ? 'visible' : 'hidden';
  };
  const openLb = (list, i) => { items = list; show(i); lb.classList.add('on'); document.body.style.overflow = 'hidden'; $('.x', lb).focus(); };
  const closeLb = () => { lb.classList.remove('on'); document.body.style.overflow = ''; };
  if (lb) {
    $('.x', lb).addEventListener('click', closeLb);
    $('#lb-prev').addEventListener('click', () => show(idx - 1));
    $('#lb-next').addEventListener('click', () => show(idx + 1));
    $('#lb-img').addEventListener('click', () => lb.classList.toggle('zoom'));
    $('.stage', lb).addEventListener('click', e => { if (e.target.classList.contains('stage')) closeLb(); });
    document.addEventListener('keydown', e => {
      if (!lb.classList.contains('on')) return;
      if (e.key === 'Escape') closeLb();
      if (e.key === 'ArrowLeft') show(idx - 1);
      if (e.key === 'ArrowRight') show(idx + 1);
    });
    let x0 = null;
    lb.addEventListener('touchstart', e => { x0 = lb.classList.contains('zoom') || e.touches.length > 1 ? null : e.touches[0].clientX; }, { passive: true });
    lb.addEventListener('touchend', e => {
      if (x0 === null) return;
      const dx = e.changedTouches[0].clientX - x0;
      if (Math.abs(dx) > 60) show(idx + (dx < 0 ? 1 : -1));
      x0 = null;
    });
  }

  /* portfólio */
  const img = (f, dir) => !f ? '' : f.startsWith('/') || f.startsWith('http') ? f : `/img/${dir}/${f}.webp`;
  const card = (w, i) => `<button class="card" data-i="${i}" aria-label="Ampliar: ${esc(w.titulo)}"><figure><img src="${esc(img(w.foto, 'portfolio'))}" alt="Tatuagem: ${esc(w.titulo)}" loading="lazy" width="640" height="800"><figcaption>${esc(w.titulo)}<span>${esc(w.categoria)}</span></figcaption></figure></button>`;
  const toItems = list => list.map(w => ({ src: img(w.foto, 'portfolio'), alt: 'Tatuagem: ' + w.titulo, t: w.titulo, d: w.categoria }));
  const feat = $('#feat'), gal = $('#gal');
  if (feat || gal) getJSON('/content/portfolio.json').then(P => {
    if (feat) {
      const list = P.trabalhos.filter(w => w.destaque && w.foto).slice(0, 6);
      feat.innerHTML = list.map(card).join('');
      feat.addEventListener('click', e => { const c = e.target.closest('.card'); if (c) openLb(toItems(list), +c.dataset.i); });
    }
    if (gal) {
      const chips = $('#chips');
      P.trabalhos = P.trabalhos.filter(w => w.foto);
      const extra = [...new Set(P.trabalhos.map(w => w.categoria).filter(c => c && !(P.categorias || []).includes(c)))];
      const cats = ['Todos', ...(P.categorias || []).filter(c => P.trabalhos.some(w => w.categoria === c)), ...extra];
      let cur = 'Todos', list = [];
      const render = () => {
        chips.innerHTML = cats.map(c => `<button aria-pressed="${c === cur}" data-c="${esc(c)}">${esc(c)}</button>`).join('');
        list = P.trabalhos.filter(w => cur === 'Todos' || w.categoria === cur);
        gal.innerHTML = list.map(card).join('');
      };
      render();
      chips.addEventListener('click', e => { const b = e.target.closest('button'); if (b) { cur = b.dataset.c; render(); } });
      gal.addEventListener('click', e => { const c = e.target.closest('.card'); if (c) openLb(toItems(list), +c.dataset.i); });
    }
  });

  /* promoções */
  const combosEl = $('#combos'), cartEl = $('#cartelas-list');
  if (combosEl || cartEl) getJSON('/content/promocoes.json').then(D => {
    const rules = `<ul class="rules">${D.regras.map(r => `<li>${esc(r)}</li>`).join('')}</ul>`;
    if (combosEl) {
      const full = combosEl.dataset.full === '1';
      combosEl.innerHTML = D.combos.map(c => `<article class="combo"><span class="tag">Promoção</span><h3>${esc(c.nome)}</h3><div class="size">${esc(c.tamanho)}</div>
        <div class="prices">${c.opcoes.map(o => `<div class="price"><b>${brl(o.preco)}</b><span>${o.ate ? 'até ' : ''}${o.qtd} tatuagens</span></div>`).join('')}</div>
        ${full ? `<p>${esc(c.descricao)}</p>` : ''}${rules}
        ${full && c.exemplo ? `<button class="btn ghost" data-ex="${esc(c.exemplo)}">Ver exemplo de traço</button>` : ''}
        ${full ? `<a class="btn solid" href="${c.id === 'micro' ? '#cartelas' : esc(waLink(`Olá, Raquel! Quero o ${c.nome} (${c.opcoes.map(o => o.qtd + ' por ' + brl(o.preco)).join(' ou ')}).`))}" ${c.id === 'micro' ? '' : 'target="_blank" rel="noopener"'}>${c.id === 'micro' ? 'Escolher nas cartelas' : 'Quero esse combo'}</a>` : ''}</article>`).join('');
      combosEl.addEventListener('click', e => {
        const b = e.target.closest('[data-ex]');
        if (b) openLb([{ src: img(b.dataset.ex, 'flash'), alt: 'Cartela de exemplo de traço', t: 'Exemplo de traço', d: 'Combo de minis · você escolhe os desenhos' }], 0);
      });
      document.addEventListener('config', () => {
        $$('a.btn.solid[target]', combosEl).forEach(a => { const u = new URL(a.href); a.href = waLink(u.searchParams.get('text') || ''); });
      });
    }
    if (cartEl) {
      const MAX = 10, sel = new Map();
      const micro = D.combos.find(c => c.id === 'micro');
      cartEl.innerHTML = D.cartelas.map((c, i) => `<article class="cartela" id="cartela-${esc(c.id)}">
        <button class="pic" data-i="${i}" aria-label="Ampliar cartela ${esc(c.id)}"><img src="${esc(img(c.foto, 'flash'))}" alt="Cartela ${esc(c.id)} de micro tatuagens" loading="lazy"><span>Toque para ampliar</span></button>
        <div><h3><i>${esc(c.id)}</i>Cartela ${esc(c.id)}</h3>
        ${c.numeros ? `<p>Toque nos números dos desenhos que você quer.</p><div class="nums">${Array.from({ length: c.numeros }, (_, n) => `<button type="button" data-k="${esc(c.id)}${n + 1}" aria-pressed="false" aria-label="Cartela ${esc(c.id)}, desenho ${n + 1}">${n + 1}</button>`).join('')}</div>`
          : `<p>Os desenhos desta cartela não têm número. Tire um print, circule os que você quer e mande no WhatsApp.</p>`}</div></article>`).join('');
      cartEl.addEventListener('click', e => {
        const p = e.target.closest('.pic');
        if (p) { const all = D.cartelas.map(c => ({ src: img(c.foto, 'flash'), alt: 'Cartela ' + c.id, t: 'Cartela ' + c.id, d: 'Toque na imagem para dar zoom' })); openLb(all, +p.dataset.i); return; }
        const b = e.target.closest('.nums button'); if (!b) return;
        const k = b.dataset.k;
        if (sel.has(k)) sel.delete(k); else if (sel.size < MAX) sel.set(k, 1);
        update();
      });
      const pick = $('#pick');
      const update = () => {
        $$('.nums button', cartEl).forEach(b => { const on = sel.has(b.dataset.k); b.setAttribute('aria-pressed', on); b.disabled = !on && sel.size >= MAX; });
        const byC = {};
        [...sel.keys()].forEach(k => { const c = k[0]; (byC[c] = byC[c] || []).push(+k.slice(1)); });
        const parts = Object.keys(byC).sort().map(c => `Cartela ${c}: ${byC[c].sort((a, b) => a - b).join(', ')}`);
        $('#pick-n').textContent = `${sel.size} de ${MAX}`;
        $('#pick-l').textContent = parts.length ? parts.join(' · ') : 'Nenhum desenho escolhido ainda.';
        const msg = `Olá, Raquel! Quero o ${micro.nome} (${micro.tamanho}, ${micro.opcoes[0].ate ? 'até ' : ''}${micro.opcoes[0].qtd} por ${brl(micro.opcoes[0].preco)}).\n\n` +
          (parts.length ? 'Desenhos escolhidos:\n' + parts.join('\n') : 'Ainda vou escolher os desenhos.') + '\n\nSe tiver desenho das cartelas E ou F, mando o print circulado aqui.';
        $('#pick-go').href = waLink(msg);
      };
      $('#pick-clear').addEventListener('click', () => { sel.clear(); update(); });
      document.addEventListener('config', update);
      update();
      pick.hidden = false;
    }
  });

  /* orçamento */
  const f = $('#f');
  if (f) {
    const v = id => $('#' + id).value.trim();
    const num = id => Math.min(60, Math.max(0, parseFloat(String($('#' + id).value).replace(',', '.')) || 0));
    const fmt = n => String(n).replace('.', ',');
    const sizeName = (w, h) => { const m = Math.max(w, h); return m <= 5 ? 'mini' : m <= 10 ? 'pequena' : m <= 15 ? 'média' : m <= 25 ? 'grande' : 'projeto grande'; };
    const PRE = [['Mini', 4, 3], ['Pequena', 8, 5], ['Média', 12, 9], ['Grande', 20, 14]];
    const pre = $('#presets');
    pre.innerHTML = PRE.map(p => `<button type="button" data-w="${p[1]}" data-h="${p[2]}">${p[0]} <small>${p[1]}×${p[2]}</small></button>`).join('');
    pre.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; $('#q-w').value = b.dataset.w; $('#q-h').value = b.dataset.h; upd(); });
    const sc = $('#sc'), lbl = $('#sclbl');
    const draw = () => {
      const W = sc.clientWidth || 300, H = sc.clientHeight || 190, w = num('q-w') || 1, h = num('q-h') || 1;
      const pad = 14, cw = 8.5, ch = 5.4, coin = 2.7;
      const k = Math.min((W - pad * 2 - 20) / (w + cw + coin), (H - pad * 2 - 14) / Math.max(h, ch));
      const base = H - pad - 14, tw = w * k, th = h * k, x0 = pad;
      const t = (x, s, c) => `<text x="${x}" y="${base + 13}" text-anchor="middle" font-size="12" fill="${c}" font-family="Manrope,sans-serif">${s}</text>`;
      let o = `<rect x="${x0}" y="${base - th}" width="${tw}" height="${th}" rx="4" fill="color-mix(in srgb,var(--acc) 22%,transparent)" stroke="var(--acc)" stroke-width="1.5"/>` + t(x0 + tw / 2, 'Sua tattoo', 'var(--ink)');
      const cx = x0 + tw + 10;
      o += `<rect x="${cx}" y="${base - ch * k}" width="${cw * k}" height="${ch * k}" rx="${.35 * k}" fill="none" stroke="var(--soft)" stroke-dasharray="4 3"/>` + t(cx + cw * k / 2, 'Cartão', 'var(--soft)');
      const mx = cx + cw * k + 8 + coin * k / 2;
      o += `<circle cx="${mx}" cy="${base - coin * k / 2}" r="${coin * k / 2}" fill="none" stroke="var(--soft)" stroke-dasharray="3 3"/>` + t(mx, 'R$ 1', 'var(--soft)');
      sc.innerHTML = o;
      lbl.textContent = `${fmt(w)} × ${fmt(h)} cm · tatuagem ${sizeName(w, h)}`;
    };
    const scObs = new ResizeObserver(draw); scObs.observe(sc);
    $('#q-ns').addEventListener('change', e => $('.sizebox').classList.toggle('dim', e.target.checked));
    const upd = () => {
      draw();
      const cor = $('[name=cor]:checked', f)?.value || '', pri = $('[name=pri]:checked', f)?.value || '';
      const L = ['Olá, Raquel! Quero um orçamento de tatuagem.', ''];
      if (v('q-nome')) L.push('Nome: ' + v('q-nome'));
      if (v('q-cid')) L.push('Cidade: ' + v('q-cid'));
      L.push('Ideia: ' + (v('q-ideia') || '(vou explicar na conversa)'));
      if (v('q-local')) L.push('Local do corpo: ' + v('q-local'));
      L.push('Tamanho: ' + ($('#q-ns').checked ? 'não sei, quero ajuda para definir' : `${fmt(num('q-w'))} cm de largura x ${fmt(num('q-h'))} cm de altura (${sizeName(num('q-w'), num('q-h'))})`));
      L.push('Cor: ' + cor, 'Primeira tatuagem: ' + pri);
      if (v('q-dias')) L.push('Disponibilidade: ' + v('q-dias'));
      L.push('', 'Vou mandar as referências aqui na conversa.');
      const t = L.join('\n');
      $('#msg').textContent = t;
      $('#wa').href = waLink(t);
    };
    f.addEventListener('input', upd); f.addEventListener('change', upd);
    f.addEventListener('submit', e => e.preventDefault());
    document.addEventListener('config', upd);
    upd();
  }
})();
