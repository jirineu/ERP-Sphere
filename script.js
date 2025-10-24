document.addEventListener('DOMContentLoaded', () => {

    // --- DADOS EMBUTIDOS (SUBSTITUI O custos.csv) ---
    // Estes dados não são salvos no localStorage, apenas os inputs do usuário são.
    const custosData = [
        // Custos de Materiais (Quantidade Mínima é para referência da tabela, Custo Unitário é o preço por unidade)
        { Tipo: 'Material', Nome: 'Aço Carbono (Metro)', Quantidade_Min: 100.00, Custo_Unitario: 50.00, Valor_Hora: 0.00 },
        { Tipo: 'Material', Nome: 'Aço Inoxidável', Quantidade_Min: 30.00, Custo_Unitario: 45.00, Valor_Hora: 0.00 },
        { Tipo: 'Material', Nome: 'Tinta Epóxi (Litro)', Quantidade_Min: 1.00, Custo_Unitario: 150.00, Valor_Hora: 0.00 },
        { Tipo: 'Material', Nome: 'Parafusos (Unid)', Quantidade_Min: 100.00, Custo_Unitario: 1.50, Valor_Hora: 0.00 },

        // Custos de Profissionais/Maquinário (Valor/Hora)
        { Tipo: 'Profissional', Nome: 'Montador Senior', Quantidade_Min: 1.00, Custo_Unitario: 0.00, Valor_Hora: 75.00 },
        { Tipo: 'Profissional', Nome: 'Eletricista', Quantidade_Min: 1.00, Custo_Unitario: 0.00, Valor_Hora: 65.00 },
        { Tipo: 'Maquinario', Nome: 'Máquina de Corte a Laser', Quantidade_Min: 1.00, Custo_Unitario: 0.00, Valor_Hora: 15.00 },
        
        // Custos Fixos Administrativos (Mensal)
        { Tipo: 'Admin', Nome: 'Aluguel Mensal', Quantidade_Min: 1.00, Custo_Unitario: 3000.00, Valor_Hora: 0.00 },
        { Tipo: 'Admin', Nome: 'Internet Mensal', Quantidade_Min: 1.00, Custo_Unitario: 150.00, Valor_Hora: 0.00 }
    ];

    let nextVariableId = 4; // Para variáveis dinâmicas
    
    // --- 1. Funções de Carregamento e Persistência ---

    function loadInitialData() {
        // 1. Carrega dados de custo fixo e MO/Maquinário
        renderTabelasDeCustos(custosData); 
        renderControlesDeTempo(custosData);
        
        // 2. Carrega inputs salvos no localStorage (se existirem)
        loadSavedInputs();
        
        // 3. Finaliza a inicialização
        attachAllListeners(); 
        updateOverviewCards(); 
        calcularPrecoFinal(); 
    }

    function saveInputs() {
        const inputsToSave = {};
        
        // Salva todos os inputs de valor/multiplicador, checkboxes e inputs de cálculo
        document.querySelectorAll('.recalc-input').forEach(input => {
            // Usa o ID, ou o data-id do pai, ou o nome (para checkboxes/radios)
            const id = input.id || input.closest('.recalc-item')?.getAttribute('data-id') || input.name; 
            if (id) {
                if (input.type === 'checkbox') {
                    // Chave única para checkbox, baseada no custo (para distinguir se houver nomes iguais)
                    inputsToSave[`${id}_${input.getAttribute('data-custo')}`] = input.checked;
                } else {
                    if (input.type !== 'file') { // Evita salvar o atributo 'file'
                        inputsToSave[id] = input.value;
                    }
                }
            }
        });
        
        // Salva a cor selecionada
        const activeColor = document.querySelector('.color-swatch.active')?.getAttribute('data-cor');
        if (activeColor) {
            inputsToSave['cor-selecionada'] = activeColor;
        }

        // Salva o HTML das variáveis customizadas para recriação
        const customVariablesContainer = document.getElementById('controles-variaveis-construcao');
        if (customVariablesContainer) {
            // Salva apenas os elementos CRIADOS dinamicamente (os que começam com 'var-')
            const customHtml = Array.from(customVariablesContainer.children)
                                    .filter(el => el.getAttribute('data-id') && el.getAttribute('data-id').startsWith('var-'))
                                    .map(el => el.outerHTML)
                                    .join('');
            inputsToSave['custom-variables-html'] = customHtml;
        }
        
        // Salva a numeração correta para variáveis futuras
        inputsToSave['next-variable-id'] = nextVariableId;

        localStorage.setItem('erp_precificacao_inputs', JSON.stringify(inputsToSave));
    }

    function loadSavedInputs() {
        const savedInputs = JSON.parse(localStorage.getItem('erp_precificacao_inputs')) || {};

        // 1. Carrega variáveis customizadas
        const customHtml = savedInputs['custom-variables-html'];
        if (customHtml) {
            const tempDiv = document.createElement('div');
            tempDiv.innerHTML = customHtml;
            const container = document.getElementById('controles-variaveis-construcao');
            
            // Recria os elementos e anexa listeners (a numeração do ID é tratada abaixo)
            Array.from(tempDiv.children).forEach(el => {
                 container.appendChild(el);
                 attachDynamicVariableListeners(el); // Re-anexa listeners para botões X e inputs
            });
        }
        
        // Atualiza a numeração do ID
        if (savedInputs['next-variable-id']) {
            nextVariableId = savedInputs['next-variable-id'];
        }
        
        // 2. Carrega todos os outros inputs (valores e checked status)
        document.querySelectorAll('.recalc-input').forEach(input => {
            const id = input.id || input.closest('.recalc-item')?.getAttribute('data-id') || input.name;
            
            if (id) {
                if (input.type === 'checkbox') {
                    const key = `${id}_${input.getAttribute('data-custo')}`;
                    if (savedInputs[key] !== undefined) {
                        input.checked = savedInputs[key];
                    }
                } else {
                    if (savedInputs[id] !== undefined) {
                        input.value = savedInputs[id];
                    }
                }
            }
        });
        
        // 3. Carrega a cor
        const savedColor = savedInputs['cor-selecionada'];
        if (savedColor) {
            document.querySelectorAll('.color-swatch').forEach(swatch => {
                swatch.classList.remove('active');
                if (swatch.getAttribute('data-cor') === savedColor) {
                    swatch.classList.add('active');
                    document.querySelector('.cor-selecionada').textContent = `Cor selecionada: ${savedColor}`;
                }
            });
        }
    }


    // --- 2. Funções de Navegação e Renderização ---
    
    function setupNavigation() {
        document.querySelectorAll('.nav-link').forEach(link => {
            link.addEventListener('click', function(e) {
                
                // Permite links externos
                if (this.getAttribute('target') === '_blank') {
                    return; 
                }
                
                e.preventDefault();
                const targetPage = this.getAttribute('data-page');

                // 1. Remove 'active' de todos os links e conteúdos
                document.querySelectorAll('.nav-link').forEach(l => l.classList.remove('active'));
                document.querySelectorAll('.page-content').forEach(p => p.classList.remove('active'));

                // 2. Adiciona 'active' no link e conteúdo clicado
                this.classList.add('active');
                
                const targetElement = document.querySelector(`.page-content[data-page="${targetPage}"]`);
                if(targetElement) {
                    targetElement.classList.add('active');
                    
                    // Se for a página de cálculo de tempo, inicializa o script específico
                    if (targetPage === 'calculo-tempo' && typeof window.initCalculator === 'function') {
                        // A função initCalculator está definida no calculadora_tempo.js
                        window.initCalculator();
                    }
                }
            });
        });
    }

    function attachAllListeners() {
        
        // 1. Listeners de Recálculo e Persistência
        document.querySelectorAll('.recalc-input, [contenteditable="true"]').forEach(element => {
            const recalculateAndSave = () => {
                calcularPrecoFinal();
                saveInputs();
            };

            element.addEventListener('input', recalculateAndSave); 
            if (element.type === 'checkbox' || element.type === 'radio') {
                 element.addEventListener('change', recalculateAndSave);
            }
        });
        
        document.getElementById('calcular-preco')?.addEventListener('click', calcularPrecoFinal);

        // 2. Listeners do Seletor de Cores
        document.querySelectorAll('.color-swatch').forEach(swatch => {
            swatch.addEventListener('click', () => {
                document.querySelectorAll('.color-swatch').forEach(s => s.classList.remove('active'));
                swatch.classList.add('active');
                document.querySelector('.cor-selecionada').textContent = `Cor selecionada: ${swatch.getAttribute('data-cor')}`;
                saveInputs(); 
            });
        });

        // 3. Listener do botão Adicionar Variável
        document.getElementById('add-variavel-construcao')?.addEventListener('click', addCustomVariable);

        // 4. Anexa listeners para os itens de variável (incluindo os iniciais do HTML)
        document.querySelectorAll('#controles-variaveis-construcao .recalc-item').forEach(attachDynamicVariableListeners);
    }
    
    function attachDynamicVariableListeners(group) {
         // Inputs de valor e multiplicador
         group.querySelectorAll('.recalc-input').forEach(input => {
            input.addEventListener('input', () => { calcularPrecoFinal(); saveInputs(); });
        });
        
        // Edição de texto
        group.querySelectorAll('[contenteditable="true"]').forEach(label => {
            label.addEventListener('input', () => { calcularPrecoFinal(); saveInputs(); });
        });

        // Botão de remoção (se existir)
        const removeButton = group.querySelector('.remove-variable-button');
        if(removeButton) {
            removeButton.addEventListener('click', function() {
                group.remove();
                calcularPrecoFinal();
                saveInputs();
            });
        }
    }

    function createVariableInputGroup(name, baseValue, multiplier) {
        const id = `var-${nextVariableId++}`;
        const div = document.createElement('div');
        div.className = 'mo-controls recalc-item';
        div.setAttribute('data-id', id);

        div.innerHTML = `
            <label contenteditable="true" data-type="name">${name}:</label>
            <input type="number" value="${baseValue.toFixed(2)}" min="0" step="0.01" class="recalc-input" data-type="value">
            <label contenteditable="true" data-type="label-multi">Fator (Ex: Qtd, Metros, %):</label>
            <input type="number" value="${multiplier.toFixed(1)}" min="0" step="0.1" class="recalc-input" data-is-multiplier="true" data-type="multiplier">
            <button class="remove-variable-button" data-id="${id}">X</button>
        `;

        attachDynamicVariableListeners(div);
        return div;
    }
    
    function addCustomVariable() {
        const container = document.getElementById('controles-variaveis-construcao');
        const newGroup = createVariableInputGroup('Nova Variável Customizada', 10.00, 1.0);
        container.appendChild(newGroup);
        saveInputs(); 
    }


    function renderTabelasDeCustos(data) {
        const tbodyMateriais = document.querySelector('#tabela-materiais tbody');
        const tbodyRecursos = document.querySelector('#tabela-recursos tbody');
        
        if (!tbodyMateriais || !tbodyRecursos) return;

        tbodyMateriais.innerHTML = '';
        tbodyRecursos.innerHTML = '';

        data.forEach(item => {
            if (item.Tipo === 'Material' || item.Tipo === 'Admin') {
                const custoTotal = item.Quantidade_Min * item.Custo_Unitario;
                const row = tbodyMateriais.insertRow();
                row.innerHTML = `
                    <td>${item.Tipo}</td>
                    <td>${item.Nome}</td>
                    <td>${item.Quantidade_Min.toFixed(2).replace('.', ',')}</td>
                    <td>R$ ${item.Custo_Unitario.toFixed(2).replace('.', ',')}</td>
                    <td>R$ ${custoTotal.toFixed(2).replace('.', ',')}</td>
                `;
            } else if (item.Tipo === 'Profissional' || item.Tipo === 'Maquinario') {
                const row = tbodyRecursos.insertRow();
                row.innerHTML = `
                    <td>${item.Tipo}</td>
                    <td>${item.Nome}</td>
                    <td>R$ ${item.Valor_Hora.toFixed(2).replace('.', ',')}</td>
                `;
            }
        });
    }

    function renderControlesDeTempo(data) {
        const container = document.getElementById('controles-tempo-mo');
        if (!container) return;
        
        container.innerHTML = '';

        data.forEach(item => {
            if (item.Tipo === 'Profissional' || item.Tipo === 'Maquinario') {
                const id = `mo-time-${item.Nome.replace(/\s/g, '-')}`;
                const div = document.createElement('div');
                div.className = 'mo-controls recalc-item';
                div.setAttribute('data-id', id);

                // O valor inicial (value="1.0") será substituído pelo localStorage se houver dados salvos
                div.innerHTML = `
                    <label>${item.Nome} (${item.Tipo}):</label>
                    <input type="number" value="1.0" min="0" step="0.1" class="recalc-input tempo-input" data-type="tempo" data-valor-hora="${item.Valor_Hora}">
                    <label>Horas</label>
                `;
                container.appendChild(div);
            }
        });
    }


    // --- 3. Funções de Cálculo e Atualização ---

    function calculateTotalCostByType(type) {
        return custosData
            .filter(item => item.Tipo === type)
            .reduce((total, item) => {
                const custo = item.Custo_Unitario;
                const quantidade = item.Quantidade_Min; 
                return total + (custo * quantidade);
            }, 0);
    }
    
    function calculateTotalMOCost() {
        const tiposMO = ['Profissional', 'Maquinario'];
        return custosData
            .filter(item => tiposMO.includes(item.Tipo))
            .reduce((total, item) => {
                return total + item.Valor_Hora; 
            }, 0);
    }

    function updateOverviewCards() {
        const totalMateriais = calculateTotalCostByType('Material');
        const totalMO = calculateTotalMOCost();
        const totalAdmin = calculateTotalCostByType('Admin');

        document.getElementById('custo-total-materiais').textContent = `R$ ${totalMateriais.toFixed(2).replace('.', ',')}`;
        document.getElementById('custo-total-mo').textContent = `R$ ${totalMO.toFixed(2).replace('.', ',')} / HORA`;
        document.getElementById('custo-total-admin').textContent = `R$ ${totalAdmin.toFixed(2).replace('.', ',')}`;
    }

    // Função principal de precificação
    function calcularPrecoFinal() {
        let custoBase = 0; // Custo Unitário do Poste (sem margem)
        let custoTotalMO = 0;

        // 2. Custos Variáveis e Estruturais (inputs dinâmicos e customizados)
        document.querySelectorAll('#controles-variaveis-construcao .recalc-item').forEach(group => {
            const baseValueInput = group.querySelector('input[data-type="value"]');
            const multiplierInput = group.querySelector('input[data-type="multiplier"]');
            
            if (baseValueInput && multiplierInput) {
                const baseValue = parseFloat(baseValueInput.value) || 0;
                const multiplier = parseFloat(multiplierInput.value) || 1.0;
                
                custoBase += baseValue * multiplier;
            }
        });

        // 3. Custo de Mão de Obra e Maquinário (Tempo x Valor Hora do JS Data)
        document.querySelectorAll('#controles-tempo-mo .recalc-item .tempo-input').forEach(input => {
            const tempo = parseFloat(input.value) || 0;
            const valorHora = parseFloat(input.getAttribute('data-valor-hora')) || 0;
            
            custoTotalMO += tempo * valorHora;
        });

        custoBase += custoTotalMO;

        // 4. Custos Adicionais (Checkboxes)
        document.querySelectorAll('input[name="iluminacao"]:checked, input[name="adicional"]:checked').forEach(item => {
            const custoAdicional = parseFloat(item.getAttribute('data-custo')) || 0;
            custoBase += custoAdicional;
        });

        // 5. Rateio dos Custos Fixos (Admin)
        const totalAdminMensal = calculateTotalCostByType('Admin');
        const rateioPercentual = (parseFloat(document.getElementById('rateio-admin')?.value) || 0) / 100;
        const rateioCustoFixo = totalAdminMensal * rateioPercentual; 
        
        custoBase += rateioCustoFixo;

        
        // 6. Aplica Margem de Lucro
        const margemPercentual = (parseFloat(document.getElementById('margem-lucro')?.value) || 0) / 100;
        const precoUnitario = custoBase * (1 + margemPercentual);

        // 7. Aplica Quantidade e Desconto
        const quantidade = parseInt(document.getElementById('quantidade')?.value) || 1;
        let precoTotal = precoUnitario * quantidade;
        
        if (quantidade >= 10) {
            precoTotal *= 0.90; // 10% de desconto para 10+ unidades
        }

        // Atualiza a interface
        updateOverviewCards();
        document.getElementById('preco-estimado').textContent = `R$ ${precoTotal.toFixed(2).replace('.', ',')}`;
    }

    // Inicializa a navegação e carrega os dados
    setupNavigation();
    loadInitialData();
});