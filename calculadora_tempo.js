/* ================================================= */
/* JAVASCRIPT (Lógica Dinâmica)                  */
/* ================================================= */

// Coloque este código em um novo arquivo chamado: calculadora_tempo.js

// Banco de Dados Dinâmico para os Itens de Roteiro
// >>> ESTE CONTEÚDO FOI ATUALIZADO COM OS DADOS JSON SALVOS <<<
let itensRoteiro = [
    {
      "id": "corte",
      "nome": "Corte",
      "setor": "Serralheria",
      "profissional": "Operador de Máquina Pleno",
      "dependeMedidas": true,
      "dependeFlange": false,
      "operacaoConjunto": false,
      "tempos": [
        { "min": 1, "max": 3.9, "setup": 2, "operacao": 1.5 },
        { "min": 4, "max": 6, "setup": 4, "operacao": 4.5 },
        { "min": 6.1, "max": 12, "setup": 5, "operacao": 6.5 }
      ]
    },
    {
      "id": "plasma",
      "nome": "Plasma",
      "setor": "Serralheria",
      "profissional": "Operador de Plasma",
      "dependeMedidas": true,
      "dependeFlange": true,
      "operacaoConjunto": false,
      "temposFlang": [
        { "min": 1, "max": 3.9, "setup": 5, "operacao": 5 },
        { "min": 4, "max": 6, "setup": 5, "operacao": 7 },
        { "min": 6.1, "max": 12, "setup": 5, "operacao": 10 }
      ],
      "temposEng": [
        { "min": 1, "max": 3.9, "setup": 2, "operacao": 2 },
        { "min": 4, "max": 6, "setup": 1, "operacao": 3 },
        { "min": 6.1, "max": 12, "setup": 2, "operacao": 6 }
      ]
    },
    {
      "id": "emendas",
      "nome": "Emendas",
      "setor": "Serralheria",
      "profissional": "Soldador Sênior",
      "dependeMedidas": false,
      "dependeFlange": false,
      "operacaoConjunto": false,
      "tempos": [
        { "min": 1, "max": 12, "setup": 5, "operacao": 5 }
      ]
    },
    {
      "id": "soldagem_base",
      "nome": "Soldagem Base",
      "setor": "Solda",
      "profissional": "Soldador Especializado",
      "dependeMedidas": true,
      "dependeFlange": true,
      "operacaoConjunto": false,
      "temposFlang": [
        { "min": 1, "max": 3.9, "setup": 10, "operacao": 15 },
        { "min": 4, "max": 6, "setup": 10, "operacao": 25 },
        { "min": 6.1, "max": 12, "setup": 15, "operacao": 40 }
      ],
      "temposEng": [
        { "min": 1, "max": 3.9, "setup": 0, "operacao": 0 },
        { "min": 4, "max": 6, "setup": 0, "operacao": 0 },
        { "min": 6.1, "max": 12, "setup": 0, "operacao": 0 }
      ]
    },
    {
      "id": "acabamento",
      "nome": "Acabamento",
      "setor": "Acabamento",
      "profissional": "Auxiliar",
      "dependeMedidas": false,
      "dependeFlange": false,
      "operacaoConjunto": true,
      "tempos": [
        { "min": 1, "max": 12, "setup": 5, "operacao": 5 }
      ]
    }
];

// Roteiro de Produção: AGORA armazena apenas UMA INSTÂNCIA para cada ID base.
// O fatorTempo será o multiplicador.
let roteiroProducao = [];

// IDs dos itens que devem ser adicionados automaticamente se for Flangeado
const ITENS_AUTO_FLANG = ['soldagem_base', 'acabamento'];


// ===================================
// FUNÇÕES DE TEMPO E UTILIDADE
// ===================================

/**
 * Formata o tempo total em minutos para 'X minutos e Y segundos'.
 */
