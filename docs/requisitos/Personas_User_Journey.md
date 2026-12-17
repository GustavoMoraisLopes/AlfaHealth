# Personas e percurso do aluno — A015

Estas personas ajudam a pensar no uso da plataforma, mas são apenas perfis de referência construídos a partir dos requisitos do projeto. Não foram feitas entrevistas com alunos ou encarregados de educação.

## Personas

**Aluno do 3.º ciclo ou do ensino secundário.** Quer encontrar um recurso de saúde, completar as atividades e perceber o que aprendeu. Precisa de saber se a conta está ativa, qual é o passo seguinte e onde consultar as notas e o certificado. A plataforma deve estar disponível em português ou inglês, conforme o idioma escolhido.

**Professor.** Usa a plataforma no contexto educativo e procura recursos de saúde que possa consultar com os alunos. Precisa de encontrar os conteúdos com facilidade e perceber que atividades fazem parte de cada recurso. O enunciado identifica o professor como utilizador da ALFAS, mas não especifica permissões ou tarefas próprias deste perfil; esta descrição deve ser confirmada no estudo UI/UX.

**Profissional de saúde.** Usa a ALFAS no contexto da literacia em saúde e precisa de consultar os recursos disponibilizados na plataforma. O enunciado não define se este perfil também cria ou gere conteúdos, por isso essa responsabilidade não é assumida nesta persona e deve ser esclarecida antes de orientar funcionalidades para ela.

O encarregado de educação participa no registo quando o aluno é menor, segundo a regra do projeto. Recebe por email o pedido de consentimento e usa o link enviado para o confirmar. A conta do aluno só é ativada depois dessa confirmação; é um interveniente no percurso, não uma das três personas pedidas para a A015.

## Percurso do aluno

O diagrama mostra o caminho desde o registo até à consulta do resultado. O pedido de consentimento parental só aparece no caso dos menores, conforme o requisito do projeto.

```mermaid
flowchart TD
    A([Começar]) --> B[Preencher os dados de registo]
    B --> C[Confirmar o email]
    C --> D{É menor segundo a regra do projeto?}
    D -- Não --> E[Conta ativada]
    D -- Sim --> F[Encarregado recebe o pedido por email]
    F --> G{Confirma dentro do prazo?}
    G -- Sim --> E
    G -- Não --> H[Conta e dados pessoais apagados]

    E --> I[Escolher um recurso]
    I --> J[Inscrever-se]
    J --> K[Responder ao diagnóstico]
    K --> L{Quer fazer a segunda tentativa?}
    L -- Sim, opcional --> M[Responder novamente ao diagnóstico]
    L -- Não --> N[Consultar os materiais]
    M --> N
    N --> O[Responder ao questionário final]
    O --> P[Consultar notas e comparação pré/pós no perfil]
    P --> Q{Nota final de pelo menos 85%?}
    Q -- Sim --> R[Receber badge e certificado]
    Q -- Não --> S[Consultar o resultado]
    R --> T([Fim])
    S --> T
```

O diagnóstico permite até duas tentativas, mas a comparação pré/pós usa a primeira tentativa submetida (com nota registada); uma tentativa abandonada não conta. O questionário final permite uma tentativa. O badge e o certificado são atribuídos quando a nota final é igual ou superior a 85%; abaixo desse valor, o aluno continua a poder consultar o resultado.

Se o consentimento parental for revogado depois da ativação, a conta fica bloqueada. Um novo consentimento nos 30 dias seguintes permite reativá-la; sem novo consentimento nesse prazo, a conta e os dados pessoais são apagados. Este caso não está no caminho principal do diagrama, que se foca no percurso até ao resultado.

## Referências

- Requisitos RF01–RF10 em [`requisitos-furps.md`](requisitos-furps.md).
- Registo e consentimento em [`../diagramas/UC_Registar_Utilizador.mermaid`](../diagramas/UC_Registar_Utilizador.mermaid).
- Regras de tentativas e certificado nas notas P2 e P4 do [MRD v1.1](../diagramas/modelos-dados.drawio).
- Regras de privacidade no [mapa RGPD](mapa-rgpd.md).

## Personas detalhadas (B002)

