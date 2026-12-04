# LenzHR

LenzHR é uma aplicação demonstrativa de gestão de pessoas. Reúne os cadastros de funcionários e estagiários, documentos de RH, jornada, benefícios, vagas e permissões de usuários em uma interface em português brasileiro.

## Executar localmente

Use Node.js 22 e npm.

```sh
npm ci
npm start
```

Abra [http://localhost:4200](http://localhost:4200). Na tela de acesso, selecione **Acessar demonstração** e escolha um perfil. Os mesmos perfis podem entrar pelo formulário com a senha fictícia `Lenz2026`.

| Perfil | Nome de usuário |
| --- | --- |
| Superusuário | `helena.duarte` |
| Administrador | `andre.nunes` |
| Gestor | `juliana.melo` |

O gestor de exemplo acompanha o setor Operações. Os superusuários gerenciam todos os perfis e os administradores gerenciam gestores. As permissões de navegação e os dados dos gestores são aplicados no frontend demonstrativo.

## Escopo da demonstração

- **Documentos** permite cadastrar, consultar e editar afastamentos, advertências e suspensões. Afastamentos também podem ser excluídos.
- **Colaboradores** reúne funcionários, estagiários e o controle opcional de frequência, com registro de horários, abonos e consulta por período.
- **Consulta** permite lançar e consultar créditos de benefícios. O cálculo considera os dias da escala semanal selecionada, com ajuste manual para feriados e exceções. Para lançamento diário, semanal ou quinzenal, o número do intervalo indica a posição dentro do mês, começando em 1.
- **Vagas** permite abrir e acompanhar posições. Uma abertura de várias vagas cria registros individuais para aumento do quadro.
- **Usuários** inclui perfis, inativação, redefinição de senha e permissões por módulo. O cadastro com e-mail exibe uma prévia da mensagem de boas-vindas. Após a redefinição, a aplicação exibe a nova senha provisória.
- **Ponto Diário** exibe o estado da integração. Adendos, prestadores de serviço, absenteísmo, folgas, folha de pagamento, fechamento de benefícios, automações e log de erros têm rotas reservadas.

O cadastro e a frequência dos estagiários são salvos no navegador. A sessão e os demais cadastros da demonstração ficam em memória e são reiniciados ao atualizar a página. Autenticação, persistência em servidor, envio de e-mails e integrações externas pertencem a uma fase posterior.

## Importar dados

Nas telas de funcionários, estagiários e benefícios, use **Importar** para baixar o CSV de referência. Substitua a linha de exemplo, mantenha os cabeçalhos e salve o arquivo em CSV. Use `AAAA-MM-DD` nas datas, `AAAA-MM` no mês de referência e `sim` ou `não` nos campos booleanos. Preserve matrículas e CPFs como texto ao editar em uma planilha, especialmente quando começarem por zero.

Os funcionários são identificados pela matrícula e os estagiários, pelo CPF. A frequência usa a combinação de CPF e data. Os benefícios usam matrícula, competência, modalidade e número do intervalo. Se uma linha planejada para importação estiver inválida, a operação informa a linha e preserva os dados anteriores.

## Estrutura

- `src/app/features` contém a configuração das telas por domínio e os fluxos de acesso, cadastro e consulta.
- `src/app/core` contém os modelos, o serviço de demonstração, as permissões, a navegação e os cálculos de datas.
- `src/app/shared` contém os campos reutilizáveis, diálogos, busca de funcionários e importação.
- `src/styles` reúne os estilos das telas e `src/styles.scss` define a identidade visual e os componentes básicos.
- `public` contém a marca usada nas telas de acesso e na navegação.

O frontend usa Angular 19, componentes standalone, Reactive Forms e rotas carregadas sob demanda.

```sh
npm run build
npm test -- --watch=false --browsers=ChromeHeadless
```
