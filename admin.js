// ===== admin.js — aba ADMIN (motivos, senha e limpar dados) =====

let adminLogado = false;
try { adminLogado = sessionStorage.getItem('cofreRP_admin') === '1'; } catch (e) {}

function atualizarTelaAdmin() {
  document.getElementById('adminBloqueado').classList.toggle('oculto', adminLogado);
  document.getElementById('adminConteudo').classList.toggle('oculto', !adminLogado);
}

// Login
document.getElementById('formLogin').addEventListener('submit', e => {
  e.preventDefault();
  const senha = document.getElementById('senhaAdmin').value;
  if (senha !== dados.senhaAdmin) return aviso('Senha errada!', 'erro');
  adminLogado = true;
  try { sessionStorage.setItem('cofreRP_admin', '1'); } catch (e) {}
  document.getElementById('senhaAdmin').value = '';
  atualizarTelaAdmin();
  aviso('Bem-vindo, admin!');
});

document.getElementById('btnSair').addEventListener('click', () => {
  adminLogado = false;
  try { sessionStorage.removeItem('cofreRP_admin'); } catch (e) {}
  atualizarTelaAdmin();
});

// Adicionar motivo
document.getElementById('formMotivo').addEventListener('submit', e => {
  e.preventDefault();
  const campo = document.getElementById('novoMotivo');
  const motivo = campo.value.trim();
  if (!motivo) return;
  if (dados.motivos.some(m => m.toLowerCase() === motivo.toLowerCase())) {
    return aviso('Esse motivo já existe', 'erro');
  }
  dados.motivos.push(motivo);
  salvar();
  campo.value = '';
  renderAdmin();
  aviso('Motivo adicionado!');
});

function removerMotivo(indice) {
  const motivo = dados.motivos[indice];
  if (!confirm(`Remover o motivo "${motivo}"? (As movimentações antigas continuam salvas)`)) return;
  dados.motivos.splice(indice, 1);
  salvar();
  renderAdmin();
  aviso('Motivo removido');
}

function renderAdmin() {
  atualizarTelaAdmin();
  const ul = document.getElementById('listaMotivos');
  ul.innerHTML = dados.motivos.length
    ? dados.motivos.map((m, i) => `
        <li>
          <span>${escapar(m)}</span>
          <button class="btn-icone" title="Remover" onclick="removerMotivo(${i})">✕</button>
        </li>`).join('')
    : '<li>Nenhum motivo. Adicione pelo menos um!</li>';
}

// Trocar senha
document.getElementById('formSenha').addEventListener('submit', e => {
  e.preventDefault();
  const campo = document.getElementById('novaSenha');
  const nova = campo.value.trim();
  if (nova.length < 3) return aviso('Senha muito curta', 'erro');
  dados.senhaAdmin = nova;
  salvar();
  campo.value = '';
  aviso('Senha trocada!');
});

// Apagar tudo
document.getElementById('btnZerar').addEventListener('click', () => {
  if (!confirm('Isso vai apagar TODAS as movimentações e portes. Tem certeza?')) return;
  if (!confirm('Última chance! Apagar mesmo?')) return;
  dados.movimentacoes = [];
  dados.portes = [];
  salvar();
  renderTudo(true);
  aviso('Dados apagados');
});
