// ===== transferencias.js — aba TRANSFERÊNCIAS E SAÍDAS =====

let tipoAtual = 'entrada';
const modal = document.getElementById('modalMov');
const formMov = document.getElementById('formMov');
const campoMotivo = document.getElementById('campoMotivo');
const camposPorte = document.getElementById('camposPorte');

function ehPorte(motivo) {
  return String(motivo).trim().toLowerCase() === 'porte';
}

function abrirModal(tipo) {
  tipoAtual = tipo;
  formMov.reset();

  campoMotivo.innerHTML = '<option value="">Selecione o motivo...</option>' +
    dados.motivos.map(m => `<option value="${escapar(m)}">${escapar(m)}</option>`).join('');

  document.getElementById('modalTitulo').textContent =
    tipo === 'entrada' ? '💰 Nova transferência pro cofre' : '💸 Nova saída do cofre';
  document.getElementById('labelNome').textContent =
    tipo === 'entrada' ? 'Nome de quem transferiu' : 'Nome de quem retirou';
  document.getElementById('btnSalvarMov').className =
    'btn ' + (tipo === 'entrada' ? 'btn-verde' : 'btn-vermelho');

  formMov.classList.toggle('saida', tipo === 'saida');
  mostrarCamposPorte(false);
  modal.classList.add('aberto');
  setTimeout(() => document.getElementById('campoValor').focus(), 50);
}

function fecharModal() {
  modal.classList.remove('aberto');
}

function mostrarCamposPorte(mostrar) {
  camposPorte.classList.toggle('oculto', !mostrar);
  document.getElementById('campoModelo').required = mostrar;
  document.getElementById('campoCalibre').required = mostrar;
}

document.getElementById('btnNovaEntrada').addEventListener('click', () => abrirModal('entrada'));
document.getElementById('btnNovaSaida').addEventListener('click', () => abrirModal('saida'));
document.getElementById('btnCancelar').addEventListener('click', fecharModal);
modal.addEventListener('click', e => { if (e.target === modal) fecharModal(); });
document.addEventListener('keydown', e => { if (e.key === 'Escape') fecharModal(); });

// Se escolher "Porte" numa transferência, aparece modelo e calibre
campoMotivo.addEventListener('change', () => {
  mostrarCamposPorte(tipoAtual === 'entrada' && ehPorte(campoMotivo.value));
});

formMov.addEventListener('submit', e => {
  e.preventDefault();

  const valor = parseFloat(document.getElementById('campoValor').value);
  const motivo = campoMotivo.value;
  const nome = document.getElementById('campoNome').value.trim();

  if (!(valor > 0)) return aviso('Coloque um valor válido', 'erro');
  if (!motivo || !nome) return aviso('Preencha todos os campos', 'erro');
  if (tipoAtual === 'saida' && valor > calcularTotais().saldo) {
    return aviso('Saldo insuficiente no cofre!', 'erro');
  }

  const mov = { id: gerarId(), tipo: tipoAtual, valor, motivo, nome, data: Date.now() };

  if (tipoAtual === 'entrada' && ehPorte(motivo)) {
    mov.modelo = document.getElementById('campoModelo').value.trim();
    mov.calibre = document.getElementById('campoCalibre').value.trim();
    if (!mov.modelo || !mov.calibre) return aviso('Preencha modelo e calibre', 'erro');
  }

  dados.movimentacoes.push(mov);
  salvar();
  fecharModal();
  renderCofre();
  renderTransferencias();
  aviso(tipoAtual === 'entrada' ? 'Transferência registrada!' : 'Saída registrada!');
});

// Filtros
document.getElementById('filtroTipo').addEventListener('change', renderTransferencias);
document.getElementById('filtroBusca').addEventListener('input', renderTransferencias);

function renderTransferencias() {
  const tipo = document.getElementById('filtroTipo').value;
  const busca = document.getElementById('filtroBusca').value.toLowerCase();

  const lista = [...dados.movimentacoes]
    .sort((a, b) => b.data - a.data)
    .filter(m => {
      if (tipo !== 'todas' && m.tipo !== tipo) return false;
      const texto = [m.nome, m.motivo, m.modelo, m.calibre].join(' ').toLowerCase();
      return texto.includes(busca);
    });

  document.getElementById('tabelaMov').innerHTML = lista.map(m => `
    <tr>
      <td>${dataHora(m.data)}</td>
      <td><span class="tag ${m.tipo}">${m.tipo === 'entrada' ? 'Entrada' : 'Saída'}</span></td>
      <td class="${m.tipo === 'entrada' ? 'verde' : 'vermelho'}"><b>${m.tipo === 'entrada' ? '+' : '−'} ${dinheiro(m.valor)}</b></td>
      <td>${escapar(m.motivo)}</td>
      <td>${escapar(m.nome)}</td>
      <td>${m.modelo ? escapar(m.modelo) + ' <small>(' + escapar(m.calibre) + ')</small>' : '—'}</td>
      <td><button class="btn-icone" title="Excluir" onclick="excluirMov('${m.id}')">✕</button></td>
    </tr>
  `).join('');

  document.getElementById('semMov').style.display = lista.length ? 'none' : 'block';
}

function excluirMov(id) {
  if (!confirm('Excluir essa movimentação? O saldo do cofre vai ser recalculado.')) return;
  dados.movimentacoes = dados.movimentacoes.filter(m => m.id !== id);
  salvar();
  renderCofre();
  renderTransferencias();
  aviso('Movimentação excluída');
}
