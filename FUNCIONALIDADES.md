# Planejador Curricular EBD 2027 • PIBJI
**Primeira Igreja Batista em Jardim das Imbuias**

Aplicação web interativa desenvolvida para apoiar os professores e a coordenação da Escola Bíblica Dominical (EBD) na construção, validação, compartilhamento e arquivamento dos planejamentos curriculares de 2027.

---

## Arquitetura de Arquivos

| Arquivo | Função |
| :--- | :--- |
| `index.html` | Estrutura semântica das 9 etapas do assistente (wizard), modais de calendário anual, registros salvos e envio via WhatsApp. |
| `styles.css` | Estilização responsiva, temas visuais em degradê por etapa, cartões interativos, layout de impressão/PDF e animações de transição. |
| `data.js` | Base de dados com os 52 domingos de 2027, feriados nacionais/municipais (SP), eventos projetados da PIBJI, temas bíblicos e links oficiais da CBB. |
| `app.js` | Motor de geração da grade curricular, escala automática de revezamento docente por aula, validação de datas, persistência local (`localStorage`), exportação `.json` e integração com WhatsApp. |
| `FUNCIONALIDADES.md` | Documentação completa de todas as funcionalidades do sistema. |
| `LEIA-ME.txt` | Guia rápido de abertura e uso offline no navegador. |

---

## Funcionalidades por Etapa (9 Etapas)

### Barra Superior (Primeiro Menu de Cabeçalho) & Barra de Etapas
* **Primeiro Menu de Cabeçalho:** Reúne os atalhos globais **Registros Salvos**, **Calendário PIBJI 2027**, **Grade 2027** (habilitado e clicável somente quando já houver um planejamento gerado ou cadastrado) e **Links Úteis** (acesso direto aos documentos da CBB e recursos bíblicos).
* **Segundo Menu de Cabeçalho (Etapas 1 a 7):** Guias sequenciais do assistente (*1. Boas-Vindas*, *2. Professor & Sala*, *3. Panorama 2027*, *4. Escopo & Perfil*, *5. Convenção & Eventos*, *6. Estratégia & Devocional* e *7. Temas & Lacunas*).

### Etapa 1 — Boas-Vindas
* **Apresentação institucional:** Tela dedicada exclusivamente às boas-vindas ao **Planejamento Curricular EBD da PIBJI!** para o ano letivo de 2027, destacando os pilares do planejamento (Calendário Integrado, Teoria & Vida Devocional e Equipe de Professores por Sala) e o botão **"Iniciar Planejamento Curricular"**.

### Etapa 2 — Cadastro do Professor, Função / Revezamento, Seleção da Sala & Equipe da Classe
* **Cadastro do professor responsável:** Solicita o nome completo do(a) professor(a) e vincula dinamicamente o contador e o modal de **Registros Salvos**.
* **Função e Regime de Revezamento na Sala:** Permite definir a atuação e a escala de revezamento do professor na classe:
  * *Titular Único (Todas as aulas)*
  * *Revezamento Semanal (1x1 — Alterna cada domingo)*
  * *Revezamento Quinzenal (2 aulas seguidas cada)*
  * *Revezamento Mensal (1 mês cada professor)*
  * *Revezamento por Trimestre / Bloco*
  * *Professor(a) Substituto(a) / Suplente*
  * *Professor(a) Auxiliar / Apoio*
* **Seleção da sala/classe:** Permite escolher a classe (*Classe de Adultos em Geral*, *Ministério 50+*, *Jovens e Universitários*, *Casais e Famílias*, *Novos Convertidos / Discipulado* ou *Toda a EBD*).
* **Cadastro dos demais professores na sala (se houver):** Formulário opcional para cadastrar os demais professores da mesma classe e suas respectivas funções de revezamento/apoio, distribuindo automaticamente as aulas entre os professores titulares da sala.
* **Modo demonstração:** Botão **"Carregar Exemplo Preenchido"** para testar rapidamente o fluxo completo.

### Etapa 3 — Panorama Geral do Calendário EBD 2027
* **Contadores automáticos em tempo real:**
  * **Total de Aulas no Ano:** Exibe os 52 domingos do calendário de 2027.
  * **Total de Aulas Disponíveis:** Calcula dinamicamente `52 domingos do ano − domingos marcados sem aula`.
