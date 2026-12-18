# JARVIS

Seu app pessoal para organizar a rotina: atividades, agenda, relatório semanal e um assistente que responde perguntas sobre o seu dia. Tudo com visual de vidro (glassmorphism), 100% gratuito, e os dados ficam só no seu celular.

## O que ele faz

- **Login** com usuário e senha. A senha fica guardada com hash (PBKDF2). Cada conta tem os próprios dados, salvos só no aparelho.
- **Hoje**: anel com o progresso do dia, a semana em miniatura, dias seguidos ("streak") e a lista de atividades. Atividade de 1 vez você marca com ✓; atividade com meta (ex.: 8 copos de água) você vai somando com +. A meta também pode ser de **tempo** (ex.: estudar matemática 2h por dia): no + você escolhe quanto tempo fez, e passar da meta dá pontos extras (fez 3h com meta de 2h = 1,5x o XP, até 3x).
- **Tempo desde o último**: cartões que mostram há quanto tempo você não faz algo (💩 banheiro, 💧 água…), e ficam vermelhos quando passa do limite definido.
- **Navegação**: abas Hoje, Notas, JARVIS, Finanças e Progresso (Nível, Loja e Relatório). Rotinas e Agenda abrem por botões na tela Hoje.
- **Agenda** (botão de calendário no topo da tela Hoje): calendário mensal. A cor de cada dia mostra quanto você cumpriu. Tocando num dia passado você ainda pode marcar o que esqueceu.
- **Rotinas**: crie e edite atividades com ícone (emoji) e cor do seu jeito, agenda (todo dia, dias da semana, uma vez ou livre), horário, meta por dia, lembrete e alerta de "X horas sem fazer". Já vem com modelos prontos (banheiro, água, refeições, estudos, treino, trabalho, remédio, sono, leitura, meditação).
- **Finanças** (painel estilo gateway): saldo (começa em R$ 0 e você ajusta para o valor atual), entradas e saídas, faturamento de hoje, 7 dias e mês, gráfico de faturamento por dia, gráfico de linha da **evolução do saldo** (sobe quando entra, desce quando sai), **previsto para entrar** (ex.: "vou vender um site, acima de R$ 1.000"; quando o dinheiro cair, toque em Recebi), meta com prazo opcional (mostrada em %, em "R$ X de R$ Y" ou nos dois) e botão de olho para esconder os valores. Ao registrar uma entrada aparece uma comemoração e chega uma notificação estilo "💸 Venda aprovada!" com frase motivacional e o progresso da meta. Também há uma frase motivacional diária ou semanal, no dia e horário que você escolher, com frases que você mesmo edita.
- **Histórico do mês** (toque no cartão "Tempo desde o último" → Ver histórico do mês): calendário com quantas vezes você registrou em cada dia, total do mês, média por dia, dias sem registro, maior intervalo e os horários dia a dia. O botão "Enviar resumo" manda tudo em texto (WhatsApp, e-mail), bom para mostrar ao médico.
- **Vários horários por atividade**: ex.: remédio de 8 em 8 horas (06:20, 14:20, 22:20), com lembrete em cada horário.
- **Notas**: blocos de notas com seções, tarefas com quadradinho, texto livre e notas de prova (nota que preciso, que tirei e que quero tirar). Ex.: "Simulado" com Matemática (Estatística, Progressão aritmética…) e Biologia. Barra de progresso, nota fixada no topo e lembrete no dia.
- **Pontos, nível e lojinha**: cada atividade tem um tipo (Cuidados +5, Saúde +15, Estudo +20, Trabalho +25, Dinheiro +20 por entrada, Casa/Lazer/Outro +10, noite de sono no ideal +15). Os quadradinhos das notas valem metade do tipo, com bônus ao completar tudo ou passar numa prova. Você sobe de nível e troca os pontos por recompensas que você mesmo cria (ex.: comprar um jogo, sorvete, dia livre). Todos os valores são editáveis.
- **Missões do dia**: todo dia o JARVIS sorteia 3 missões (ex.: "marque 3 coisas na hora", "registre algo antes do meio-dia", "complete 80% da rotina", "anote uma entrada ou saída", "feche o dia"). Cada uma vale de +10 a +30 XP, e fazer as 3 dá +30 de bônus. Sempre há pelo menos uma missão que premia marcar as coisas **na hora** (até 45 min depois), e não só à noite.
- **Conquistas**: 26 medalhas de bronze (+30 XP), prata (+75) e ouro (+200), como Primeiro passo, Na hora certa, Semana de fogo (7 dias seguidos), Dia perfeito, Mestre do sono, Meta batida e Nível 10. Ao desbloquear aparece um aviso no topo da tela. Também há ligas (Bronze, Prata, Ouro e Diamante) pelo nível.
- **Fechar o dia**: em uma tela só você marca tudo o que fez no dia (com + e −), escolhe quando fez (horário da rotina, manhã, tarde, noite ou agora) para o horário ficar certo, diz como foi o dia (😫 😕 😐 🙂 🤩) e escreve um comentário opcional. Vale +15 XP. O humor dos últimos 14 dias aparece em Progresso. Dá para ligar um lembrete "Hora de fechar o dia" no horário que quiser.
- **Missões personalizadas**: no lápis do cartão de missões você cria as suas próprias (ex.: "Ler 10 páginas", com o XP que quiser), escolhe quais missões automáticas podem aparecer e quantas sortear por dia (0 a 3).
- **Metas** (Progresso → Metas), tudo escrito por você:
  - **Desafios**: "1 vez por dia" (ex.: 7 dias sem doce) ou "somar quantidade" (ex.: ler 100 páginas), com prazo opcional e o XP que você escolher.
  - **Hábitos para largar**: contador de "há quanto tempo estou sem", recorde, motivo, botão "Tive uma recaída" e XP a cada marco (1 dia, 3 dias, 1 semana… 1 ano).
  - **Metas grandes**: objetivo de longo prazo dividido em etapas, XP por etapa e bônus no fim; pode aparecer na tela Hoje com a próxima etapa.
