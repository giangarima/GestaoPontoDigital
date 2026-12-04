# 🕒 OnTime - Controle de Ponto e Gestão de Jornada Digital

> Registro de ponto web ágil, auditável e orientado pela Portaria MTP nº 671/2021 (REP-P).

![Svelte](https://img.shields.io/badge/Svelte-FF3E00?style=for-the-badge&logo=svelte&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-007ACC?style=for-the-badge&logo=typescript&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-4169E1?style=for-the-badge&logo=postgresql&logoColor=white)
![Prisma](https://img.shields.io/badge/Prisma-2D3748?style=for-the-badge&logo=prisma&logoColor=white)
![Docker](https://img.shields.io/badge/Docker-2496ED?style=for-the-badge&logo=docker&logoColor=white)
![Status](https://img.shields.io/badge/Status-Em_Desenvolvimento-success?style=for-the-badge)

Uma aplicação desenvolvida para permitir que empresas de qualquer porte registrem, acompanhem e analisem a frequência de seus colaboradores de forma digital. A plataforma elimina a dependência de relógios de ponto físicos (REP), planilhas manuais e processos sujeitos a erros, com registros imutáveis, horário confiável e arquivos fiscais assinados.

---

## 👩‍💻 Equipe e Autores

Projeto desenvolvido para a disciplina de **Projeto de Desenvolvimento II** da **UniSenac - Campus Pelotas**, como continuação do Projeto de Desenvolvimento I.

- **Angelo Fonseca** - Desenvolvedor - [GitHub](https://github.com/angelofonseca)
- **Gian Garima** - Desenvolvedor - [GitHub](https://github.com/giangarima)

**Orientação:** Prof. Angelo Luz • Prof. Gladimir Catarino.

---

## 🔗 Links Principais

- 🌐 **Acesso ao OnTime:** https://dev.ontime.net.br
- 💻 **GitHub:** *https://github.com/giangarima/OnTime*
- 💻 **GitLab:** *https://gitlab.com/senac-projetos-de-desenvolvimento/2026-1-angelo-gian/controle_ponto*
- 🗂️ **Trello:** *https://trello.com/b/aX6doi72/ontime-pdii*
- 📊 **Apresentação Sathon:** *https://canva.link/w4pguip37xocydm*
- 📊 **Apresentação Final:** https://canva.link/l2cf43h8zcbfss6

---

## 🎯 Contexto: Os Problemas que Resolvemos

1. **Planilhas Manuais:** O controle manual é lento, suscetível a erros de digitação e dificulta auditorias. Digitalizamos e automatizamos para garantir integridade e rastreabilidade.
2. **Falta de Visibilidade:** Gestores só descobrem atrasos e faltas no fechamento do mês. Nosso painel lidera pelas divergências do dia e permite agir na hora.
3. **Risco de Não Conformidade Legal:** A legislação (CLT e Portaria 671/MTE) exige registros auditáveis. Nossas marcações são imutáveis, numeradas em sequência (NSR), encadeadas por hash e gravadas com o horário do servidor.
4. **Custo Elevado de Equipamentos:** Relógios eletrônicos (REP) possuem alto custo de aquisição e manutenção. Nossa solução funciona via web, eliminando a necessidade de hardware dedicado.

---

## 🧑‍🤝‍🧑 Público-Alvo e Personas

Nossa solução atende desde **Micro e Pequenas Empresas** (que buscam sair do controle manual) até **Empresas Médias** (que desejam modernizar a gestão sem investir em hardwares caros).

### 👨‍💼 Persona 1: José (Administrador)

- **Perfil:** Empresário, 40 anos, gerencia uma empresa com 45 funcionários.
- **Dor:** Perde horas semanais conferindo planilhas manualmente. Sofre com a falta de visibilidade sobre atrasos e horas extras, gerando erros na folha de pagamento e conflitos trabalhistas.
- **Necessidade:** Uma ferramenta centralizada que automatize registros, gere relatórios para o RH e ofereça um dashboard com a situação diária em tempo real.

### 👨‍💻 Persona 2: Gustavo (Colaborador)

- **Perfil:** Auxiliar Administrativo, 20 anos. Familiarizado com tecnologia e smartphones.
- **Dor:** Não sabe quantas horas trabalhou no mês ou como está seu banco de horas, dependendo sempre de solicitações demoradas ao RH.
- **Necessidade:** Uma solução acessível pelo celular para registrar o ponto rapidamente e consultar seu próprio histórico com transparência.

---

## ✨ Funcionalidades e Fluxos

### 👤 Colaborador

- **Registro de ponto** com o horário do servidor (entrada, saída para intervalo, retorno e saída).
- **Localização da marcação:** coletada no registro e comparada ao local de trabalho; se estiver fora, a marcação é registrada e apenas sinalizada ao gestor.
- **Comprovante de cada marcação** em PDF (com NSR e hash), nas últimas 48 horas, e também por e-mail.
- **Histórico de ponto** com resumo do período.
- **Justificativas de falta** com anexo.

### 🛠️ Administrador

- **Dashboard por divergência:** faltas prováveis, dias em aberto e atrasos aparecem primeiro.
- **Dias em aberto:** jornadas incompletas para tratamento.
- **Ajuste de marcações:** inclusão e anulação sempre com motivo; o original permanece e a anulação pode ser revertida.
- **Cadastros:** colaboradores, departamentos, locais de trabalho e jornadas versionadas por vigência.
- **Ausências e calendário:** justificativas, férias, feriados e escala de folga com alertas de descanso semanal.
- **Banco de horas** e **relatórios:** espelho individual em PDF e consolidado mensal.
- **Assistente de RH com IA:** chatbot integrado ao sistema para esclarecer dúvidas do administrador sobre a CLT, a Portaria MTP nº 671/2021 e as regras de jornada de trabalho.

### ⚖️ Conformidade (Portaria 671 / REP-P)

- **Marcações imutáveis** com NSR sequencial por empresa e **hash encadeado**.
- **Tela de auditoria** que verifica a integridade do diário de marcações.
- **Hora confiável:** horário do servidor e diagnóstico do relógio contra a Hora Legal Brasileira (NTP.br).
- **AFD** (com eventos de disponibilidade do REP-P) e **AEJ** no leiaute oficial.
- **Assinatura digital CAdES destacada (.p7s)** do AFD e do AEJ.
- **Atestado Técnico e Termo de Responsabilidade** (art. 89) em PDF.
- **Assinatura digital PAdES** nos documentos em PDF.
- Mapa de cada requisito da Portaria para o código e os testes, com o que ainda falta, em [docs/PORTARIA-671.md](docs/PORTARIA-671.md).
- **Apuração pela CLT:** tolerância de até cinco minutos por marcação, limitada a dez minutos diários (art. 58, §1º).

### 🔄 Fluxos Principais de Dados

1. **Cadastro:** `Empresas` ➔ `Usuários` ➔ `Colaboradores` ➔ Vinculação à `Jornada de Trabalho`.
2. **Registro de Ponto:** `Usuários` ➔ `Registros` (NSR + hash) ➔ `Comprovante`.
3. **Tratamento:** `Registros` + `Ausências` + `Jornada vigente` + `Feriados` ➔ apuração (tolerância, extras, banco de horas) ➔ espelho e relatórios.
4. **Arquivos fiscais:** `Registros` ➔ **AFD**; tratamento ➔ **AEJ**; ambos assinados (.p7s).

---

## 🛠️ Requisitos do Sistema

### Requisitos Funcionais

- Autenticação com perfis de Administrador e Colaborador.
- Registro de entrada, intervalo e saída do expediente com o horário do servidor.
- Comprovante de cada marcação, com NSR.
- Visualização do histórico de marcações.
- Painel do Administrador para gerenciar colaboradores, departamentos e jornadas.
- Ajuste de marcações por inclusão e anulação, com motivo e rastro.
- Gestão de férias, justificativas, feriados e escala de folga.
- Apuração da jornada e relatórios (espelho individual e consolidado mensal).
- Geração de AFD, AEJ assinados e Atestado Técnico.
- Auditoria de integridade do diário de marcações.
- Assistente de RH com IA para consultas sobre legislação trabalhista.

### Requisitos Não Funcionais

- Alta Performance e Usabilidade.
- Segurança: Armazenamento de senhas com hash **Bcrypt** e autenticação via **JWT Token** (com expiração).
- Inviolabilidade: marcações nunca são apagadas ou editadas; ajustes geram novos registros.
- Confiabilidade: Registro de ponto utilizando o _timestamp_ do servidor.
- Consistência: NSR sem lacunas, mesmo com marcações simultâneas.
- Isolamento: os dados de cada empresa são visíveis apenas a ela.

---

## 💻 Tecnologias Utilizadas

- **Framework Principal:** SvelteKit + Svelte 5 (Fullstack) com TypeScript
- **Banco de Dados:** PostgreSQL com Prisma ORM
- **Segurança:** JSON Web Tokens (JWT) e Bcrypt
- **Assinatura de arquivos:** CAdES (.p7s) e PAdES (PDF)
- **Testes:** Vitest (unitários e integração com PostgreSQL real)
- **Infraestrutura:** Docker (produção e staging), proxy reverso Caddy e instância na nuvem (AWS Lightsail)
- **Inteligência Artificial:** Assistente de RH baseado em LLM

---

## 📊 Sistemas Similares (Benchmarking)

- **Pontomais:** Referência em gestão na nuvem com foco na facilidade de uso para o colaborador.
- **Tangerino:** Especialista em monitoramento de equipes externas e regimes de trabalho flexíveis.
- **Ahgora:** Focado em infraestrutura robusta e integração IoT para grandes empresas.
- **Nosso Diferencial:** O _OnTime_ prioriza a integridade e a rastreabilidade das marcações, oferecendo auditoria dos registros, geração de arquivos fiscais assinados e um painel voltado às divergências da jornada, sem necessidade de hardware dedicado.

---

## 🔐 Credenciais de Teste

Valem no **staging** (branch `dev`) e no ambiente local, que rodam o seed de demonstração. A
produção não tem dados de teste. Senha `Senha123` para todos. O login também aceita CPF no lugar
do e-mail.

| 👤Usuário         | 🔑Identificador       | 🏷️Papel             |
| ----------------- | --------------------- | ------------------- |
| Administrador     | admin@empresa1.com    | admin               |
| Eduarda Lins (RH) | eduarda@empresa1.com  | admin + colaborador |
| Colaboradores     | `<nome>@empresa1.com` | colaborador         |

---
