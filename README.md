# Liftz — o Duolingo da academia (PWA)

## Publicar no GitHub Pages
1. Crie um repositório público no GitHub e envie todos os arquivos desta pasta (exceto `.claude/`).
2. No repositório: **Settings → Pages → Source: Deploy from a branch → `main` / `(root)`** → Save.
3. Em ~1 minuto o app estará em `https://SEU-USUARIO.github.io/NOME-DO-REPO/`.

## Instalar no celular
- **Android (Chrome):** abra o link → menu ⋮ → *Instalar app* / *Adicionar à tela inicial*.
- **iPhone (Safari):** abra o link → botão Compartilhar → *Adicionar à Tela de Início*.

## Atualizar o app
Ao mudar qualquer arquivo, troque `liftz-v2` para `liftz-v3` (etc.) no topo do `sw.js`.
O celular baixa a versão nova em segundo plano e a usa na próxima abertura.

## Dados
- Tudo fica no `localStorage` do aparelho; nada vai para servidor.
- Perfil → **Exportar** gera um `.json` de backup; **Importar** restaura.
- Modo admin (usuário `ADMIN1`, senha `6767`) usa outro espaço de armazenamento e nunca toca nos dados reais.
  O login é só um interruptor de modo de teste — fica visível no código, não é proteção de verdade.

## Regras de rank
Pontos de cada músculo = 50% força + 50% medidas (cada critério de 0 a 150):
- **Força:** média, entre os exercícios do músculo, do % de aumento da melhor carga em relação ao 1º registro
  (1 pt por %). Exercício sem carga compara repetições.
- **Medidas:** % de aumento da medida ligada (5 pts por %). Abdômen usa a *redução* da cintura.

| Rank | Pontos |
|---|---|
| Ferro | 0 |
| Bronze | 10 |
| Prata | 22 |
| Ouro | 36 |
| Platina | 52 |
| Diamante | 70 |
| Mestre | 90 |

Os limites ficam em `RANKS`, `F_SCALE` e `M_SCALE` no `app.js`.

## Tubão (mascote)
- As expressões ficam em `mascote/tubao-feliz|orgulhoso|provocador|decepcionado|bravo`.
  O app tenta `.svg`, depois `.png`, depois `.webp` — é só substituir o arquivo mantendo o nome.
  (As artes atuais são provisórias, recortadas do PDF.)
- As falas ficam em `frases-tubao.json`, uma lista por situação. O app sorteia uma.
  Marcadores: `{musculo}`, `{rank}`, `{nivel}`, `{semanas}`, `{faltam}`, `{dias}`, `{conquista}`.

## Jogo
- Sequência semanal: bateu a meta (2 a 6 dias) → +1 semana. A cada 4 semanas completas ganha
  1 escudo (máx. 2), usado sozinho numa semana falhada.
- XP: treino do dia 50 · série 5 (até 10 por registro) · recorde 120 · medidas 40 (só peso 15) ·
  semana completa 150 + 25 por semana de sequência · conquista 75. Bônus de sequência +10%/semana (até +100%).
- Valores em `XP`, curva em `levelReq` e conquistas em `ACH`, no topo do `app.js`.

## Estrutura dos dados (v2)
`{ version, user:{id}, profile:{goal, weeklyGoal, baseline, targetWeight}, workouts, bodylogs,
overrides, game:{xp, xpLog[], weeks{}, streak, shields, achievements{}}, meta }`
- Dados da v1 são migrados sozinhos ao abrir (XP retroativo) e uma cópia da versão antiga fica em
  `liftz:data:real:backup-v1` no localStorage.
- Pensado para a fase 2: `user.id` estável, `xpLog` com a semana de cada ganho (XP semanal para ligas),
  histórico de semanas e conquistas com data.
