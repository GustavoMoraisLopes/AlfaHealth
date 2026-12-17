# Guia de estilo — ALFAS

Este guia define a base visual da aplicação React. Os valores estão disponíveis como variáveis CSS em `frontend/src/styles.css`.

Na Sprint B a identidade foi revista: novo logótipo, letra Nunito, e cor e ícone próprios para cada área de saúde. Os mockups finais, em [mockups/ALFAS-mockups-todos.svg](mockups/ALFAS-mockups-todos.svg), já seguem este guia; cada ecrã está também em separado na pasta mockups/Mockups Separados/.

## Identidade visual

A interface deve transmitir confiança, cuidado e crescimento. Usar composição arejada, fundos claros e verde escuro como cor de ação; reservar o verde lima para realces e o fundo verde profundo para secções de destaque. Evitar cores saturadas ou decoração que concorra com o conteúdo.

## Logótipo

- **Símbolo:** um livro aberto com um coração que nasce das páginas, ou seja, aprender (literacia) sobre saúde.
- **Ficheiros:** `frontend/src/assets/alfas-logo.svg` (símbolo completo) e `frontend/public/favicon.svg` (versão simplificada, com o coração cheio, para tamanhos até 32 px).
- **Com o nome:** o símbolo vai à esquerda da palavra "ALFAS", escrita em Nunito 800, em maiúsculas e com espaçamento de letras entre 1.8 e 4 px.
- **Tamanho mínimo:** 24 px. Abaixo de 32 px usar o favicon.
- **Espaço livre:** à volta do símbolo, pelo menos 1/4 da sua largura.
- **Não fazer:** deformar, rodar, mudar as cores ou pôr sombras no símbolo. Sobre o verde-escuro usar o contorno lima subtil do selo da secção "Sobre".

## Cores

| Token CSS | Valor | Utilização |
|---|---|---|
| `--color-ink` | `#172f2b` | Títulos e texto principal |
| `--color-green` | `#245c4b` | Links, botões primários e marca |
| `--color-green-dark` | `#193f35` | Fundos de destaque e rodapé |
| `--color-lime` | `#d6ed83` | Realces sobre fundos escuros |
| `--color-muted` | `#64736d` | Texto secundário |
| `--color-step-number` | `#52635a` | Números dos cartões |
| `--color-error` | `#a61b1b` | Erros e estados de erro |
| `--color-error-surface` | `#fff0ef` | Fundo de mensagens de erro |
| `--color-surface` | `#f6f7f2` | Fundo principal |
| `--color-paper` | `#fffefa` | Cartões e superfícies elevadas |
| `--color-border` | `#dce2d8` | Contornos e separadores |

### Áreas de saúde

Cada área de saúde tem uma cor para texto e ícones e um fundo suave. Servem só para identificar a área (etiquetas, ícones e imagens dos cartões); botões e ações continuam verdes.

| Token CSS | Valor | Utilização |
|---|---|---|
| `--color-area-mental` | `#5b4799` | Saúde Mental: texto e ícones |
| `--color-area-mental-soft` | `#ece8f7` | Saúde Mental: fundos |
| `--color-area-food` | `#9c4616` | Alimentação Saudável: texto e ícones |
| `--color-area-food-soft` | `#fbe9da` | Alimentação Saudável: fundos |
| `--color-area-sleep` | `#2b5788` | Sono: texto e ícones |
| `--color-area-sleep-soft` | `#e2ebf6` | Sono: fundos |

Contraste da cor da área sobre o fundo suave: 6,22:1 (Saúde Mental), 5,38:1 (Alimentação Saudável) e 6,18:1 (Sono). Sobre `--color-paper` e com texto branco sobre a cor da área, o contraste é de pelo menos 6,3:1. A cor nunca aparece sozinha: vai sempre com o nome ou o ícone da área.

Manter contraste mínimo de 4,5:1 para texto normal. Os números dos cartões usam `#52635a` sobre `#fffefa` (6,32:1). O verde lima deve ser usado como realce, não como cor de texto corrido em fundos claros.

## Tipografia

- Família: **Nunito** (variável, pesos 200–1000), na variável `--font-sans`, com fallback para `system-ui`, `-apple-system`, `Segoe UI` e sans-serif. O ficheiro está no projeto, em `frontend/src/assets/fonts/` (licença SIL OFL 1.1, em `OFL-Nunito.txt`), por isso o site não depende da internet para a mostrar.
- Títulos grandes (hero, títulos das páginas e secção "Sobre"): peso 800 e espaçamento de letras -0.025em.
- Títulos de secção: peso 700–800 e -0.02em. Títulos de cartões: peso 700 e -0.01em. Entrelinha curta. A Nunito é redonda: espaçamentos mais apertados do que estes fazem as letras tocar-se.
- Texto corrido: 16 px, peso normal e entrelinha entre 1.6 e 1.8; texto de apoio nunca abaixo de 14 px.
- Etiquetas e eyebrow: mínimo de 12 px, negrito, maiúsculas e espaçamento de letras entre 0.8 e 1.2 px. Não usar texto informativo abaixo de 12 px.
- Escalar títulos com `clamp()` para manter legibilidade em ecrãs pequenos.

