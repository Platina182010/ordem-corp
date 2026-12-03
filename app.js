// ===== app.js — Firebase, abas e aba do COFRE =====

// ===================================================================
//  COLE AQUI A CONFIGURAÇÃO DO SEU FIREBASE
//  (troque tudo que está escrito COLE_AQUI pelo que o Firebase te der)
// ===================================================================
const firebaseConfig = {
  apiKey: "AIzaSyB0b2OevBJ-_B8Mo49cf5b-IgNiMIpbHok",
  authDomain: "ordem-corp.firebaseapp.com",
  projectId: "ordem-corp",
  storageBucket: "ordem-corp.firebasestorage.app",
  messagingSenderId: "213187918659",
  appId: "1:213187918659:web:21aa9d96e23dead85c0df6"
};
// ===================================================================

firebase.initializeApp(firebaseConfig);
const db = firebase.firestore();
const colMov = db.collection('movimentacoes');
const colPortes = db.collection('portes');
const docConfig = db.collection('config').doc('geral');

// Dados que estão na tela (chegam do Firebase ao vivo)
let dados = {
  movimentacoes: [],
  portes: [],
  motivos: ['Porte'],
  senhaAdmin: '1234'
};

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

let tempoAviso;
function aviso(msg, tipo = 'ok') {
  const t = document.getElementById('toast');
  t.textContent = msg;
  t.className = 'toast mostrar ' + tipo;
  clearTimeout(tempoAviso);
  tempoAviso = setTimeout(() => (t.className = 'toast'), 3500);
}

function statusConexao(texto, classe) {
  const el = document.getElementById('statusConexao');
  el.textContent = texto;
  el.className = 'status ' + (classe || '');
}

function erroFirebase(erro) {
  console.error(erro);
  statusConexao('● SEM CONEXÃO', 'erro');
  aviso('Erro no banco de dados. Confira a configuração do Firebase.', 'erro');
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

// ===== Escutar o Firebase AO VIVO =====
function iniciarAoVivo() {
  let primeiraVezMov = true;
  let primeiraVezPorte = true;

  // Transferências e saídas
  colMov.onSnapshot(snap => {
    // Avisa quando OUTRA pessoa faz uma movimentação
    if (!primeiraVezMov && !snap.metadata.hasPendingWrites) {
      snap.docChanges().forEach(mudanca => {
        if (mudanca.type === 'added') {
          const m = mudanca.doc.data();
          aviso(m.tipo === 'entrada'
            ? `💰 ${m.nome} transferiu ${dinheiro(m.valor)} pro cofre`
            : `💸 ${m.nome} tirou ${dinheiro(m.valor)} do cofre`);
        }
      });
    }
    dados.movimentacoes = snap.docs.map(d => ({ id: d.id, ...d.data() }));
    renderCofre(primeiraVezMov);
    renderTransferencias();
    primeiraVezMov = false;
    statusConexao('● AO VIVO', 'online');
  }, erroFirebase);

  // Portes
  colPortes.onSnapshot(snap => {
    if (!primeiraVezPorte && !snap.metadata.hasPendingWrites) {
      snap.docChanges().forEach(mudanca => {
        if (mudanca.type === 'added') {
          const p = mudanca.doc.data();
          aviso(`🔫 Novo porte #${p.numero} para ${p.nome}`);
        }
      });
    }
    dados.portes = snap.docs.map(d => ({ id: d.id, ...d.data() }));
    renderPortes();
    renderCofre();
    primeiraVezPorte = false;
  }, erroFirebase);

  // Motivos e senha do admin
  docConfig.onSnapshot(doc => {
    if (!doc.exists) {
      docConfig.set({ motivos: ['Porte'], senhaAdmin: '1234' });
      return;
    }
    const c = doc.data();
    dados.motivos = c.motivos || [];
    dados.senhaAdmin = c.senhaAdmin || '1234';
    renderAdmin();
  }, erroFirebase);
}

document.addEventListener('DOMContentLoaded', () => {
  renderAdmin();
  iniciarAoVivo();
});
