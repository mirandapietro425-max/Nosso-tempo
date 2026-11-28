# Acesso privado e memória do Pestinha sem banco de dados

## Arquitetura implementada na branch

- `proxy.js` usa Vercel Routing Middleware para exigir uma sessão válida antes de entregar páginas HTML.
- `api/auth/login.js` valida dois usuários configurados no servidor e cria sessão assinada.
- O cookie é `HttpOnly`, `Secure` e `SameSite=Strict`; o segredo de assinatura nunca vai ao navegador.
- `api/pestinha-memory.js` salva um arquivo JSON separado por usuário em um repositório GitHub privado.
- A memória é criptografada no servidor com AES-256-GCM antes de ser enviada ao GitHub.
- O cérebro e os arquivos estáticos do Pestinha continuam independentes do armazenamento remoto.

## Dependência do servidor

O projeto declara `@vercel/functions` e Node.js 22 no `package.json` para executar o Routing Middleware e as funções de autenticação.

## Configuração necessária na Vercel

Configure estas variáveis em **Project → Settings → Environment Variables** para Preview primeiro:

- `SESSION_SECRET`: segredo aleatório com pelo menos 32 caracteres.
- `SITE_USERS_JSON`: array com exatamente os dois usuários autorizados, com `username`, `displayName`, `password` (ou `passwordHash`) e `enabled`.
- `GITHUB_DATA_REPO`: repositório privado separado, no formato `proprietario/repositorio`.
- `GITHUB_DATA_TOKEN`: token Fine-grained restrito a esse repositório e com Contents: Read and write.
- `GITHUB_DATA_BRANCH`: branch de dados, normalmente `main`.
- `MEMORY_ENCRYPTION_KEY`: segredo aleatório independente para criptografia AES-256-GCM.

Não coloque segredos em arquivos do projeto, no navegador ou neste chat. Não use token pessoal com permissões amplas. O token deve ter acesso apenas ao repositório privado de dados.

### Configurar as senhas

Para uma configuração simples, a Vercel pode guardar as senhas dentro da variável secreta `SITE_USERS_JSON`. Elas não ficam no código-fonte, no navegador ou no repositório GitHub. Use este formato e substitua os dois valores por senhas escolhidas por você:

```json
[
  {"username":"pietro","displayName":"Pietro","password":"SUA_SENHA_DO_PIETRO","enabled":true},
  {"username":"emilly","displayName":"Emily","password":"SUA_SENHA_DA_EMILY","enabled":true}
]
```

As senhas precisam ter pelo menos 12 caracteres. O login compara a senha somente no servidor; ela nunca é enviada de volta ao navegador nem escrita em logs. Para uma proteção ainda mais forte, a opção recomendada continua sendo armazenar `passwordHash` em vez de `password`.

### Alternativa: gerar hash de senha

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
- A autenticação ainda não está ativa no domínio de produção: faltam configurar as variáveis e testar o deployment Preview.
- JS, CSS, fontes e o manifesto PWA continuam públicos porque não contêm dados pessoais. Páginas HTML, imagens, vídeos, áudios e demais arquivos sem extensão pública passam pelo middleware de sessão e recebem `Cache-Control: private, no-store`. O service worker não armazena páginas nem mídias privadas em cache/offline.
- O módulo `js/companion/companion.js` já consulta a identidade autenticada, carrega a memória individual e sincroniza snapshots criptografados com o GitHub em intervalos agrupados. O IndexedDB continua como cópia local e fallback quando o GitHub estiver indisponível.
- O GitHub pode ficar indisponível ou limitar requisições; nesse caso, o Pestinha deve continuar usando seu conhecimento local e não pode perder a conversa atual.
- O repositório de dados deve ficar separado para evitar que cada gravação dispare build do site.
- Faça exportações periódicas do repositório e guarde a chave de criptografia fora do GitHub. Se a chave for perdida, as memórias criptografadas não poderão ser recuperadas.
- Teste em Preview: visitante anônimo, login válido, senha incorreta, logout, sessão expirada, acesso direto a `/index.html`, leitura/gravação isolada por usuário e GitHub indisponível.
- Só depois dos testes, configure as variáveis em Production. Não ativar proteção na produção antes de confirmar que as duas pessoas conseguem entrar.

## Segurança

As sessões são assinadas no servidor e o cookie não é acessível ao JavaScript. O middleware valida a assinatura antes de servir HTML. O endpoint de memória valida novamente a sessão, separa os arquivos por usuário e cifra os dados. Use HTTPS e mantenha o painel da Vercel e o repositório de dados com acesso restrito.
