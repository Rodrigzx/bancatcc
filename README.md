# BancaTCC

Sistema web para gerenciamento e agendamento de bancas de Trabalho de Conclusão de Curso (TCC), envio versionado de PDFs e registro de avaliações. Desenvolvido com React, TypeScript, Bootstrap 5 e JSON Server.

## Integrante

- Gabriel Rodrigues do Vale (matrícula 20241002802014)

## Tecnologias

- **React 19.2** com **Vite 7.2** e **TypeScript 5.9** (modo `strict`)
- **React Router DOM 7.9**
- **Bootstrap 5.3** e **Bootstrap Icons 1.13**
- **JSON Server 0.17.4** como API REST local (arquivo `db.json`)
- **ESLint 9** com `typescript-eslint`

## Como executar

Use dois terminais na pasta `bancatcc/` do projeto.

```bash
npm install
```

**Terminal 1** — inicia a API simulada na porta `3001`:

```bash
npm run api
```

**Terminal 2** — inicia a aplicação web com Vite:

```bash
npm run dev
```

Depois, abra o endereço exibido pelo Vite no navegador (normalmente `http://localhost:5173`).

### Outros scripts disponíveis

- `npm run build` — verifica os tipos com `tsc -b` e gera o build de produção em `dist/`
- `npm run lint` — executa a análise estática com ESLint
- `npm run preview` — pré-visualiza o build de produção localmente

## Acesso e usuários iniciais

Atualmente, o `db.json` inicia limpo, contendo apenas um **Coordenador** pré-cadastrado e as demais coleções vazias:

| Perfil | Nome | E-mail | Senha |
|---|---|---|---|
| Coordenador | Felipe Ramos | `blabla@` | `123` |

### Fluxo de cadastro

- Novos **Alunos** e **Professores** podem se cadastrar pela tela **Cadastre-se** (`/cadastro`) ou ser cadastrados pelo coordenador nas telas **Alunos** e **Professores** (nesse caso, a senha inicial criada é `123`).
- A opção de cadastrar um **Coordenador (primeiro acesso)** em `/cadastro` aparece automaticamente apenas quando não existe nenhum usuário com perfil `COORDENADOR` no `db.json`.
- Antes de cadastrar alunos ou TCCs, o coordenador precisa cadastrar ao menos um **Curso** e um **Período letivo** (além de **Salas**, caso haja bancas presenciais ou híbridas).

## Funcionalidades e requisitos implementados

### Visão por requisito

| Requisito | Descrição | Tela / Rota |
|---|---|---|
| RF01 | Login com redirecionamento por perfil | Login (`/login`) |
| — | Autocadastro de aluno, professor e coordenador (primeiro acesso) | Cadastre-se (`/cadastro`) |
| RF02 | Manter salas (nome, bloco, capacidade, projetor) | Salas (`/coordenador/salas`) |
| RF03 | Manter períodos letivos e prazos | Períodos letivos (`/coordenador/periodos`) |
| RF04 | Manter professores (SIAPE, titulação, área e vínculo externo) | Professores (`/coordenador/professores`) |
| — | Manter cursos vinculados a um coordenador | Cursos (`/coordenador/cursos`) |
| — | Manter alunos vinculados a um curso | Alunos (`/coordenador/alunos`) |
| RF05 | Cadastrar e editar dados do TCC | Início / Cadastrar TCC (`/aluno/tcc`) |
| RF06 | Enviar arquivo PDF do TCC (`PRE_BANCA`, `VERSAO_CORRIGIDA`, `VERSAO_FINAL`) | Meu TCC / PDF (`/aluno/pdf`) |
| RF07 | Validar arquivo (apenas `.pdf` com tamanho máximo de 20 MB) e gerar hash SHA-256 | Meu TCC / PDF (`/aluno/pdf`) |
| RF08 | Histórico de versões do PDF | Meu TCC / PDF (`/aluno/pdf`) e PDFs dos orientandos (`/professor/arquivos`) |
| RF09 | Aprovar ou rejeitar PDF (com justificativa obrigatória na rejeição) | PDFs dos orientandos (`/professor/arquivos`) |
| RF10 | Solicitar agendamento de banca (membros, modalidade, local/link e horário) | Solicitar banca (`/aluno/banca`) |
| RF11 | Verificar conflito de horário de sala e dos membros da banca | Solicitar banca (`/aluno/banca`) e Agenda de bancas (`/coordenador/bancas`) |
| RF12 | Gerenciar agenda de bancas (filtrar por status, confirmar, reagendar e cancelar) | Agenda de bancas (`/coordenador/bancas`) |
| — | Responder convites de participação em bancas (aceitar/recusar) | Minhas bancas (`/professor/bancas`) |
| RF13 | Registrar nota (`0` a `10`), parecer e exigência de correções | Avaliação da banca (`/professor/bancas/:id/avaliar`) |
| RF14 | Calcular média final e resultado automaticamente após notas dos titulares | Avaliação da banca (`/professor/bancas/:id/avaliar`) |