function formatarTempo(totalMinutos) {
    if (totalMinutos === 0) return '0 min e 0 seg';
    const minutos = Math.floor(totalMinutos);
    // Arredonda para 1 casa decimal antes de calcular segundos para maior precisão
    const totalMinutosArredondado = Math.round(totalMinutos * 10) / 10; 
    const segundos = Math.round((totalMinutosArredondado - minutos) * 60);
    return `${minutos} min e ${segundos} seg`;
}

/**
 * Encontra o item base na array itensRoteiro pelo ID.
 */
function obterItemBasePorId(id) {
    return itensRoteiro.find(item => item.id === id);
}

/**
 * Encontra o tempo de Setup e Operação para um item e tamanho de poste.
 * Aplica o fator de tempo da instância do roteiro.
 */
function obterTempoItem(item, tamanho, tipoFlange = 'flang', fatorTempo = 1.0) {
    let tabelas = item.tempos;
    
    // 1. Define a tabela de tempos correta (Flange/Engastado)
    if (item.dependeFlange) {
        tabelas = (tipoFlange === 'flang') ? item.temposFlang : item.temposEng;
    } else if (!item.dependeMedidas && item.tempos) {
        // Item Fixo 
        const tempoFixo = item.tempos[0];
        return { 
            setup: tempoFixo.setup * fatorTempo, 
            operacao: tempoFixo.operacao * fatorTempo, 
            range: 'Fixo' 
        };
    }

    if (!tabelas || tabelas.length === 0) return { setup: 0, operacao: 0, range: 'N/A' };

    // 2. Busca na tabela de tempos a faixa de tamanho correta
    let tempoBase = { setup: 0, operacao: 0, range: 'Fora da Faixa' };
    for (const t of tabelas) {
        if (tamanho >= t.min && tamanho <= t.max) {
            tempoBase = { setup: t.setup, operacao: t.operacao, range: `${t.min}m a ${t.max}m` };
            break;
        }
    }

    // 3. Aplica o Fator de Tempo
    return {
        setup: tempoBase.setup * fatorTempo,
        operacao: tempoBase.operacao * fatorTempo,
        range: tempoBase.range
    };
}

// ===================================
// FUNÇÕES DE RENDERIZAÇÃO E DOM
// ===================================

/**
 * Renderiza a lista de itens customizáveis/base de dados.
 */
function renderizarItensDisponiveis() {
    const container = document.getElementById('itensDisponiveis');
    container.innerHTML = '';
    
    itensRoteiro.forEach((item, index) => {
        const itemDiv = document.createElement('div');
        itemDiv.className = 'item-config';
        
        // Texto de Configuração
        let configText = item.dependeMedidas ? 'Tempo Variável' : 'Tempo Fixo';
        if (item.dependeFlange) configText += ' | Flange/Eng';
        if (item.operacaoConjunto) configText += ' | Op. Conjunto';

        itemDiv.innerHTML = `
            <div>
                <strong>${item.nome}</strong> 
                <span class="tempo-info">(${item.setor} | ${item.profissional})</span>
            </div>
            <div>${configText}</div>
            <div>${item.dependeMedidas ? 'Verificar cálculo' : 'Tempo Base Definido'}</div>
            <div>
                <button class="btn-editar" onclick="abrirModalEdicao(${index})">Editar</button>
                <button class="btn-adicionar" onclick="adicionarAoRoteiro(null, ${index}, false)">Adicionar</button>
                ${!['corte', 'plasma', 'emendas', 'soldagem_base', 'acabamento'].includes(item.id) ? `<button class="btn-remover" onclick="removerItemBase(${index})">Remover</button>` : ''}
            </div>
        `;
        container.appendChild(itemDiv);
    });
}

/**
 * Renderiza o roteiro de produção atual e chama o cálculo.
 */
