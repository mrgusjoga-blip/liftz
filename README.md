# Liftz — app de academia (PWA)

## Publicar no GitHub Pages
1. Crie um repositório público no GitHub e envie todos os arquivos desta pasta (exceto `.claude/`).
2. No repositório: **Settings → Pages → Source: Deploy from a branch → `main` / `(root)`** → Save.
3. Em ~1 minuto o app estará em `https://SEU-USUARIO.github.io/NOME-DO-REPO/`.

## Instalar no celular
- **Android (Chrome):** abra o link → menu ⋮ → *Instalar app* / *Adicionar à tela inicial*.
- **iPhone (Safari):** abra o link → botão Compartilhar → *Adicionar à Tela de Início*.

## Atualizar o app
Ao mudar qualquer arquivo, troque `liftz-v1` para `liftz-v2` (etc.) no topo do `sw.js`.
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
