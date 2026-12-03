// ===== porte.js — aba PORTE DE ARMAS =====

const formPorte = document.getElementById('formPorte');

formPorte.addEventListener('submit', e => {
  e.preventDefault();

  const nome = document.getElementById('portNome').value.trim();
  const numero = document.getElementById('portNumero').value.trim();
  const arma = document.getElementById('portArma').value.trim();

  if (!nome || !numero || !arma) return aviso('Preencha todos os campos', 'erro');

  const repetido = dados.portes.some(p => p.numero.toLowerCase() === numero.toLowerCase());
  if (repetido) return aviso('Já existe um porte com essa numeração!', 'erro');

  formPorte.reset();

  colPortes.add({ nome, numero, arma, data: Date.now() })
    .then(() => aviso('Porte registrado!'))
    .catch(erroFirebase);
});

document.getElementById('buscaPorte').addEventListener('input', renderPortes);

function renderPortes() {
  const busca = document.getElementById('buscaPorte').value.toLowerCase();

  const lista = [...dados.portes]
    .sort((a, b) => String(a.numero).localeCompare(String(b.numero), 'pt-BR', { numeric: true }))
    .filter(p => [p.nome, p.numero, p.arma].join(' ').toLowerCase().includes(busca));

  const el = document.getElementById('listaPortes');

  if (!lista.length) {
    el.innerHTML = '<p class="vazio">Nenhum porte registrado.</p>';
    return;
  }

  el.innerHTML = lista.map(p => `
    <div class="porte-card">
      <div class="porte-topo">
        <span>PORTE Nº</span>
        <strong>#${escapar(p.numero)}</strong>
      </div>
      <div class="porte-corpo">
        <p><span>Portador</span>${escapar(p.nome)}</p>
        <p><span>Armamento</span>${escapar(p.arma)}</p>
        <p><span>Emitido em</span>${dataHora(p.data)}</p>
      </div>
      <button class="btn-icone" title="Excluir porte" onclick="excluirPorte('${p.id}')">✕</button>
    </div>
  `).join('');
}

function excluirPorte(id) {
  if (!confirm('Excluir esse porte?')) return;
  colPortes.doc(id).delete()
    .then(() => aviso('Porte excluído'))
    .catch(erroFirebase);
}