function renderizarRoteiro() {
    const container = document.getElementById('roteiroAtual');
    // Verifica se o elemento existe antes de tentar acessá-lo (necessário na navegação SPA)
    if (!document.getElementById('tamanhoPoste')) return; 
    
    const tamanhoPoste = parseFloat(document.getElementById('tamanhoPoste').value);
    const tipoFlange = document.getElementById('tipoFlange').value;
    container.innerHTML = '';
    
    // =========================================================================
    // >>> LÓGICA DE AUTO-INCLUSÃO E REMOÇÃO DE ITENS OBRIGATÓRIOS PARA FLANGEADO
    // =========================================================================
    if (tipoFlange === 'flang') {
        ITENS_AUTO_FLANG.forEach(itemId => {
            // Verifica se o item já existe no roteiro
            const existe = roteiroProducao.some(item => item.baseId === itemId && item.isAutoAdded);
            if (!existe) {
                // Se não existir, adiciona automaticamente (fator 1.0)
                const baseItemIndex = itensRoteiro.findIndex(i => i.id === itemId);
                if (baseItemIndex !== -1) {
                    // O 3º argumento marca como auto-adicionado
                    adicionarAoRoteiro(null, baseItemIndex, true); 
                }
            }
        });
    } else { // tipoFlange === 'eng'
        // Remove todos os itens que foram adicionados automaticamente
        roteiroProducao = roteiroProducao.filter(item => !(ITENS_AUTO_FLANG.includes(item.baseId) && item.isAutoAdded));
    }
    // =========================================================================


    if (roteiroProducao.length === 0) {
         container.innerHTML = '<p style="color: #6c757d;">Nenhum item adicionado ao roteiro.</p>';
         calcularTempoTotal(); // Garante que o resultado zere
         return;
    }
    
    roteiroProducao.forEach((roteiroItem, index) => {
        const baseItem = obterItemBasePorId(roteiroItem.baseId);
        if (!baseItem) return;
        
        // Passa o fator de tempo da instância para o cálculo
        const fatorTempo = roteiroItem.fatorTempo || 1.0;
        const tempo = obterTempoItem(baseItem, tamanhoPoste, tipoFlange, fatorTempo);
        
        // Define as classes de estilo
        let classes = roteiroItem.isAutoAdded ? 'auto-added' : '';
        // Adiciona a classe 'multiplicado' se o fator for maior que 1.0
        if (fatorTempo > 1.0) classes += ' multiplicado';
        
        const itemDiv = document.createElement('div');
        itemDiv.className = `roteiro-item ${classes.trim()}`;
        
        let detalhesTempo;
        if (tempo.range === 'Fora da Faixa' && baseItem.dependeMedidas) {
            detalhesTempo = '<span style="color: red;">Tamanho fora das faixas de tempo!</span>';
        } else if (tempo.setup === 0 && tempo.operacao === 0) {
             detalhesTempo = `<span style="color: orange;">Não aplicável (Tempo: 0)</span>`;
        } else {
            detalhesTempo = `Setup: ${formatarTempo(tempo.setup)} | Op.: ${formatarTempo(tempo.operacao)}`;
        }
        
        const autoAddedLabel = roteiroItem.isAutoAdded ? '<span style="color: #007bff; font-weight: bold;">(Auto)</span>' : '';
        // Exibe o fator de tempo, se for maior que 1.0
        const fatorLabel = fatorTempo > 1.0 ? `<span style="color: #ff9800; font-weight: bold;">(x${fatorTempo.toFixed(1).replace('.0', '')})</span>` : '';
        const operacaoConjuntoLabel = baseItem.operacaoConjunto ? '<span style="color: darkorange;">(Op. Conjunto)</span>' : '';
        
        itemDiv.innerHTML = `
            <div>
                <strong>${baseItem.nome}</strong> ${fatorLabel} ${autoAddedLabel} ${operacaoConjuntoLabel}
                <span class="tempo-info">(${baseItem.setor} | ${baseItem.profissional})</span>
            </div>
            <div>${detalhesTempo}</div>
            <div></div> 
            <div>
                <button class="btn-remover" onclick="removerDoRoteiro(${index})">Remover</button>
            </div>
        `;
        container.appendChild(itemDiv);
    });
    
    calcularTempoTotal();
}

// ===================================
// FUNÇÕES DE MANIPULAÇÃO DO ROTEIRO
// ===================================

