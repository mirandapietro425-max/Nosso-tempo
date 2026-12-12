# Acesso privado e memória do Pestinha sem banco de dados

## Arquitetura implementada na branch

- `proxy.js` usa Vercel Routing Middleware para exigir uma sessão válida antes de entregar páginas HTML e arquivos privados, somente quando `PRIVATE_ACCESS_ENABLED=true`. A proteção fica desativada por padrão para não bloquear Production por acidente.
- `api/auth/login.js` valida dois usuários configurados no servidor e cria sessão assinada.
- O cookie é `HttpOnly`, `Secure` e `SameSite=Strict`; o segredo de assinatura nunca vai ao navegador.
- A tela de login oferece “Manter conectado neste navegador por 180 dias” (marcado por padrão). Isso conserva uma sessão autorizada no navegador até expirar ou a pessoa sair; não lê um ID físico do celular. Quem usar o mesmo navegador enquanto a sessão estiver válida também terá acesso. Desmarcando a opção, o token e o cookie expiram em até 7 dias (ou antes se o navegador limpar cookies ao fechar).
- `api/pestinha-memory.js` salva um arquivo JSON separado por usuário em um repositório GitHub privado.
- A memória é criptografada no servidor com AES-256-GCM antes de ser enviada ao GitHub.
- O cérebro e os arquivos estáticos do Pestinha continuam independentes do armazenamento remoto.

## Dependência do servidor

O projeto declara `@vercel/functions` e Node.js 22 no `package.json` para executar o Routing Middleware e as funções de autenticação.

## Configuração necessária na Vercel

Configure estas variáveis em **Project → Settings → Environment Variables** para Preview primeiro:

- `PRIVATE_ACCESS_ENABLED`: defina como `true` somente no Preview que será testado. Não habilite em Production antes de Pietro e Emily validarem individualmente o acesso.

- `SESSION_SECRET`: segredo aleatório com pelo menos 32 caracteres.
- `SITE_USERS_JSON`: array com exatamente os dois usuários autorizados, com `username`, `displayName`, `passwordHash` e `enabled`.
- `GITHUB_DATA_REPO`: repositório privado separado, no formato `proprietario/repositorio`.
- `GITHUB_DATA_TOKEN`: token Fine-grained restrito a esse repositório e com Contents: Read and write.
- `GITHUB_DATA_BRANCH`: branch de dados, normalmente `main`.
- `MEMORY_ENCRYPTION_KEY`: segredo aleatório independente para criptografia AES-256-GCM.

Não coloque segredos em arquivos do projeto, no navegador ou neste chat. Não use token pessoal com permissões amplas. O token deve ter acesso apenas ao repositório privado de dados.

### Gerar hash de senha

Com Node.js local:

```sh
node scripts/hash-password.mjs
```

Passe uma senha com pelo menos 12 caracteres como argumento. Gere um hash diferente para cada usuário e coloque os hashes no valor de `SITE_USERS_JSON` na Vercel. Não coloque senhas em texto puro nessa variável.

Exemplo estrutural (substitua os hashes):

```json
[
  {"username":"pietro","displayName":"Pietro","passwordHash":"scrypt$...","enabled":true},
  {"username":"emilly","displayName":"Emily","passwordHash":"scrypt$...","enabled":true}
]
```

### Repositório de memória

Crie um segundo repositório privado no GitHub, separado do código do site e não conectado à Vercel. Crie a branch configurada em `GITHUB_DATA_BRANCH`. Crie um token Fine-grained com acesso Contents: Read and write somente nesse repositório.

Cada pessoa terá seu próprio arquivo `data/pestinha-memory/{usuario}.json`. O conteúdo é criptografado antes da gravação. O histórico do GitHub preserva versões antigas, mas elas também contêm apenas o envelope criptografado.

## Rotas criadas

- `POST /api/auth/login`: autenticação.
- `POST /api/auth/logout`: encerra a sessão.
- `GET /api/auth/me`: consulta a sessão atual.
- `GET /api/pestinha-memory`: carrega a memória do usuário autenticado.
- `PUT /api/pestinha-memory`: atualiza a memória do usuário autenticado (máximo 512 KB).

Conflitos de gravação retornam HTTP 409 em vez de sobrescrever silenciosamente uma versão concorrente.

## Limitações e testes obrigatórios