* **Gestão rápida de Eventos Internos da PIBJI:** Permite visualizar, trocar a data do domingo ou excluir eventos internos projetados (Day Camp, Dia das Mães, EBF, Dia dos Pais, Congresso da Família, Aniversário de 46 anos da PIBJI, Programação de Natal).
* **Alerta de Domingos Próximos aos Feriados:** Lista os 10 domingos adjacentes a feriados nacionais/municipais com aviso de ajuste fino na Etapa 8.

### Etapa 4 — Escopo Temporal e Perfil Didático
* **Horizonte flexível:** Escolha entre **Planejamento Anual Completo (52 domingos)** ou **Planejamento por Período Específico** (1º, 2º, 3º ou 4º Trimestre, 1º ou 2º Semestre, ou intervalo personalizado de domingos).
* **Organização dos blocos:** Por Trimestres, por Semestres ou por Livros Bíblicos.
* **Profundidade pedagógica:** *Expositivo e Aprofundado*, *Equilibrado (Base Sólida + Prática)* ou *Panorâmico e Dinâmico*.
* **Continuidade de 2026:** Campo opcional para reservar as primeiras aulas de 2027 para concluir um livro ou série iniciada em 2026.

### Etapa 5 — Tela de Convenção & Eventos PIBJI
* **Confirmação de domingos próximos a feriados:** Permite definir individualmente se haverá aula normal da EBD (`Com Aula EBD`) ou recesso (`Sem Aula`).
* **Gerenciamento completo de eventos da igreja:** Inclusão de novos eventos, edição direta do título e troca de data entre domingos.
* **Inserção de temas próprios do professor:** Permite cadastrar assuntos específicos com referência bíblica e agendar para uma **data exata de domingo** ou alocar automaticamente em um trimestre.

### Etapa 6 — Estratégia Pedagógica (Teoria + Vida Devocional)
* **Controle de proporção da aula (50 minutos):** Controle deslizante interativo que equilibra o tempo entre *Exposição Bíblica & Contexto Histórico* e *Devocional, Oração & Aplicação Prática*.
* **Seleção e criação de práticas devocionais:** Checklist de dinâmicas semanais com formulário para **criar novas práticas personalizadas**.

### Etapa 7 — Radar de Temas Esquecidos e Eixos Trimestrais
* **Curadoria de lacunas bíblicas:** Sugere temas pouco explorados (Período Interbíblico, Profetas Menores, Saúde Emocional e Luto, Mordomia e Finanças, Discernimento Digital, Identidade Batista) e insere lições dedicadas automaticamente na grade.
* **Configuração dos 4 Trimestres:** Escolha independente dos eixos temáticos de cada trimestre ativo.

### Etapa 8 — Grade Curricular 2027: Professor por Aula, Validação, Exportação e WhatsApp
* **Coluna "Professor(a) da Aula" na grade:** Cada domingo exibe o professor escalado conforme o regime de revezamento configurado na Etapa 2, permitindo trocar o professor de qualquer aula individualmente (selecionando outro docente da sala ou digitando um convidado).
* **Validação automática de calendário:** Verifica e alerta caso existam datas truncadas/inválidas ou estudos coincidentes na mesma data antes de salvar.
* **Edição inline na grade:** Clique diretamente em qualquer data, título, texto bíblico ou foco devocional para editar, além de alternar o status de domingos próximos a feriados diretamente na tabela.
* **Envio do planejamento `.json` via WhatsApp:** Compartilhamento nativo no celular ou download automático + abertura do WhatsApp Web/Desktop com destinatário e mensagem prontos.
* **Impressão e PDF:** Layout otimizado para impressão (`window.print()`) incluindo a grade completa com os professores por domingo e o **Calendário Anual PIBJI 2027 de 12 meses**.

### Etapa 9 — Última Página: Links Úteis & Downloads Diretos da CBB
* **Download direto de documentos oficiais da Convenção Batista Brasileira (CBB):**
  * `compromisso-facilitador-1t2027.pdf` (Revista Compromisso Facilitador • 1º Trimestre 2027).
  * `MATRIZ CURRICULAR DA CBB.pdf` (Matriz Curricular Contínua de Educação Cristã da CBB).
* **Diretório de apoio ao professor:** Links rápidos para a página oficial da CBB e o catálogo da Convicção Editora (1T 2027).