/**
 * Adiciona ou multiplica o tempo de um item no roteiro de produção.
 * @param {Event | null} event - Evento de clique (null para auto-adicionado).
 * @param {number} index - Índice do item na base de dados (itensRoteiro).
 * @param {boolean} isAutoAdded - True se for adicionado automaticamente (Flangeado).
 */
function adicionarAoRoteiro(event, index, isAutoAdded = false) {
    const itemBase = itensRoteiro[index];
    
    // Tenta encontrar a instância do item no roteiro
    // Para itens manuais: o critério é o baseId e NÃO ser auto-adicionado.
    let instanciaExistente = roteiroProducao.find(item => item.baseId === itemBase.id && item.isAutoAdded === isAutoAdded);

    if (instanciaExistente) {
        // Se a instância já existe:
        
        // 1. Não permite dobrar itens adicionados automaticamente, exceto se for um clique manual
        if (instanciaExistente.isAutoAdded && event) {
            alert(`O item "${itemBase.nome}" foi adicionado automaticamente. Remova-o e adicione manualmente se precisar dobrar o tempo.`);
            return;
        }
        
        // 2. Incrementa o fator de tempo (dobra, triplica, etc.)
        instanciaExistente.fatorTempo = (instanciaExistente.fatorTempo || 1.0) + 1.0;
        
        // Exibe uma notificação para o usuário
        alert(`Tempo do item "${itemBase.nome}" foi multiplicado por ${instanciaExistente.fatorTempo.toFixed(0)}.`);

    } else {
        // Se a instância NÃO existe: Adiciona uma nova instância
        const novaInstancia = {
            baseId: itemBase.id,
            isAutoAdded: isAutoAdded,
            fatorTempo: 1.0 // Começa com fator 1.0
        };
        roteiroProducao.push(novaInstancia);
    }
    
    renderizarRoteiro();
}

/**
 * Remove um item do roteiro de produção.
 */
function removerDoRoteiro(index) {
    roteiroProducao.splice(index, 1);
    renderizarRoteiro();
}

/**
 * Remove um item da base de dados (itens customizados).
 */
function removerItemBase(index) {
    if (confirm(`Tem certeza que deseja remover o item "${itensRoteiro[index].nome}" da base?`)) {
         const idRemovido = itensRoteiro[index].id;
         itensRoteiro.splice(index, 1);
         
         // Remove o item da base de dados de todos os roteiros
         roteiroProducao = roteiroProducao.filter(item => item.baseId !== idRemovido);
         
         renderizarItensDisponiveis();
         renderizarRoteiro();
    }
}

// ===================================
// FUNÇÕES DE CÁLCULO FINAL (Mantidas)
// ===================================

/**
 * Calcula e exibe o tempo total (Setup e Operação) do roteiro atual.
 */
function calcularTempoTotal() {
    const tamanhoPoste = parseFloat(document.getElementById('tamanhoPoste').value);
    const tipoFlange = document.getElementById('tipoFlange').value;
    const resultadoDiv = document.getElementById('resultado');

    let tempoTotalSetup = 0;
    let tempoTotalOperacao = 0;
    
    // Validação do tamanho
    if (isNaN(tamanhoPoste) || tamanhoPoste < 1 || tamanhoPoste > 12) {
        resultadoDiv.innerHTML = `
            <h2>Tempo Total de Mão de Obra</h2>
            <p style="color: red;">Por favor, insira um tamanho de poste válido (entre 1 e 12 metros) para calcular.</p>
        `;
        return;
    }

    roteiroProducao.forEach(roteiroItem => {
        const baseItem = obterItemBasePorId(roteiroItem.baseId);
        if (!baseItem) return;
        
        const fatorTempo = roteiroItem.fatorTempo || 1.0;
        // Pega o tempo já com o fator de multiplicação aplicado
        const tempo = obterTempoItem(baseItem, tamanhoPoste, tipoFlange, fatorTempo);
        
        // Soma apenas o Setup se NÃO for Operação em Conjunto
        if (!baseItem.operacaoConjunto) {
            tempoTotalSetup += tempo.setup;
        }
        
        // SEMPRE soma o tempo de Operação
        tempoTotalOperacao += tempo.operacao;
    });
    
    const tempoTotalGeral = tempoTotalSetup + tempoTotalOperacao;

    resultadoDiv.innerHTML = `
        <h2>Tempo Total de Mão de Obra</h2>
        <p><strong>TEMPO TOTAL DE SETUP:</strong> <span class="detalhe-tempo">${formatarTempo(tempoTotalSetup)}</span> (Setup não somado para itens em 'Op. Conjunto')</p>
        <p><strong>TEMPO TOTAL DE OPERAÇÃO:</strong> <span class="detalhe-tempo">${formatarTempo(tempoTotalOperacao)}</span></p>
        <h3 style="color: green;">TEMPO TOTAL GERAL (Setup + Operação): ${formatarTempo(tempoTotalGeral)}</h3>
    `;
}

