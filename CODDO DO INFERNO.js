/* =============================================
   CAPIVARA SITE — script.js
   ============================================= */

/* ══════════════════════════════════════════════
   1. CONTADOR EM TEMPO REAL
   ══════════════════════════════════════════════ */

(function iniciarContador() {
  // Estimativas baseadas em dados científicos publicados
  const POP_GLOBAL    = 20_000_000;  // ~20 milhões no mundo
  const POP_BRASIL    = 14_000_000;  // ~70% no Brasil
  const POP_PANTANAL  = 3_500_000;   // ~3,5 mi no Pantanal

  // Taxa de crescimento: ~1 filhote a cada 4 segundos no mundo
  // ~21.600 nascimentos/dia globais estimados
  const NASCIMENTOS_POR_DIA   = 21_600;
  const NASCIMENTOS_POR_SEG   = NASCIMENTOS_POR_DIA / 86_400; // ~0.25/s

  // Pega o início do dia atual (meia-noite)
  const agora        = new Date();
  const meianoite    = new Date(agora.getFullYear(), agora.getMonth(), agora.getDate(), 0, 0, 0);
  const segundosHoje = (agora - meianoite) / 1000;

  // Nascidas hoje até agora
  let nascidasHoje = Math.floor(segundosHoje * NASCIMENTOS_POR_SEG);

  // Elementos do DOM
  const elGlobal   = document.getElementById('contadorNumero');
  const elBrasil   = document.getElementById('statBrasil');
  const elPantanal = document.getElementById('statPantanal');
  const elNascidas = document.getElementById('statNascidas');
  const elHoje     = document.getElementById('statHoje');
  const barraFill  = document.getElementById('barraFill');

  // Formata número com separadores de milhar
  function fmt(n) {
    return Math.floor(n).toLocaleString('pt-BR');
  }

  // Animação de contagem inicial (de 0 ao valor real em 2s)
  function animarContagem(el, alvo, duracao) {
    const inicio = performance.now();
    const de = 0;
    function frame(ts) {
      const prog = Math.min((ts - inicio) / duracao, 1);
      const eased = 1 - Math.pow(1 - prog, 3); // ease-out cubic
      el.textContent = fmt(de + (alvo - de) * eased);
      if (prog < 1) requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
  }

  // Anima os números principais ao carregar
  animarContagem(elGlobal,   POP_GLOBAL,   2200);
  animarContagem(elBrasil,   POP_BRASIL,   2000);
  animarContagem(elPantanal, POP_PANTANAL, 1800);
  animarContagem(elNascidas, nascidasHoje, 1600);

  // Barra de progresso do dia (0% às 00:00 → 100% às 23:59)
  const progDia = (segundosHoje / 86400) * 100;
  setTimeout(() => {
    barraFill.style.width = progDia.toFixed(2) + '%';
  }, 500);

  // Atualiza a cada segundo
  let popAtual   = POP_GLOBAL + nascidasHoje;
  let hojeAtual  = nascidasHoje;

  setInterval(() => {
    popAtual  += NASCIMENTOS_POR_SEG;
    hojeAtual += NASCIMENTOS_POR_SEG;

    elGlobal.textContent   = fmt(popAtual);
    elNascidas.textContent = fmt(hojeAtual);

    // "Neste momento" — variação aleatória ±2 para parecer vivo
    const variacao = Math.floor(Math.random() * 5) - 2;
    elHoje.textContent = fmt(Math.max(0, hojeAtual + variacao));

    // Pisca o número global levemente
    elGlobal.style.color = '#fff';
    setTimeout(() => { elGlobal.style.color = '#f5d08a'; }, 150);
  }, 1000);

  // Atualiza Brasil e Pantanal a cada 10s com leve variação
  setInterval(() => {
    elBrasil.textContent   = fmt(POP_BRASIL   + Math.floor(Math.random() * 200 - 100));
    elPantanal.textContent = fmt(POP_PANTANAL + Math.floor(Math.random() * 100 - 50));
  }, 10_000);

  // Inicializa "hoje" e "agora"
  elHoje.textContent = fmt(nascidasHoje);
})();


/* ══════════════════════════════════════════════
   2. CAPIVARA ESCONDIDA → MODAL DE VÍDEO
   ══════════════════════════════════════════════ */

(function capivaraSecreta() {
  const capivara    = document.getElementById('capivaraEscondida');
  const overlay     = document.getElementById('modalOverlay');
  const btnFechar   = document.getElementById('modalClose');
  const videoFrame  = document.getElementById('videoFrame');

  // URL do vídeo — embed do YouTube Shorts
  const VIDEO_URL = 'https://www.youtube.com/embed/fhgUmcJnInI?autoplay=1&rel=0';

  function abrirModal() {
    videoFrame.src = VIDEO_URL;
    overlay.classList.add('ativo');
    document.body.style.overflow = 'hidden';
  }

  function fecharModal() {
    overlay.classList.remove('ativo');
    videoFrame.src = ''; // Para o vídeo
    document.body.style.overflow = '';
  }

  capivara.addEventListener('click', abrirModal);
  btnFechar.addEventListener('click', fecharModal);

  // Fecha ao clicar fora do modal
  overlay.addEventListener('click', (e) => {
    if (e.target === overlay) fecharModal();
  });

  // Fecha com Escape
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') fecharModal();
  });
})();


