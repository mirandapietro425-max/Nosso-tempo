# Acesso privado e Pestinha

## Acesso por aparelho

`proxy.js` protege as páginas e os arquivos que podem conter conteúdo privado. Um aparelho novo é autorizado por `POST /api/auth/pair`, usando um código de alta entropia associado no servidor a Pietro ou Emilly. O endpoint cria um cookie de sessão assinado por HMAC, `HttpOnly`, `Secure` e `SameSite=Lax`; o cookie dura 180 dias. As visitas seguintes nesse mesmo perfil do navegador não pedem senha, biometria nem PIN. O logout remove o cookie.

O código de pareamento não é uma senha recorrente nem um identificador de hardware: quem tiver o código enquanto ele estiver válido poderá parear um navegador. Os códigos têm `expiresAt` no servidor e não devem ser enviados publicamente. Esta configuração prioriza a simplicidade solicitada e bloqueia visitantes aleatórios, mas não é um cadastro criptográfico de IMEI/ID físico do celular. Expiração, limpeza de cookies ou troca de navegador podem exigir novo pareamento. Para revogar todas as sessões, rotacione `SESSION_SECRET` e publique novamente.

## Variáveis na Vercel

Defina primeiro em **Preview** e, após validar, em **Production**:

- `SESSION_SECRET`: valor aleatório com pelo menos 32 caracteres; use um valor independente em cada ambiente.
- `DEVICE_PAIRING_CODES_JSON`: array JSON de hashes scrypt e expiração. Exemplo estrutural, sem segredos reais:
- `DEVICE_PAIRING_CODES_EXTRA_JSON` (opcional): segundo array JSON no mesmo formato, mesclado ao primeiro. Pode guardar um código distinto do computador sem editar nem substituir os códigos de celular existentes.

```json
[
  {"username":"pietro","displayName":"Pietro","codeHash":"scrypt$<salt-hex>$<hash-hex>","expiresAt":0},
  {"username":"emilly","displayName":"Emilly","codeHash":"scrypt$<salt-hex>$<hash-hex>","expiresAt":0}
]
```

`expiresAt` é Unix time em milissegundos. A Vercel guarda somente os hashes; os códigos legíveis devem ser entregues em canal privado. O par de variáveis precisa existir antes do deploy que ativa a proteção na Production. Se `SESSION_SECRET` faltar, as rotas protegidas retornam 503 em vez de fingir que a proteção está ativa.

## Memória do Pestinha

O estado local do Pestinha continua usando IndexedDB e segue funcionando sem configuração adicional. A sincronização remota cifrada é opcional e só entra em funcionamento quando todos os segredos abaixo estiverem configurados:

- `GITHUB_DATA_REPO`: repositório privado separado do código, no formato `proprietario/repositorio`.
- `GITHUB_DATA_TOKEN`: token Fine-grained com acesso Contents somente a esse repositório.
- `GITHUB_DATA_BRANCH`: branch de dados, normalmente `main`.
- `MEMORY_ENCRYPTION_KEY`: chave independente para criptografia AES-256-GCM.

Sem esses valores, `/api/pestinha-memory` responde indisponível e o cliente permanece no armazenamento local sem tentativas recorrentes de sincronização. Não foi criado repositório de dados nem token para o projeto.

## Rotas e validação

- `POST /api/auth/pair`: pareia um navegador com um código vigente.
- `POST /api/auth/logout`: encerra a sessão local.
- `GET /api/auth/me`: consulta a sessão e responde JSON `401` quando não autenticada.
- `GET/PUT /api/pestinha-memory`: memória remota cifrada, quando configurada.

O smoke test `node tests/private-access-smoke.mjs` cobre código válido/inválido/expirado, cookie, sessão, origem, logout, métodos HTTP, JSON `401` para visitantes e acesso direto a arquivos JS/CSS/fontes/mídias. O workflow também verifica sintaxe dos endpoints, middleware e módulos principais do cliente. Faça os testes e a checagem de Preview antes de publicar a branch na `main`.
