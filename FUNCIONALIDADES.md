# Planejador Curricular EBD 2027 • PIBJI
**Primeira Igreja Batista em Jardim das Imbuias**

Aplicação web interativa desenvolvida para apoiar os professores e a coordenação da Escola Bíblica Dominical (EBD) na construção, validação, compartilhamento e arquivamento dos planejamentos curriculares de 2027.

---

## Arquitetura de Arquivos

| Arquivo | Função |
| :--- | :--- |
| `index.html` | Estrutura semântica das 8 etapas do assistente (wizard), modais de calendário anual, registros salvos e envio via WhatsApp. |
| `styles.css` | Estilização responsiva, temas visuais em degradê por etapa, cartões interativos, layout de impressão/PDF e animações de transição. |
| `data.js` | Base de dados com os 52 domingos de 2027, feriados nacionais/municipais (SP), eventos projetados da PIBJI, temas bíblicos e links oficiais da CBB. |
| `app.js` | Motor de geração da grade curricular, validação de conflitos de datas, persistência local (`localStorage`), exportação `.json` e integração com WhatsApp. |
| `FUNCIONALIDADES.md` | Documentação completa de todas as funcionalidades do sistema. |
| `LEIA-ME.txt` | Guia rápido de abertura e uso offline no navegador. |

---

## Funcionalidades por Etapa (8 Etapas)

### Etapa 1 — Boas-Vindas e Identificação do Professor
* **Identificação nominal:** Solicita o nome completo do(a) professor(a) e a classe que irá ministrar (*Classe de Adultos em Geral*, *Ministério 50+*, *Jovens e Universitários*, *Casais e Famílias*, *Novos Convertidos / Discipulado* ou *Toda a EBD*).
* **Atualização dinâmica de registros:** Ao digitar o nome do professor, o cabeçalho e o modal de **Registros Salvos** filtram e destacam automaticamente os planejamentos vinculados àquele professor.
* **Modo demonstração:** Botão **"Carregar Exemplo Preenchido"** para testar rapidamente o fluxo completo.

### Etapa 2 — Panorama Geral do Calendário EBD 2027
* **Contadores automáticos em tempo real:**
  * **Total de Aulas no Ano:** Exibe os 52 domingos do calendário de 2027.
  * **Total de Aulas Disponíveis:** Calcula dinamicamente `52 domingos do ano − domingos marcados sem aula`.
* **Gestão rápida de Eventos Internos da PIBJI:** Permite visualizar, trocar a data do domingo ou excluir eventos internos projetados (Day Camp, Dia das Mães, EBF, Dia dos Pais, Congresso da Família, Aniversário de 46 anos da PIBJI, Programação de Natal).
* **Alerta de Domingos Próximos aos Feriados:** Lista os 10 domingos adjacentes a feriados nacionais/municipais com aviso de ajuste fino na Etapa 7.

### Etapa 3 — Escopo Temporal e Perfil Didático
* **Horizonte flexível:** Escolha entre **Planejamento Anual Completo (52 domingos)** ou **Planejamento por Período Específico** (1º, 2º, 3º ou 4º Trimestre, 1º ou 2º Semestre, ou intervalo personalizado de domingos).
* **Organização dos blocos:** Por Trimestres, por Semestres ou por Livros Bíblicos.
* **Profundidade pedagógica:** *Expositivo e Aprofundado*, *Equilibrado (Base Sólida + Prática)* ou *Panorâmico e Dinâmico*.
* **Continuidade de 2026:** Campo opcional para reservar as primeiras aulas de 2027 para concluir um livro ou série iniciada em 2026 (ex.: capítulos finais de Apocalipse).

### Etapa 4 — Tela de Convenção & Eventos PIBJI
* **Confirmação de domingos próximos a feriados:** Permite definir individualmente se haverá aula normal da EBD (`Com Aula EBD`) ou recesso (`Sem Aula`).
* **Gerenciamento completo de eventos da igreja:** Inclusão de novos eventos, edição direta do título e troca de data entre domingos.
* **Inserção de temas próprios do professor:** Permite cadastrar assuntos específicos com referência bíblica e agendar para uma **data exata de domingo** ou alocar automaticamente em um trimestre.

### Etapa 5 — Estratégia Pedagógica (Teoria + Vida Devocional)
* **Controle de proporção da aula (50 minutos):** Controle deslizante interativo que equilibra o tempo entre *Exposição Bíblica & Contexto Histórico* e *Devocional, Oração & Aplicação Prática* (ex.: 60% Teoria / 30 min e 40% Devocional / 20 min).
* **Seleção e criação de práticas devocionais:** Checklist de dinâmicas semanais (plano de leitura, pergunta reflexiva no WhatsApp, oração em pequenos grupos, desafio prático, memorização, visitação) com formulário para **criar novas práticas personalizadas**.

### Etapa 6 — Radar de Temas Esquecidos e Eixos Trimestrais
* **Curadoria de lacunas bíblicas:** Sugere temas pouco explorados (Período Interbíblico, Profetas Menores, Saúde Emocional e Luto, Mordomia e Finanças, Discernimento Digital, Identidade Batista) e insere lições dedicadas automaticamente na grade.
* **Configuração dos 4 Trimestres:** Escolha independente dos eixos temáticos de cada trimestre ativo.

### Etapa 7 — Revisão Interativa, Validação, Exportação e Envio via WhatsApp
* **Validação automática de calendário:** Verifica e alerta caso existam datas truncadas/inválidas ou estudos coincidentes na mesma data antes de salvar.
* **Edição inline na grade:** Clique diretamente em qualquer data, título, texto bíblico ou foco devocional para editar, além de alternar o status de domingos próximos a feriados diretamente na tabela.
* **Envio do planejamento `.json` via WhatsApp:**
  * Modal dedicado (`📲 Enviar .JSON via WhatsApp`) com campo opcional para o número do destinatário (DDD + número) e mensagem personalizada.
  * **Dispositivos móveis (Android / iOS):** Usa a *Web Share API* para anexar o arquivo `grade_ebd_2027_<professor>.json` diretamente no WhatsApp.
  * **Computadores (WhatsApp Web / Desktop):** Realiza o download automático do `.json` e abre a conversa no WhatsApp pronta para anexar o arquivo.
* **Impressão e PDF:** Layout otimizado para impressão (`window.print()`) incluindo a grade completa e o **Calendário Anual PIBJI 2027 de 12 meses** em página dedicada.

### Etapa 8 — Última Página: Links Úteis & Downloads Diretos da CBB
* **Download direto de documentos oficiais da Convenção Batista Brasileira (CBB):**
  * `compromisso-facilitador-1t2027.pdf` (Revista Compromisso Facilitador • 1º Trimestre 2027).
  * `MATRIZ CURRICULAR DA CBB.pdf` (Matriz Curricular Contínua de Educação Cristã da CBB).
* **Diretório de apoio ao professor:** Links rápidos para a página oficial da CBB, Convicção Editora (1T 2027), *Buscador Bíblico 50+ (PIBJI)* e *Minha Declaração de Fé*, além de formulário para salvar novos links personalizados da classe.

---

## Recursos Globais Permanentes
* **Calendário Anual PIBJI 2027 (Modal 12 Meses):** Visualização mensal codificada por cores (Aula Confirmada, Evento Interno PIBJI, Feriado/Recesso Sem Aula e Feriado Próximo Com Aula).
* **Gerenciador de Múltiplos Professores (`localStorage`):** Salva, carrega para revisão, exclui ou exporta em lote (`consolidado_ebd_2027_pibji.json`) os planejamentos de todos os professores da igreja.