/* ══════════════════════════════════════════════
   3. JOGO FLAPPY CAPIVARA
   ══════════════════════════════════════════════ */

(function jogoFlappyCapivara() {
  const canvas  = document.getElementById('jogoCanvas');
  const ctx     = canvas.getContext('2d');
  const overlay = document.getElementById('jogoOverlay');
  const btnJogo = document.getElementById('btnJogo');
  const elPont  = document.getElementById('pontuacao');
  const elRec   = document.getElementById('recorde');

  // ── Dimensões ──
  const W = canvas.width;
  const H = canvas.height;

  // ── Estado do jogo ──
  let estado = 'inicio'; // 'inicio' | 'jogando' | 'morto'
  let pontuacao = 0;
  let recorde   = parseInt(localStorage.getItem('capivaraRecorde') || '0');
  let frameId   = null;

  elRec.textContent = recorde;

  // ── Capivara (jogador) ──
  const CAPY = {
    x: 90,
    y: H / 2,
    w: 56,
    h: 40,
    vy: 0,
    gravidade: 0.45,
    pulo: -8.5,
    rotacao: 0,
  };

  // ── Canos ──
  const CANO_LARGURA  = 68;
  const CANO_GAP      = 155;
  const CANO_VEL      = 2.8;
  const CANO_INTERVALO = 1600; // ms entre canos
  let canos = [];
  let ultimoCano = 0;

  // ── Partículas ──
  let particulas = [];

  // ── Fundo ──
  let bgOffset = 0;

  // ── Emojis como sprites ──
  function desenharCapivara(x, y, w, h, rot) {
    ctx.save();
    ctx.translate(x + w / 2, y + h / 2);
    ctx.rotate(rot);
    ctx.font = `${h + 8}px serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('🦫', 0, 0);
    ctx.restore();
  }

  function desenharCano(x, topH, botY, botH) {
    // Cano de cima
    const gradTop = ctx.createLinearGradient(x, 0, x + CANO_LARGURA, 0);
    gradTop.addColorStop(0, '#2d6035');
    gradTop.addColorStop(0.5, '#3a7d44');
    gradTop.addColorStop(1, '#2d6035');
    ctx.fillStyle = gradTop;
    ctx.beginPath();
    ctx.roundRect(x, 0, CANO_LARGURA, topH - 14, [0, 0, 8, 8]);
    ctx.fill();
    // Chapéu de cima
    ctx.fillStyle = '#4a9e5a';
    ctx.beginPath();
    ctx.roundRect(x - 6, topH - 28, CANO_LARGURA + 12, 28, 6);
    ctx.fill();

    // Cano de baixo
    const gradBot = ctx.createLinearGradient(x, 0, x + CANO_LARGURA, 0);
    gradBot.addColorStop(0, '#2d6035');
    gradBot.addColorStop(0.5, '#3a7d44');
    gradBot.addColorStop(1, '#2d6035');
    ctx.fillStyle = gradBot;
    ctx.beginPath();
    ctx.roundRect(x, botY + 14, CANO_LARGURA, botH - 14, [8, 8, 0, 0]);
    ctx.fill();
    // Chapéu de baixo
    ctx.fillStyle = '#4a9e5a';
    ctx.beginPath();
    ctx.roundRect(x - 6, botY, CANO_LARGURA + 12, 28, 6);
    ctx.fill();
  }

  function desenharFundo() {
    // Céu gradiente
    const grad = ctx.createLinearGradient(0, 0, 0, H);
    grad.addColorStop(0,   '#87CEEB');
    grad.addColorStop(0.6, '#b8e4f9');
    grad.addColorStop(1,   '#5a9e6a');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, H);

    // Nuvens (decorativas)
    ctx.fillStyle = 'rgba(255,255,255,0.7)';
    desenharNuvem(((bgOffset * 0.3) % (W + 120)) - 60, 60, 80);
    desenharNuvem(((bgOffset * 0.2 + 200) % (W + 120)) - 60, 110, 60);
    desenharNuvem(((bgOffset * 0.35 + 350) % (W + 120)) - 60, 45, 100);

    // Chão
    const gradChao = ctx.createLinearGradient(0, H - 50, 0, H);
    gradChao.addColorStop(0, '#5a9e6a');
    gradChao.addColorStop(1, '#3a7d44');
    ctx.fillStyle = gradChao;
    ctx.fillRect(0, H - 50, W, 50);

    // Grama
    ctx.fillStyle = '#4aaa5a';
    for (let i = 0; i < W; i += 14) {
      const h2 = 8 + Math.sin(i * 0.3 + bgOffset * 0.05) * 4;
      ctx.fillRect(i, H - 50, 8, -h2);
    }
  }

  function desenharNuvem(x, y, tamanho) {
    ctx.beginPath();
    ctx.arc(x, y, tamanho * 0.5, 0, Math.PI * 2);
    ctx.arc(x + tamanho * 0.4, y - tamanho * 0.1, tamanho * 0.35, 0, Math.PI * 2);
    ctx.arc(x + tamanho * 0.8, y, tamanho * 0.4, 0, Math.PI * 2);
    ctx.fill();
  }

  function criarParticula(x, y) {
    for (let i = 0; i < 8; i++) {
      particulas.push({
        x, y,
        vx: (Math.random() - 0.5) * 6,
        vy: (Math.random() - 0.5) * 6,
        vida: 1,
        cor: ['#f5d08a', '#c8813a', '#fff', '#4a9eca'][Math.floor(Math.random() * 4)],
        r: 3 + Math.random() * 4,
      });
    }
  }

  function atualizarParticulas() {
    particulas = particulas.filter(p => p.vida > 0);
    particulas.forEach(p => {
      p.x += p.vx;
      p.y += p.vy;
      p.vy += 0.2;
      p.vida -= 0.04;
      ctx.globalAlpha = p.vida;
      ctx.fillStyle = p.cor;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.globalAlpha = 1;
  }

  // ── Reset ──
  function resetar() {
    CAPY.y  = H / 2;
    CAPY.vy = 0;
    CAPY.rotacao = 0;
    canos = [];
    particulas = [];
    pontuacao = 0;
    ultimoCano = 0;
    bgOffset = 0;
    elPont.textContent = 0;
  }

  // ── Pulo ──
  function pular() {
    if (estado === 'jogando') {
      CAPY.vy = CAPY.pulo;
      criarParticula(CAPY.x, CAPY.y + CAPY.h / 2);
    }
  }

  // ── Colisão ──
  function checarColisao() {
    // Chão e teto
    if (CAPY.y + CAPY.h >= H - 50 || CAPY.y <= 0) return true;

    // Canos (hitbox reduzida para ser mais justo)
    const margem = 8;
    for (const c of canos) {
      const cx = c.x + margem;
      const cw = CANO_LARGURA - margem * 2;
      const cy = CAPY.y + margem;
      const ch = CAPY.h - margem * 2;

      if (
        CAPY.x + CAPY.w - margem > cx &&
        CAPY.x + margem < cx + cw
      ) {
        if (cy < c.topH || cy + ch > c.botY) return true;
      }
    }
    return false;
  }

  // ── Loop principal ──
  let ultimo = 0;
  function loop(ts) {
    const dt = ts - ultimo;
    ultimo = ts;

    ctx.clearRect(0, 0, W, H);
    bgOffset += CANO_VEL;
    desenharFundo();

    if (estado === 'jogando') {
      // Física da capivara
      CAPY.vy += CAPY.gravidade;
      CAPY.y  += CAPY.vy;
      CAPY.rotacao = Math.min(Math.max(CAPY.vy * 0.06, -0.5), 1.2);

      // Gera canos
      if (ts - ultimoCano > CANO_INTERVALO) {
        const minTop = 60;
        const maxTop = H - CANO_GAP - 60 - 50;
        const topH   = minTop + Math.random() * (maxTop - minTop);
        const botY   = topH + CANO_GAP;
        canos.push({ x: W + 10, topH, botY, botH: H - botY - 50, pontuou: false });
        ultimoCano = ts;
      }

      // Move e desenha canos
      canos = canos.filter(c => c.x + CANO_LARGURA > -10);
      for (const c of canos) {
        c.x -= CANO_VEL;
        desenharCano(c.x, c.topH, c.botY, c.botH);

        // Pontua ao passar pelo cano
        if (!c.pontuou && c.x + CANO_LARGURA < CAPY.x) {
          c.pontuou = true;
          pontuacao++;
          elPont.textContent = pontuacao;
          criarParticula(CAPY.x + CAPY.w, CAPY.y);
        }
      }

      // Colisão
      if (checarColisao()) {
        estado = 'morto';
        criarParticula(CAPY.x + CAPY.w / 2, CAPY.y + CAPY.h / 2);
        criarParticula(CAPY.x + CAPY.w / 2, CAPY.y + CAPY.h / 2);
        if (pontuacao > recorde) {
          recorde = pontuacao;
          localStorage.setItem('capivaraRecorde', recorde);
          elRec.textContent = recorde;
        }
        mostrarOverlay('morto');
      }
    }

    // Desenha capivara
    desenharCapivara(CAPY.x, CAPY.y, CAPY.w, CAPY.h, CAPY.rotacao);

    // Partículas
    atualizarParticulas();

    // Pontuação no canvas
    if (estado === 'jogando') {
      ctx.fillStyle = 'rgba(0,0,0,0.3)';
      ctx.font = 'bold 28px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(pontuacao, W / 2 + 1, 44);
      ctx.fillStyle = '#fff';
      ctx.fillText(pontuacao, W / 2, 43);
    }

    frameId = requestAnimationFrame(loop);
  }

  // ── Overlay ──
  function mostrarOverlay(tipo) {
    const titulo = document.getElementById('jogoTitulo');
    const msg    = document.getElementById('jogoMensagem');
    const btn    = document.getElementById('btnJogo');

    if (tipo === 'morto') {
      titulo.textContent = pontuacao > 0 && pontuacao === recorde
        ? '🏆 Novo Recorde!'
        : '💀 A Capivara Caiu!';
      msg.textContent = `Pontuação: ${pontuacao} | Recorde: ${recorde}`;
      btn.textContent = 'Jogar de Novo';
    } else {
      titulo.textContent = 'Flappy Capivara';
      msg.textContent = 'Pressione Espaço ou clique para começar!';
      btn.textContent = 'Jogar';
    }

    overlay.style.display = 'flex';
  }

  function esconderOverlay() {
    overlay.style.display = 'none';
  }

  function iniciarJogo() {
    resetar();
    estado = 'jogando';
    esconderOverlay();
    if (!frameId) {
      frameId = requestAnimationFrame(loop);
    }
  }

  // ── Eventos ──
  btnJogo.addEventListener('click', iniciarJogo);

  canvas.addEventListener('click', pular);
  canvas.addEventListener('touchstart', (e) => {
    e.preventDefault();
    pular();
  }, { passive: false });

  document.addEventListener('keydown', (e) => {
    if (e.code === 'Space' || e.key === ' ') {
      e.preventDefault();
      if (estado === 'jogando') {
        pular();
      } else if (estado === 'inicio' || estado === 'morto') {
        iniciarJogo();
      }
    }
  });

  // Inicia o loop de renderização (tela inicial)
  frameId = requestAnimationFrame(loop);

  // Desenha tela inicial
  mostrarOverlay('inicio');
})();


/* ══════════════════════════════════════════════
   4. ANIMAÇÕES DE ENTRADA (Intersection Observer)
   ══════════════════════════════════════════════ */

(function animacoesEntrada() {
  const elementos = document.querySelectorAll('.card, .stat-box, .galeria-item, .fato, .destaque-box');

  elementos.forEach(el => {
    el.style.opacity = '0';
    el.style.transform = 'translateY(30px)';
    el.style.transition = 'opacity 0.6s ease, transform 0.6s ease';
  });

  const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry, i) => {
      if (entry.isIntersecting) {
        setTimeout(() => {
          entry.target.style.opacity = '1';
          entry.target.style.transform = 'translateY(0)';
        }, i * 80);
        observer.unobserve(entry.target);
      }
    });
  }, { threshold: 0.1 });

  elementos.forEach(el => observer.observe(el));
})();