// ===================================
// FUNÇÕES DE MODAL (EDIÇÃO/ADIÇÃO) - Mantidas
// ===================================

// Zera todos os campos de tempo para evitar sujeira no modal
function limparCamposTempoModal() {
    // Campos Simples
    ['modalSetup1', 'modalOperacao1', 'modalSetup2', 'modalOperacao2', 'modalSetup3', 'modalOperacao3'].forEach(id => {
        const el = document.getElementById(id); if (el) el.value = 0;
    });
    // Campos Dual (Flang/Eng)
    ['modalFlangSetup1', 'modalFlangOperacao1', 'modalFlangSetup2', 'modalFlangOperacao2', 'modalFlangSetup3', 'modalFlangOperacao3',
     'modalEngSetup1', 'modalEngOperacao1', 'modalEngSetup2', 'modalEngOperacao2', 'modalEngSetup3', 'modalEngOperacao3'].forEach(id => {
        const el = document.getElementById(id); if (el) el.value = 0;
    });
}

/**
 * Abre o modal no modo Adicionar Novo Item.
 */
function abrirModalAdicionar() {
    const modalNome = document.getElementById('modalNome');
    if (!modalNome) return; // Evita erro se o modal não estiver no DOM
    
    modalNome.value = '';
    document.getElementById('modalSetor').value = '';
    document.getElementById('modalProfissional').value = '';
    document.getElementById('modalDependeMedidas').checked = true;
    document.getElementById('modalDependeFlange').checked = false;
    document.getElementById('modalOperacaoConjunto').checked = false;
    document.getElementById('modalEditIndex').value = -1; // Sinaliza novo item
    limparCamposTempoModal();
    toggleTabelaTempo(); 
    document.getElementById('itemModal').style.display = 'block';
}

/**
 * Abre o modal no modo Edição de Item existente.
 */