- Esta solução não usa Supabase nem banco SQL.
- A autenticação ainda não está ativa no domínio de produção: faltam configurar as variáveis e testar o deployment Preview. Não habilite `PRIVATE_ACCESS_ENABLED=true` em Production antes de Pietro e Emily validarem o acesso individual.
- JS, CSS, fontes e o manifesto PWA continuam públicos porque não contêm dados pessoais. Com a proteção habilitada, páginas HTML, imagens, vídeos, áudios e demais arquivos privados passam pelo middleware e recebem `Cache-Control: private, no-store`. `/api/auth/me` continua acessível ao handler para responder JSON 401/200; APIs privadas sem sessão respondem JSON 401. O service worker não armazena páginas nem mídias privadas em cache/offline.
- O módulo `js/companion/companion.js` consulta a identidade autenticada e carrega a memória individual antes de sincronizar. Snapshots JSON são criptografados no servidor com AES-256-GCM e enviados ao repositório GitHub privado. O IndexedDB continua como cópia/fallback local; se a leitura remota falhar, o Pestinha segue localmente e não envia esse estado para sobrescrever o remoto até nova leitura remota bem-sucedida.
- O GitHub pode ficar indisponível ou limitar requisições; nesse caso, o Pestinha deve continuar usando seu conhecimento local e não pode perder a conversa atual.
- O repositório de dados deve ficar separado para evitar que cada gravação dispare build do site.
- Faça exportações periódicas do repositório e guarde a chave de criptografia fora do GitHub. Se a chave for perdida, as memórias criptografadas não poderão ser recuperadas.
- Teste em Preview: visitante anônimo, login válido, senha incorreta, logout, sessão curta e opção de lembrar por 180 dias, sessão expirada, acesso direto a `/index.html`, leitura/gravação isolada por usuário e GitHub indisponível.
- Só depois dos testes, configure as variáveis em Production. Não ativar proteção na produção antes de confirmar que as duas pessoas conseguem entrar.

## Segurança

As sessões são assinadas no servidor e o cookie não é acessível ao JavaScript. O middleware valida a assinatura antes de servir HTML. O endpoint de memória valida novamente a sessão, separa os arquivos por usuário e cifra os dados. Use HTTPS e mantenha o painel da Vercel e o repositório de dados com acesso restrito.

## Cinema em Dupla e convites do Pestinha

O Cinema em Dupla usa o mesmo repositório privado de dados, no arquivo `data/watchparty/state.json`. O endpoint `/api/watchparty` valida a sessão assinada e só aceita as contas `pietro` e `emilly`. O cliente consulta o estado a cada 2,5 segundos; convites, mensagens e reações ficam no servidor, não no IndexedDB local.

Para notificações mesmo com o site em segundo plano, configure Web Push:

1. Gere um par VAPID em ambiente local: `npx web-push generate-vapid-keys`.
2. Cadastre na Vercel, em Preview e Production, as variáveis `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY` e `VAPID_SUBJECT` (por exemplo, `mailto:seu-email-real`). Nunca coloque a chave privada no repositório ou no navegador.
3. Cada pessoa deve entrar no site no aparelho que usa e tocar no sino 🔔 do painel Cinema em Dupla para autorizar notificações nesse aparelho.
4. Em iPhone/iPad, notificações web push dependem de versão compatível do iOS e, em geral, do site estar instalado na Tela de Início. A permissão pode ser recusada pelo usuário.

O envio de convites do Pestinha aceita links válidos de vídeos do YouTube. O vídeo é incorporado pelo player oficial do YouTube; a reprodução, pausa e posição são sincronizadas por eventos do player e atualizações periódicas. Alguns vídeos desativam incorporação ou têm restrições regionais/etárias; nesses casos, use o link para abrir no YouTube. Filmes de serviços externos só podem ser sincronizados se o provedor permitir incorporação e controle pelo navegador.

A notificação push avisa que existe um convite; ao abrir o site, a pessoa ainda precisa aceitar o convite. Não inicia áudio ou câmera automaticamente. O painel antigo de câmera/microfone não constitui uma chamada WebRTC funcional; chamada de voz/vídeo e compartilhamento de tela são uma etapa separada e não devem ser anunciados como prontos.


**Importante sobre o repositório privado:** a API do GitHub precisa de uma branch inicial existente. Crie o repositório privado com um README (ou faça o primeiro commit manualmente) para estabelecer a branch `main`; um repositório totalmente vazio não permite gravar os arquivos via Contents API. Configure `GITHUB_DATA_BRANCH=main` se esse for o nome da branch.