Estas personas são perfis de referência para orientar os requisitos e o design; Beatriz Sousa e Paulo Vieira correspondem aos utilizadores incluídos nos dados de exemplo (`database/seed.sql`). Os objetivos e frustrações abaixo são hipóteses de desenho, não resultados de entrevistas.

### Beatriz Sousa — aluna

- **Quem é:** tem 16 anos, frequenta o 10.º ano e usa sobretudo o telemóvel. É uma das alunas com conta ativa no seed.
- **Objetivos:** aprender sobre temas de saúde com conteúdos curtos e claros; perceber se está a melhorar entre o diagnóstico e a avaliação final; consultar o resultado e obter o certificado quando atinge a nota necessária.
- **Frustrações:** perde-se quando não é claro qual é o próximo passo; sente que um resultado isolado não lhe diz o que aprendeu; não quer repetir informação ou preencher formulários longos num ecrã pequeno.
- **Cenário:** no telemóvel, Beatriz explora os recursos, abre “Gerir a ansiedade nos testes” e inscreve-se. Responde ao diagnóstico, consulta os materiais e completa a avaliação final. Depois compara os resultados no seu percurso e, tendo alcançado pelo menos 85%, consulta o badge e o certificado no perfil.
- **Ligação ao design e às US:** a necessidade de encontrar rapidamente um tema relevante é atendida pelo ecrã 09, que lista os recursos, e pelo 10, onde pode confirmar o conteúdo antes de se inscrever. Como usa sobretudo o telemóvel e se pode perder sem saber o passo seguinte, os ecrãs 11–13 devem tornar visível a sequência diagnóstico → materiais → avaliação final. No fim, o ecrã 14 responde à dúvida “aprendi?” ao comparar os resultados pré e pós; os ecrãs 15–16 permitem retomar o percurso e consultar o perfil, e o 17 dá acesso ao certificado quando a nota final cumpre o requisito. Assim, cada etapa do cenário tem um ecrã associado e concretiza RF03–RF10.

### Paulo Vieira — gestor de conteúdos

- **Quem é:** tem 36 anos e gere conteúdos na plataforma; no contexto do projeto, pode ser um técnico de saúde escolar. É a conta de Manager no seed (`manager@alfas.test`).
- **Objetivos:** publicar e atualizar recursos e questionários sem inconsistências; acompanhar se os alunos estão a aprender; identificar perguntas difíceis e decidir que conteúdos precisam de melhoria.
- **Frustrações:** é difícil manter recursos e questionários alinhados quando estão em ecrãs separados; totais sem detalhe por pergunta não explicam onde os alunos têm dificuldade; não quer publicar um recurso incompleto por engano.
- **Cenário:** Paulo prepara um recurso sobre ansiedade, revê o conteúdo e as perguntas no editor e publica-o quando está pronto. Depois de os alunos responderem, abre as estatísticas para acompanhar os resultados gerais e o ganho de aprendizagem. Quer perceber que pergunta está a causar mais erros; consulta a análise por pergunta disponibilizada pela B022 e usa esse resultado para decidir se deve reformular a pergunta ou melhorar o material associado. Como essa análise ainda não aparece no mockup, regista a necessidade de a consultar fora do ecrã até estar integrada no backoffice.
- **Ligação ao design e às US:** Paulo começa no ecrã 31 para criar ou atualizar o recurso e passa ao 32 para rever as perguntas antes de publicar; esta sequência apoia a revisão do conteúdo e do questionário antes de os alunos os usarem. No ecrã 33, hoje consegue consultar médias, ganho por recurso e por ano, além de exportar os dados em CSV. Quando precisa de localizar uma pergunta difícil, a B022 (`/api/stats/questions`) fornece a análise por pergunta e indica quais estão a ter mais respostas erradas. Essa capacidade ainda não está representada no ecrã 33: falta apresentar ali os resultados da API, por exemplo num bloco “Perguntas a rever” com percentagem de acerto e classificação fácil/difícil. O ecrã 30 dá uma visão geral e o 35 permite escolher os destaques da semana. A ligação explicita o que o design já apoia e a melhoria de interface necessária para a B022 ser útil no fluxo de gestão (RF12, RF13 e RF17).