## Espaçamento e forma

- Largura máxima do conteúdo: `1248px`; manter margens laterais fluidas e consistentes.
- Usar uma escala de espaçamento baseada em múltiplos de 4/8 px.
- Cartões e botões têm cantos discretos (4 px). O cartão e o painel do registo usam 8 px, as etiquetas são totalmente arredondadas e o símbolo da marca tem cantos de cerca de 22% do seu tamanho.
- Separar secções com espaço generoso e linhas finas em `--color-border`.
- Não depender apenas da cor para comunicar estado ou interação.

## Ícones, ilustração e movimento

- **Ícones:** de linha, numa grelha de 24 px, com traço de 1.8 e pontas arredondadas, na cor `currentColor`. São desenhados no código, sem bibliotecas nem imagens de terceiros. Não usar caracteres de texto (↗, ◎, ♡, +) como ícones.
- **Ícones das áreas:** em `frontend/src/components/AreaIcon.jsx`. Cérebro para Saúde Mental, maçã para Alimentação Saudável, lua com estrelas para Sono, e coração para áreas sem ícone próprio. `areaClass(area)` aplica as variáveis `--area-ink` e `--area-soft` da área.
- **Ilustração:** feita com elementos da marca (círculos concêntricos, o símbolo, etiquetas e bolhas das áreas). É decorativa, por isso leva `aria-hidden="true"`.
- **Movimento:** só uma flutuação suave (6 s, 8 px) nas etiquetas do hero e nas bolhas do registo, desligada com `prefers-reduced-motion`. No hover, os elementos clicáveis mudam com transições curtas (120–200 ms); cartões que não são clicáveis não se animam.

## Componentes

- **Botão primário:** fundo `--color-green`, texto branco, rótulo curto e ação clara. Hover escurece o fundo sem alterar a dimensão.
- **Botão desativado:** usar o atributo HTML `disabled`; apresentar fundo neutro, texto legível e cursor de indisponibilidade. Não depender apenas de opacidade para indicar o estado.
- **Botão em erro:** usar a variante `.button--error` com `--color-error` e texto branco. A mensagem deve explicar o problema e o próximo passo; o botão não substitui a mensagem.
- **Campo de formulário:** agrupar cada controlo e etiqueta em `.form-field`; usar `.form-field__control` com pelo menos 48 px de altura e texto de 16 px para evitar zoom automático em dispositivos móveis.
- **Campo inválido:** marcar o controlo com `aria-invalid="true"` e apresentar `.form-field__error` ligado ao campo com `aria-describedby`. A mensagem deve identificar o erro em texto, sem depender apenas da cor.
- **Mensagem de erro:** usar `.form-message` para erros gerais do formulário; manter contraste forte, texto claro e instruções para corrigir o problema.
- **Navegação:** links de texto simples, com destinos reconhecíveis e estados de foco visíveis.
- **Cartões:** superfície clara, contorno subtil, título descritivo e texto de apoio conciso.
- **Eyebrow:** etiqueta opcional de contexto acima de um título, acompanhada por um ponto decorativo.
- **Destaque:** fundo `--color-green-dark`, texto branco e realces `--color-lime`.
- **Etiqueta de área (`.area-chip`):** fundo `--area-soft`, texto e ícone `--area-ink`, 12 px e negrito; mostra sempre o nome da área.
- **Cartão de recurso ou notícia:** imagem de topo com o fundo suave da área e o ícone da área num círculo da sua cor.
- **Rodapé:** marca com uma frase, colunas de links (Explorar, A ALFAS, Áreas de saúde) e uma linha final com os direitos e "Voltar ao topo". Passa a duas colunas até 900 px e a uma até 420 px.
- **Registo:** a partir de 961 px de largura, um painel verde-escuro à esquerda do formulário com o símbolo, as áreas e três vantagens. Em ecrãs mais estreitos fica escondido, para o formulário aparecer primeiro.

## Acessibilidade e responsividade

- Usar landmarks HTML (`header`, `nav`, `main`, `section` e `footer`) e uma hierarquia de títulos sem saltos.
- Todos os controlos devem ser utilizáveis por teclado e apresentar `:focus-visible`; erros de campo devem ser anunciados por tecnologias de apoio através de `aria-describedby`.
- Incluir texto alternativo para imagens informativas; esconder decoração visual das tecnologias de apoio.
- Manter texto legível e alvos de interação confortáveis em dispositivos móveis.
- Reorganizar grelhas para uma coluna em ecrãs estreitos e respeitar `prefers-reduced-motion`.
- Definir o idioma da página e de conteúdos traduzidos com o atributo `lang`.

## Aplicação dos estilos

Os tokens, componentes e breakpoints desta página estão definidos em `frontend/src/styles.css`, `frontend/src/pages/PublicPages.css` e `frontend/src/pages/RegisterPage.css`; os ícones das áreas estão em `frontend/src/components/AreaIcon.jsx`. Novos ecrãs devem reutilizar estes valores e padrões em vez de introduzir cores, espaçamentos ou comportamentos divergentes.