- **Descobertas**: o JARVIS cruza seus dados e mostra padrões (ex.: humor e rotina depois de dormir 7h ou mais, melhor e pior dia da semana, ponto forte e o que fica para trás, dia em que mais gasta, horário de dormir irregular).
- **Retrospectiva do mês**: rotina média, dias perfeitos, registros, sono e nota do sono, dinheiro, humor, desafios e recordes, com botão para compartilhar. Nos primeiros dias do mês aparece um aviso na tela Hoje.
- **Nota do sono** (0 a 100): junta quantidade perto da meta, dormir no horário de sempre e como acordou.
- **Botão "✅ Feito" nas notificações**: no lembrete de uma rotina, toque em Feito e ela já fica registrada.
- **Categorias de gastos com limite**: crie as suas categorias (com sugestões opcionais), escolha uma ao registrar a saída e veja "Para onde foi o dinheiro" no mês. Com limite mensal, o JARVIS avisa ao chegar em 80% e ao passar.
- **Relatório semanal**: "8 de 10 concluídas", nota (Excelente / Muito bom / Regular / Precisa melhorar), comparação com a semana anterior, gráfico por dia, desempenho por atividade e dicas do que melhorar.
- **Assistente JARVIS**: pergunte "o que eu tenho hoje?", "quanto falta para terminar a água?", "quanto tempo estou sem ir ao banheiro?", "como está meu desempenho?", "o que devo melhorar?", "quanto eu dormi?". Ele também registra coisas quando você escreve "bebi água" ou "fui ao banheiro". Funciona **offline e de graça**.
  - **Conversa inteligente (opcional)**: em **Ajustes**, ative a IA do **Claude** com a sua chave de API ([console.anthropic.com](https://console.anthropic.com)). Aí o JARVIS conversa sobre qualquer assunto, no estilo do JARVIS do Homem de Ferro, conhece seus dados e **faz coisas no app** quando você pede (registrar atividade, dinheiro, tarefas de nota, sono, criar rotina). A Anthropic cobra por uso; o Haiku 5.5 é o modelo mais barato.
  - **Modo básico (grátis e offline)**: entende dezenas de tipos de mensagem com respostas variadas: cumprimentos, como você está, planos, conquistas, desânimo, ansiedade, cansaço, fome, tédio, "o que eu faço agora?", resumo do dia, anotações, lembretes, tempo de estudo ("estudei 1h30 de matemática"), contas, horas e data, piadas, curiosidades, conselhos, dicas de estudo/dinheiro/saúde e frases do Homem de Ferro. O botão **💡 Ideias** tem **⚡ Ações rápidas** com caixinhas (Recebi dinheiro, Gastei dinheiro, Vou vender/vou receber, Criar lembrete — ex.: "Ligar para alguém", você digita o nome e escolhe hoje/amanhã e o horário —, Anotar, Registrar o que eu fiz e Esqueci de marcar o sono) e dezenas de perguntas prontas. Em mensagens sobre crise emocional, indica o CVV (188).
  - **Voz**: toque no 🎤 para falar com o JARVIS. Quando você fala, ele responde falando (voz do próprio celular); o botão 🔊 deixa as respostas sempre em voz alta.
- **Sono**: toque em "Vou dormir" ao deitar e "Acordei" ao levantar. Esqueceu de marcar? Use "Esqueci de marcar: lançar noite" ou "Ajustar horários" e escolha o dia, a hora que dormiu e a que acordou. Se o "Acordei" der um sono impossível (ex.: 21 horas), o app pede para ajustar em vez de salvar. Toque numa noite do histórico para corrigir. O JARVIS diz se a quantidade foi boa ou ruim (o recomendado para adultos é de 7 a 9 horas), pergunta como você acordou e mostra a semana: média, noites no ideal, quanto faltou para a sua meta, horário médio de dormir e acordar, e dicas.
- **Notificações sob controle** (no app Android): lembrete no horário de cada rotina, alerta de "X horas sem fazer" e lembrete de hora de dormir. Em **Ajustes → Notificações** você liga e desliga cada uma separadamente. O **modo discreto** faz a notificação mostrar só "JARVIS: você tem um lembrete", sem dizer qual atividade é. O alerta do banheiro já vem **desligado** (aparece só dentro do app).
- **Demonstração**: na tela de login, "Ver demonstração" abre uma conta de exemplo já preenchida para você explorar.
- **Aparência** (Ajustes → Aparência), com prévia na hora: 9 papéis de parede (inclui Preto AMOLED, que economiza bateria), 7 fontes (Apple estilo iPhone, Inter, Manrope, Outfit, Nunito, Grotesk ou a do celular), 9 cores de destaque, cartões de vidro, vidro forte ou sólidos, cantos redondos, padrão ou retos, tamanho do texto e "menos animações".
- **Ajustes**: aparência, notificações, meta e horário de sono, lembrete de fechar o dia, backup (exportar/importar), trocar senha, sair e excluir conta.

## Como instalar no celular (Android), de graça

O APK é gerado automaticamente pelo **GitHub Actions** sempre que há um commit novo no repositório.

1. No GitHub, abra o repositório e vá em **Releases** (lado direito da página), ou na aba **Actions** → "Gerar APK do JARVIS" → abra a execução mais recente → **Artifacts**.
2. Pelo celular, baixe o arquivo **`JARVIS.apk`**.
3. Toque no arquivo. Se o Android pedir, permita "instalar apps desta fonte" (Chrome ou Arquivos).
4. Pronto: o ícone do **JARVIS** aparece na tela inicial. Na primeira vez que abrir, aceite as notificações para receber os lembretes.

> **Para atualizar**: baixe o APK novo e instale por cima. Todos os APKs são assinados com a mesma chave (`android/app/jarvis.keystore`), então os seus dados continuam salvos. **Não desinstale** o app antes de atualizar, porque desinstalar apaga os dados. Antes de trocar de celular, use **Ajustes → Backup → Exportar**.

### Alternativa: usar pelo navegador (PWA)

Em **Settings → Pages**, escolha *Source: GitHub Actions* e rode o workflow **"Publicar versão web"** na aba Actions. Abra o link gerado no Chrome do celular e toque em **⋮ → Adicionar à tela inicial**.

## Para desenvolvedores

```bash
npm install
npm run dev            # abre em http://localhost:5173
npm run build          # gera a versão web em dist/
npm run icons:android  # regera ícones e splash a partir de assets/logo-source.webp
npm run android:sync   # build + copia para o projeto Android (android/)
```

Para gerar o APK localmente você precisa do Android Studio/SDK: `cd android && ./gradlew assembleRelease`.

Estrutura:

- `src/screens`: telas (Login, Hoje, Agenda, Rotinas, Relatório, Assistente, Ajustes)
- `src/components`: anel de progresso, cartão de atividade, editor, painel
- `src/lib`: dados e login (`storage.ts`, `auth.ts`), cálculos e dicas (`stats.ts`), assistente local (`assistant.ts`), integração opcional com o Claude (`claude.ts`) e lembretes (`notify.ts`)
- `android/`: projeto Android (Capacitor)
- `.github/workflows/android.yml`: gera o APK de graça a cada commit
