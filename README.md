# Planejador Curricular EBD 2027 — PIBJI

Aplicação web responsiva e autônoma (arquivo único `index.html`, sem dependências externas) desenvolvida para o planejamento anual da Escola Bíblica Dominical (Classe de Adultos) da **Primeira Igreja Batista em Jardim das Imbuias (PIBJI)** para o ano de **2027**.

## Funcionalidades Implementadas

1. **Etapa 1 — Identificação da Classe e Visão Geral:**
   - Cadastro da igreja, classe, sala, horário e objetivo pedagógico-espiritual anual.

2. **Etapa 2 — Professores & Sala (com Janela Modal Dedicada):**
   - Tela principal limpa exibindo o professor titular, regra de rodízio e tabela da equipe.
   - Botão **`➕ Adicionar Professor`** que abre uma janela modal exclusiva (`addTeacherModal`) para cadastrar novos professores com nome, papel/regime de escala, contato/WhatsApp, disponibilidade e observações.

3. **Etapa 3 — Matriz Curricular (Guiada ou Planejamento Manual):**
   - **Planejamento Guiado:** Estrutura em 4 trimestres cobrindo Apocalipse (cap. 8–22), Panorama do Antigo Testamento, Período Intertestamentário/Atos/Epístolas e Vida Cristã Prática.
   - **Planejamento Manual:**
     - Solicita primeiro **como dividir o ano de 2027** (4 Trimestres, 2 Semestres, 3 Quadrimestres, 6 Bimestres ou Divisão Personalizada).
     - Lista automaticamente todos os domingos letivos disponíveis de 2027.
     - Permite inserir tema/título de cada aula, texto bíblico, foco devocional, reordenar datas entre períodos (`↑` / `↓`) e numerar séries automaticamente.

4. **Etapa 4 — Calendário Anual 2027:**
   - Gestão de domingos letivos, eventos especiais da PIBJI e feriados/recessos sincronizada automaticamente com a Etapa 3 e a Etapa 5.

5. **Etapa 5 — Grade Curricular Consolidada & Exportação:**
   - Geração automática da grade anual completa com atribuição de professores conforme a regra de rodízio escolhida.
   - Impressão / exportação em PDF via navegador, compartilhamento resumido via WhatsApp e backup/restauração completa em `.json`.

## Como Executar

Basta abrir o arquivo `index.html` diretamente em qualquer navegador moderno (Google Chrome, Microsoft Edge, Firefox ou Safari).