function abrirModalEdicao(index) {
    const modalNome = document.getElementById('modalNome');
    if (!modalNome) return; 

    const item = itensRoteiro[index];
    modalNome.value = item.nome;
    document.getElementById('modalSetor').value = item.setor;
    document.getElementById('modalProfissional').value = item.profissional;
    document.getElementById('modalDependeMedidas').checked = item.dependeMedidas;
    document.getElementById('modalDependeFlange').checked = item.dependeFlange;
    document.getElementById('modalOperacaoConjunto').checked = item.operacaoConjunto;
    document.getElementById('modalEditIndex').value = index;

    limparCamposTempoModal();
    toggleTabelaTempo(); 
    
    // Popula os campos de tempo baseados nas configurações
    if (item.dependeFlange) {
        // Tempos Flangeados
        const getValFlang = (i, prop) => item.temposFlang[i]?.[prop] || 0;
        document.getElementById('modalFlangSetup1').value = getValFlang(0, 'setup');
        document.getElementById('modalFlangOperacao1').value = getValFlang(0, 'operacao');
        document.getElementById('modalFlangSetup2').value = getValFlang(1, 'setup');
        document.getElementById('modalFlangOperacao2').value = getValFlang(1, 'operacao');
        document.getElementById('modalFlangSetup3').value = getValFlang(2, 'setup');
        document.getElementById('modalFlangOperacao3').value = getValFlang(2, 'operacao');
        // Tempos Engastados
        const getValEng = (i, prop) => item.temposEng[i]?.[prop] || 0;
        document.getElementById('modalEngSetup1').value = getValEng(0, 'setup');
        document.getElementById('modalEngOperacao1').value = getValEng(0, 'operacao');
        document.getElementById('modalEngSetup2').value = getValEng(1, 'setup');
        document.getElementById('modalEngOperacao2').value = getValEng(1, 'operacao');
        document.getElementById('modalEngSetup3').value = getValEng(2, 'setup');
        document.getElementById('modalEngOperacao3').value = getValEng(2, 'operacao');
    } else {
        // Tempos Simples (Variável ou Fixo)
        const getVal = (i, prop) => item.tempos[i]?.[prop] || 0;
        if (item.dependeMedidas) {
            // Variável por faixa (usa tempos[0], [1], [2])
            document.getElementById('modalSetup1').value = getVal(0, 'setup');
            document.getElementById('modalOperacao1').value = getVal(0, 'operacao');
            document.getElementById('modalSetup2').value = getVal(1, 'setup');
            document.getElementById('modalOperacao2').value = getVal(1, 'operacao');
            document.getElementById('modalSetup3').value = getVal(2, 'setup');
            document.getElementById('modalOperacao3').value = getVal(2, 'operacao');
        } else {
            // Fixo (usa apenas tempos[0])
            document.getElementById('modalSetup1').value = getVal(0, 'setup');
            document.getElementById('modalOperacao1').value = getVal(0, 'operacao');
        }
    }

    document.getElementById('itemModal').style.display = 'block';
}

/**
 * Alterna a visualização das tabelas de tempo no modal.
 */
function toggleTabelaTempo() {
    const dependeMedidas = document.getElementById('modalDependeMedidas').checked;
    const dependeFlange = document.getElementById('modalDependeFlange').checked;
    const tabelaSimples = document.getElementById('tabelaTempoSimples');
    const tabelaDual = document.getElementById('tabelaTempoDual');
    const row4a6 = document.getElementById('row4a6');
    const row6a12 = document.getElementById('row6a12');
    const tabelaTempoModal = document.getElementById('tabelaTempoModal');

    if(!tabelaTempoModal) return; 

    tabelaTempoModal.style.display = 'block'; // Sempre mostra a seção de tempo, mesmo que zerada

    if (dependeFlange) {
        // Se depende do Flange/Engastado, usa a tabela dual
        tabelaDual.style.display = 'block';
        tabelaSimples.style.display = 'none';
    } else {
        // Se não depende do Flange/Engastado, usa a tabela simples
        tabelaDual.style.display = 'none';
        tabelaSimples.style.display = 'block';

        if (dependeMedidas) {
            // Se depende de medidas (tempo variável por faixa)
            row4a6.style.display = 'grid';
            row6a12.style.display = 'grid';
            const span = document.querySelector('#tabelaTempoSimples .tempo-grid span');
            if (span) span.textContent = '1 a 3.9m:';
        } else {
            // Se o tempo é fixo, mostra apenas a primeira linha
            row4a6.style.display = 'none';
            row6a12.style.display = 'none';
            const span = document.querySelector('#tabelaTempoSimples .tempo-grid span');
            if (span) span.textContent = 'Tempo Fixo:';
        }
    }
}


/**
 * Fecha o modal de edição/adição.
 */
function fecharModal() {
    const modal = document.getElementById('itemModal');
    if (modal) modal.style.display = 'none';
}

/**
 * Gera um ID simples para novos itens.
 */
function gerarNovoId(nome) {
    return nome.toLowerCase().replace(/[^a-z0-9]/g, '_');
}

/**
 * Salva o item (novo ou editado) na base de dados.
 */
