// ===== app.js — dados salvos, abas e aba do COFRE =====

const CHAVE = 'cofreRP_dados';

function dadosPadrao() {
  return {
    movimentacoes: [],   // entradas e saídas do cofre
    portes: [],          // portes de arma
    motivos: ['Porte'],  // opções de motivo (muda no Admin)
    senhaAdmin: '1234'
  };
}

function carregar() {
  try {
    const salvo = JSON.parse(localStorage.getItem(CHAVE));
    if (salvo) return Object.assign(dadosPadrao(), salvo);
  } catch (e) {}
  return dadosPadrao();
}

let dados = carregar();

function salvar() {
  localStorage.setItem(CHAVE, JSON.stringify(dados));
}

// ===== Funções de ajuda =====
function dinheiro(v) {
  return '$ ' + Number(v).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}
function dataHora(ts) {
  return new Date(ts).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', year: '2-digit', hour: '2-digit', minute: '2-digit' });
}
function escapar(t) {
  const d = document.createElement('div');
  d.textContent = t == null ? '' : String(t);
  return d.innerHTML;
}
function gerarId() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
}

let tempoAviso;
function aviso(msg, tipo = 'ok') {
  const t = document.getElementById('toast');
  t.textContent = msg;
  t.className = 'toast mostrar ' + tipo;
  clearTimeout(tempoAviso);
  tempoAviso = setTimeout(() => (t.className = 'toast'), 2600);
}

// ===== Troca de abas =====
document.querySelectorAll('.aba').forEach(botao => {
  botao.addEventListener('click', () => {
    document.querySelectorAll('.aba').forEach(b => b.classList.remove('ativa'));
    document.querySelectorAll('.painel').forEach(p => p.classList.remove('ativo'));
    botao.classList.add('ativa');
    document.getElementById(botao.dataset.aba).classList.add('ativo');
    if (botao.dataset.aba === 'cofre') renderCofre(true);
  });
});

// ===== Cálculo do cofre =====
function calcularTotais() {
  let entradas = 0, saidas = 0;
  dados.movimentacoes.forEach(m => {
    if (m.tipo === 'entrada') entradas += m.valor;
    else saidas += m.valor;
  });
  return { entradas, saidas, saldo: entradas - saidas };
}

// Número "subindo" estilo jogo
function animarNumero(el, de, para) {
  const duracao = 900, inicio = performance.now();
  function passo(agora) {
    const p = Math.min((agora - inicio) / duracao, 1);
    const suave = 1 - Math.pow(1 - p, 3);
    el.textContent = dinheiro(de + (para - de) * suave);
    if (p < 1) requestAnimationFrame(passo);
  }
  requestAnimationFrame(passo);
}

let saldoMostrado = 0;

function renderCofre(doZero) {
  const t = calcularTotais();
  const elSaldo = document.getElementById('saldoCofre');
  animarNumero(elSaldo, doZero ? 0 : saldoMostrado, t.saldo);
  elSaldo.classList.toggle('negativo', t.saldo < 0);
  saldoMostrado = t.saldo;

  document.getElementById('totalEntradas').textContent = dinheiro(t.entradas);
  document.getElementById('totalSaidas').textContent = dinheiro(t.saidas);
  document.getElementById('totalPortes').textContent = dados.portes.length;

  const ultimas = [...dados.movimentacoes].sort((a, b) => b.data - a.data).slice(0, 6);
  const lista = document.getElementById('ultimasMov');

  if (!ultimas.length) {
    lista.innerHTML = '<p class="vazio">Nenhuma movimentação ainda. Vá em Transferências e crie a primeira!</p>';
    return;
  }

  lista.innerHTML = ultimas.map(m => `
    <div class="mov ${m.tipo}">
      <div class="mov-icone">${m.tipo === 'entrada' ? '▲' : '▼'}</div>
      <div class="mov-info">
        <strong>${escapar(m.motivo)}${m.modelo ? ' — ' + escapar(m.modelo) + ' (' + escapar(m.calibre) + ')' : ''}</strong>
        <span>${escapar(m.nome)} • ${dataHora(m.data)}</span>
      </div>
      <div class="mov-valor">${m.tipo === 'entrada' ? '+' : '−'} ${dinheiro(m.valor)}</div>
    </div>
  `).join('');
}

function renderTudo(doZero) {
  renderCofre(doZero);
  renderTransferencias();
  renderPortes();
  renderAdmin();
}

// Quando a página terminar de carregar, desenha tudo
document.addEventListener('DOMContentLoaded', () => renderTudo(true));