> Os requisitos bônus (RF15 a RF18) não foram implementados.

### Resumo das regras de negócio no código

- **Ciclo de vida do TCC:** inicia como `EM_ANDAMENTO`; passa para `APTO_BANCA` quando o orientador aprova uma versão `PRE_BANCA`; muda para `AGENDADO` quando o aluno solicita a banca (voltando para `APTO_BANCA` se a banca for cancelada); assume o resultado da avaliação (`APROVADO`, `APROVADO_COM_RESSALVAS` ou `REPROVADO`) quando a banca é concluída; e passa para `CONCLUIDO` quando a `VERSAO_FINAL` é aprovada pelo orientador.
- **Integridade do arquivo PDF:** no envio, a aplicação valida extensão/MIME (`application/pdf`), tamanho máximo de 20 MB e calcula o digest **SHA-256** via Web Crypto API (`crypto.subtle.digest`).
- **Agendamento e conflitos:** exibe horários úteis (`Seg` a `Sex`) dentro da janela do período letivo atual nos turnos `08:00`, `10:00` e `14:00` (duração de `60`, `90` ou `120` min), bloqueando horários passados ou com sobreposição de agenda de qualquer membro selecionado. Bancas `PRESENCIAL` e `HIBRIDA` validam disponibilidade da sala (incluindo nova verificação no envio); bancas `REMOTA` e `HIBRIDA` exigem link de reunião.
- **Avaliação e resultado:** o orientador atua como `PRESIDENTE` (convite já aceito) junto a dois `AVALIADOR`es titulares e até um `SUPLENTE` opcional. Apenas titulares que aceitaram o convite avaliam bancas `CONFIRMADA`s (`SUPLENTE` não avalia). Quando os 3 titulares registram nota, a média aritmética (arredondada em 2 casas) define o resultado:
  - Média `< 6,0`: `REPROVADO`
  - Média `>= 6,0` com exigência de correções por algum titular: `APROVADO_COM_RESSALVAS` (define prazo de 15 dias para correções)
  - Média `>= 6,0` sem exigência de correções: `APROVADO`
- **Integridade referencial nos cadastros:** impede e-mails, matrículas, SIAPEs e códigos de curso duplicados, além de bloquear a exclusão de cursos com alunos, alunos com TCC, professores vinculados a TCCs/bancas, salas usadas em bancas e períodos com TCCs.

## Estrutura do projeto