function salvarItem() {
    const index = parseInt(document.getElementById('modalEditIndex').value);
    const nome = document.getElementById('modalNome').value.trim();
    const setor = document.getElementById('modalSetor').value.trim();
    const profissional = document.getElementById('modalProfissional').value.trim();
    const dependeMedidas = document.getElementById('modalDependeMedidas').checked;
    const dependeFlange = document.getElementById('modalDependeFlange').checked;
    const operacaoConjunto = document.getElementById('modalOperacaoConjunto').checked;

    if (!nome || !setor || !profissional) {
        alert("Por favor, preencha o Nome, Setor e Profissional.");
        return;
    }

    let novoItem = {
        id: (index === -1) ? gerarNovoId(nome) : itensRoteiro[index].id,
        nome: nome,
        setor: setor,
        profissional: profissional,
        dependeMedidas: dependeMedidas,
        dependeFlange: dependeFlange,
        operacaoConjunto: operacaoConjunto,
    };

    // Lógica para salvar os tempos
    const parse = (id) => parseFloat(document.getElementById(id)?.value) || 0;
    
    if (dependeFlange) {
        novoItem.temposFlang = [
            { min: 1, max: 3.9, setup: parse('modalFlangSetup1'), operacao: parse('modalFlangOperacao1') },
            { min: 4, max: 6, setup: parse('modalFlangSetup2'), operacao: parse('modalFlangOperacao2') },
            { min: 6.1, max: 12, setup: parse('modalFlangSetup3'), operacao: parse('modalFlangOperacao3') }
        ];
        novoItem.temposEng = [
            { min: 1, max: 3.9, setup: parse('modalEngSetup1'), operacao: parse('modalEngOperacao1') },
            { min: 4, max: 6, setup: parse('modalEngSetup2'), operacao: parse('modalEngOperacao2') },
            { min: 6.1, max: 12, setup: parse('modalEngSetup3'), operacao: parse('modalEngOperacao3') }
        ];
        delete novoItem.tempos; // Remove o campo simples, se existir
    } else {
        // Tempo Variável Simples (trata Fixo e Variável usando a mesma estrutura de inputs)
        novoItem.tempos = [
            { min: 1, max: 3.9, setup: parse('modalSetup1'), operacao: parse('modalOperacao1') },
            { min: 4, max: 6, setup: parse('modalSetup2'), operacao: parse('modalOperacao2') },
            { min: 6.1, max: 12, setup: parse('modalSetup3'), operacao: parse('modalOperacao3') }
        ];
        
        // Se for tempo fixo, redefine o range para 1 a 12m e mantém apenas o primeiro item
        if (!dependeMedidas) {
             novoItem.tempos = [{ min: 1, max: 12, setup: novoItem.tempos[0].setup, operacao: novoItem.tempos[0].operacao }];
        }
        delete novoItem.temposFlang; delete novoItem.temposEng; 
    }

    if (index === -1) {
        // Novo item
        if (itensRoteiro.some(item => item.id === novoItem.id)) {
            alert('Já existe um item com um nome similar. Por favor, escolha um nome mais exclusivo.');
            return;
        }
        itensRoteiro.push(novoItem);
    } else {
        // Edição de item existente
        itensRoteiro[index] = novoItem;
    }

    fecharModal();
    renderizarItensDisponiveis();
    renderizarRoteiro(); // Recalcula o roteiro caso os tempos tenham mudado
}


// ===================================
// INICIALIZAÇÃO E INTEGRAÇÃO SPA
// ===================================

/**
 * Função de inicialização da calculadora, chamada pela navegação do ERP (SPA).
 * Foi renomeada de document.DOMContentLoaded para evitar conflito.
 */
window.initCalculator = function() {
    renderizarItensDisponiveis();
    renderizarRoteiro(); 
};

// Caso a página de cálculo de tempo seja a primeira a ser carregada,
// tentamos inicializar ao carregar o script.
// Se a página inicial for outra, a navegação do ERP chamará initCalculator.
if (document.querySelector('.page-content[data-page="calculo-tempo"].active')) {
    document.addEventListener('DOMContentLoaded', window.initCalculator);
}