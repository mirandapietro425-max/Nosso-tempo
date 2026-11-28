# Acesso privado, passkeys e Correio do Pestinha

## Estado desta implementação

Este repositório usa páginas e arquivos estáticos na Vercel. A autenticação do Supabase e as políticas RLS protegem os dados do banco, mas **não tornam arquivos estáticos privados por si só**. Não ative uma falsa sensação de segurança: a página principal, imagens e scripts continuam públicos até existir uma camada server-side/edge que valide a sessão antes de servir qualquer rota protegida.

A migração `supabase/migrations/202611280001_private_site.sql` prepara a base segura para:
- perfis autorizados (novas contas começam bloqueadas);
- registro/revogação de dispositivos associados às passkeys;
- recados privados entre os dois perfis;
- Row Level Security em todas as tabelas.

## Configuração do projeto gratuito

1. Crie um projeto no Supabase e escolha a região mais próxima disponível.
2. No SQL Editor, execute a migração desta pasta.
3. Em Authentication → Providers, mantenha habilitado somente o método de entrada que vocês realmente vão usar. Crie/invite as duas contas pelo Dashboard; não habilite cadastro público.
4. Em Authentication → Passkeys, habilite Passkey authentication. O suporte atual está marcado como experimental pelo Supabase.
5. Configure o RP ID com o domínio definitivo (sem https, caminho ou porta) e os origins HTTPS exatos do site. Não altere o RP ID depois de cadastrar passkeys, pois isso invalida as chaves existentes.
6. Em Table Editor → site_profiles, defina os nomes de exibição e marque `is_authorized = true` somente para as duas contas pretendidas.
7. Configure a URL do projeto e a chave publicável no ambiente do front-end. Nunca use a chave `secret/service_role` no navegador, no Git ou em arquivos públicos.

## Passkeys e identificação do aparelho

Uma passkey comprova posse de uma credencial criptográfica aprovada pelo autenticador; o site não deve confiar no texto do modelo ("Moto G84") ou em um user-agent como prova de identidade. O nome do aparelho é apenas um rótulo que o usuário confirma ao cadastrar a passkey. Algumas passkeys podem ser sincronizadas pelo gerenciador do sistema, então isso não garante que a chave exista fisicamente em um único aparelho.

O Supabase documenta `auth.registerPasskey()`, `auth.signInWithPasskey()` e gerenciamento de passkeys. A API de passkeys está experimental e requer versão recente do SDK (v2.105.0+), além da ativação explícita no cliente.

## O que ainda falta antes de tornar o site realmente privado

- Implementar sessão Supabase no cliente e fluxo de primeiro acesso (conta confirmada → cadastrar passkey → entrar com passkey).
- Implementar uma camada de proteção server-side/edge para todas as rotas e arquivos privados. Não basta esconder `#page-wrap` com JavaScript.
- Fazer o Pestinha carregar/salvar memórias por usuário, em vez de misturar os dados locais de um navegador.
- Ligar a interface do Correio do Pestinha às tabelas protegidas e testar com duas contas reais.
- Testar em HTTPS no Android e desktop, incluindo revogação de dispositivo, sessão expirada e acesso não autorizado.

## Custos e segredos

A migração SQL e o padrão WebAuthn não cobram por si só. O Supabase tem um plano gratuito com limites e condições que podem mudar. A Vercel também tem limites do plano usado. Não habilite billing sem autorização explícita. As chaves publicáveis podem ficar no front-end; chaves secret/service-role e tokens administrativos devem permanecer somente no servidor.