```text
bancatcc/
├── db.json                         # Base de dados local do JSON Server
├── index.html                      # HTML principal da aplicação
├── package.json                    # Dependências e scripts npm
├── tsconfig.json                   # Referências de configuração TypeScript
├── tsconfig.app.json               # Configuração TypeScript da aplicação (strict)
├── tsconfig.node.json              # Configuração TypeScript do ambiente Node/Vite
├── vite.config.ts                  # Configuração do Vite
└── src/
    ├── components/                 # Componentes de interface reutilizáveis
    │   ├── Alert.tsx
    │   ├── Badge.tsx
    │   ├── Button.tsx
    │   ├── Card.tsx
    │   ├── Checkbox.tsx
    │   ├── FileInput.tsx
    │   ├── Input.tsx
    │   ├── Modal.tsx
    │   ├── Navbar.tsx
    │   ├── Select.tsx
    │   ├── Sidebar.tsx
    │   ├── Spinner.tsx
    │   ├── Table.tsx
    │   └── TextArea.tsx
    ├── models/                     # Interfaces, tipos e regras de negócio puras
    │   ├── Aluno.ts
    │   ├── ArquivoTcc.ts           # Validação de PDF (20 MB) e formatação de tamanho
    │   ├── Avaliacao.ts            # Cálculo de média final e resultado da banca
    │   ├── Banca.ts                # Verificação de conflito de sala e de membros
    │   ├── Curso.ts
    │   ├── Formatacao.ts           # Formatação de datas, horários e notas
    │   ├── MembroBanca.ts
    │   ├── PeriodoLetivo.ts
    │   ├── Professor.ts
    │   ├── Sala.ts
    │   ├── Tcc.ts
    │   └── Usuario.ts
    ├── pages/                      # Telas organizadas por perfil e fluxo
    │   ├── AgendaBancas.tsx        # Coordenação: filtro, confirmação, reagendamento e cancelamento
    │   ├── Alunos.tsx              # Coordenação: CRUD de alunos
    │   ├── ArquivosOrientandos.tsx # Professor: aprovação/rejeição de PDFs
    │   ├── AvaliacaoBanca.tsx      # Professor: registro de nota, parecer e cálculo final
    │   ├── Cadastro.tsx            # Público: autocadastro por perfil
    │   ├── CadastroTcc.tsx         # Aluno: cadastro e edição do TCC
    │   ├── Cursos.tsx              # Coordenação: CRUD de cursos
    │   ├── EnvioPdf.tsx            # Aluno: upload versionado e histórico de PDFs
    │   ├── Layout.tsx              # Estrutura autenticada (Sidebar + Navbar + Outlet)
    │   ├── Login.tsx               # Público: autenticação
    │   ├── MinhasBancas.tsx        # Professor: resposta a convites e acesso à avaliação
    │   ├── PainelAluno.tsx         # Aluno: resumo do TCC, banca e resultado
    │   ├── Periodos.tsx            # Coordenação: CRUD de períodos letivos
    │   ├── Professores.tsx         # Coordenação: CRUD de professores
    │   ├── Salas.tsx               # Coordenação: CRUD de salas
    │   └── SolicitarBanca.tsx      # Aluno: escolha de membros, grade de horários e sala/link
    ├── services/                   # Camada de comunicação HTTP com o JSON Server
    │   ├── alunoService.ts
    │   ├── api.ts
    │   ├── arquivoService.ts         # Inclui cálculo de hash SHA-256
    │   ├── authService.ts
    │   ├── avaliacaoService.ts
    │   ├── bancaService.ts
    │   ├── cursoService.ts
    │   ├── membroBancaService.ts
    │   ├── periodoService.ts
    │   ├── professorService.ts
    │   ├── salaService.ts
    │   ├── tccService.ts
    │   └── usuarioService.ts
    ├── routes.tsx                  # Mapeamento de rotas e proteção por perfil
    ├── index.css                   # Estilos complementares ao Bootstrap 5
    ├── App.tsx                     # Componente raiz
    └── main.tsx                    # Ponto de entrada da aplicação
```

## Observações técnicas

- O script `api` executa `json-server db.json --port 3001` sem `--watch`, evitando que o servidor reinicie no meio de requisições no Windows; as alterações continuam sendo persistidas normalmente no `db.json`.
- Bancas remotas não gravam a propriedade `salaId` (omitida em `bancaService.ts`), pois gravar `"salaId": null` faz o JSON Server `0.17.4` retornar erro `500` em requisições `DELETE` ou com `_expand=sala`. Por esse mesmo motivo, as salas são carregadas separadamente em vez de usar `_expand=sala`.

## Recriar o `db.json` do zero

O JSON Server cria rotas apenas para as chaves presentes no arquivo. Para reiniciar o banco vazio (lembrando de reiniciar o `npm run api` após salvar), utilize a estrutura abaixo:

```json
{
  "usuarios": [],
  "cursos": [],
  "alunos": [],
  "professores": [],
  "periodos": [],
  "tccs": [],
  "arquivos": [],
  "salas": [],
  "disponibilidades": [],
  "bancas": [],
  "membrosBanca": [],
  "avaliacoes": [],
  "atas": [],
  "notificacoes": []
}
```
