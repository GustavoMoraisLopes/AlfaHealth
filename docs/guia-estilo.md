# Guia de estilo — ALFAS

Este guia define a base visual da aplicação React. Os valores seguem a identidade do mockup em [`mockups/ALFAS-figma-mockup.svg`](mockups/ALFAS-figma-mockup.svg) e estão disponíveis como variáveis CSS em `frontend/src/styles.css`.

## Identidade visual

A interface deve transmitir confiança, cuidado e crescimento. Usar composição arejada, fundos claros e verde escuro como cor de ação; reservar o verde lima para realces e o fundo verde profundo para secções de destaque. Evitar cores saturadas ou decoração que concorra com o conteúdo.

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

Manter contraste mínimo de 4,5:1 para texto normal. Os números dos cartões usam `#52635a` sobre `#fffefa` (6,32:1). O verde lima deve ser usado como realce, não como cor de texto corrido em fundos claros.

## Tipografia

- Família: `system-ui`, com fallback para `-apple-system`, `BlinkMacSystemFont`, `Segoe UI` e sans-serif; usar a fonte nativa do dispositivo e não depender de fontes instaladas apenas num sistema operativo.
- Títulos: peso 600–700, espaçamento de letras ligeiramente apertado e entrelinha curta.
- Texto corrido: 16 px, peso normal e entrelinha entre 1.6 e 1.8; texto de apoio nunca abaixo de 14 px.
- Etiquetas e eyebrow: mínimo de 12 px, negrito, maiúsculas e espaçamento de letras entre 0.8 e 1.2 px. Não usar texto informativo abaixo de 12 px.
- Escalar títulos com `clamp()` para manter legibilidade em ecrãs pequenos.

## Espaçamento e forma

- Largura máxima do conteúdo: `1248px`; manter margens laterais fluidas e consistentes.
- Usar uma escala de espaçamento baseada em múltiplos de 4/8 px.
- Cartões e botões têm cantos discretos (4 px); a marca pode usar cantos mais arredondados.
- Separar secções com espaço generoso e linhas finas em `--color-border`.
- Não depender apenas da cor para comunicar estado ou interação.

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

## Acessibilidade e responsividade

- Usar landmarks HTML (`header`, `nav`, `main`, `section` e `footer`) e uma hierarquia de títulos sem saltos.
- Todos os controlos devem ser utilizáveis por teclado e apresentar `:focus-visible`; erros de campo devem ser anunciados por tecnologias de apoio através de `aria-describedby`.
- Incluir texto alternativo para imagens informativas; esconder decoração visual das tecnologias de apoio.
- Manter texto legível e alvos de interação confortáveis em dispositivos móveis.
- Reorganizar grelhas para uma coluna em ecrãs estreitos e respeitar `prefers-reduced-motion`.
- Definir o idioma da página e de conteúdos traduzidos com o atributo `lang`.

## Aplicação dos estilos

Os tokens, componentes e breakpoints desta página estão definidos em `frontend/src/styles.css`. Novos ecrãs devem reutilizar estes valores e padrões em vez de introduzir cores, espaçamentos ou comportamentos divergentes.
