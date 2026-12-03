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
  campo.value = '';
  docConfig.update({ motivos: firebase.firestore.FieldValue.arrayUnion(motivo) })
    .then(() => aviso('Motivo adicionado!'))
    .catch(erroFirebase);
});

function removerMotivo(indice) {
  const motivo = dados.motivos[indice];
  if (!confirm(`Remover o motivo "${motivo}"? (As movimentações antigas continuam salvas)`)) return;
  docConfig.update({ motivos: firebase.firestore.FieldValue.arrayRemove(motivo) })
    .then(() => aviso('Motivo removido'))
    .catch(erroFirebase);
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
  campo.value = '';
  docConfig.update({ senhaAdmin: nova })
    .then(() => aviso('Senha trocada!'))
    .catch(erroFirebase);
});

// Apagar tudo
document.getElementById('btnZerar').addEventListener('click', () => {
  if (!confirm('Isso vai apagar TODAS as movimentações e portes, pra todo mundo. Tem certeza?')) return;
  if (!confirm('Última chance! Apagar mesmo?')) return;

  const lote = db.batch();
  dados.movimentacoes.forEach(m => lote.delete(colMov.doc(m.id)));
  dados.portes.forEach(p => lote.delete(colPortes.doc(p.id)));
  lote.commit()
    .then(() => aviso('Dados apagados'))
    .catch(erroFirebase);
});
