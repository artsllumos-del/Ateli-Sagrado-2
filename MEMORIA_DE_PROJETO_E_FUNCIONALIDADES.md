# Memorial de Projeto, Arquitetura e Engenharia Funcional
## Ateliê Sagrado ERP — O Sistema Operacional de Alta Joalheria & Arte Sacra

---

### Sumário Executivo & Índice Geral

1. **Gênese do Projeto, Filosofia & Missão de Negócio**
   - 1.1 O Desafio do Artesanato de Luxo e da Joalheria Sacra
   - 1.2 A Armadilha do Prejuízo Invisível
   - 1.3 A Solução: Um ERP Especializado de Luxo Silencioso
2. **Diretrizes Visuais, Princípios de UX & Design System**
   - 2.1 Identidade Visual do "Luxo Silencioso" (*Quiet Luxury*)
   - 2.2 Hierarquia Cromática e Tipográfica
   - 2.3 Profundidade Tridimensional e Ausência de Bordas Agressivas
   - 2.4 Disciplina de Telas Completas (*Full-Screen Transitions*) vs. Opressão de Modais
   - 2.5 Responsividade e Ergonomia no Chão de Fábrica
3. **Arquitetura de Dados, Persistência & Segurança**
   - 3.1 Pilha Tecnológica Central (React 19, TypeScript, Vite, Tailwind CSS)
   - 3.2 O Modelo Multi-Tenant e Multi-Ateliê
   - 3.3 Sincronização Híbrida: LocalStorage e Cloud Firestore
   - 3.4 Controle de Acesso Baseado em Perfis (RBAC - Role-Based Access Control)
   - 3.5 Trilha de Auditoria Irreversível (*Audit Trail*)
4. **Memorial Detalhado Módulo por Módulo**
   - 4.0 **Landing Page Institucional & Aquisição (`LandingPageView.tsx`)**
   - 4.1 **Portal de Acesso, Autenticação & Recuperação (`ModernAuthView.tsx`)**
   - 4.2 **Painel Executivo & Customização de Widgets (`DashboardView.tsx`)**
   - 4.3 **Gestão de Insumos & Engenharia de Unidades (`InventoryView.tsx` e Subtelas)**
   - 4.4 **Planejador Inteligente de Compras & Suprimentos (`PurchasesView.tsx`)**
   - 4.5 **Catálogo de Produtos & Ficha Técnica / BOM (`ProductsView.tsx`)**
   - 4.6 **Motor Avançado de Precificação & Markup Real (`PricingView.tsx`)**
   - 4.7 **CRM, Dossiê de Clientes & Geolocalização (`ClientsView.tsx`)**
   - 4.8 **Simulador de Orçamentos & Advisor de Insumos (`QuotesView.tsx`)**
   - 4.9 **Gestão de Pedidos de Venda & Emissão de Recibos (`OrdersView.tsx`)**
   - 4.10 **Chão de Fábrica, Kanban Litúrgico & Arquivamento (`ProductionView.tsx`)**
   - 4.11 **Módulo Financeiro, Contas a Pagar/Receber & Gateway (`FinancialView.tsx`)**
   - 4.12 **Assinatura, Planos & Cobrança Transparente (`SubscriptionBillingView.tsx`)**
   - 4.13 **Perfil do Operador, Dispositivos & Segurança (`UserProfileView.tsx`)**
   - 4.14 **Central de Configurações, Parâmetros & Setup Gate (`SettingsView.tsx`)**
5. **Componentes Transversais & Infraestrutura de Experiência**
   - 5.1 Barra de Comandos Global (`CommandPalette.tsx` / `Ctrl+K`)
   - 5.2 Cabeçalho Inteligente & Central de Notificações (`Header.tsx`)
   - 5.3 Navegação Móvel de Bancada (`MobileBottomNav.tsx`)
   - 5.4 Sistema de Notificações Flutuantes (`Toast.tsx`)
6. **Compêndio Matemático, Algorítmico e Fórmulas Oficiais**
   - 6.1 Fórmulas de Precificação e Dedução Contábil
   - 6.2 Custo Médio Ponderado Móvel (CMPM)
   - 6.3 Algoritmo de Falta Crítica de Insumos (*Shortfall*)
   - 6.4 Rateio de Centavos em Parcelamentos Contábeis
   - 6.5 Conversão de Unidades Tridimensionais
7. **Considerações Finais & Manutenibilidade Futura**

---

## 1. Gênese do Projeto, Filosofia & Missão de Negócio

### 1.1 O Desafio do Artesanato de Luxo e da Joalheria Sacra
A manufatura de artigos sacros de alto padrão — como terços de noiva com pedras semipreciosas, crucifixos folheados a ouro 18k, relicários com banho nobre, casulas bordadas com fios metalizados e estolas litúrgicas — situa-se no cruzamento entre a **arte manual meticulosa** e a **engenharia de alta precisão**.

Diferente de uma indústria têxtil seriada ou de uma fábrica de bijuterias plásticas:
1. Os insumos possuem **altíssimo valor agregado unitário** (pérolas de água doce cultivadas, cristais tchecos lapidados, ouro, prata, veludos italianos).
2. O tempo de dedicação do artesão é **extenso e não linear** (cada nó de arame, polimento ou cravamento de zircônia exige concentração extrema).
3. As peças são frequentemente personalizadas sob medida para cerimônias de casamento ou ordenações sacerdotais, onde o atraso de um único dia é inaceitável.

### 1.2 A Armadilha do Prejuízo Invisível
Antes da idealização deste ERP, ateliês artesanais operavam predominantemente sob o que a literatura contábil chama de *"precificação intuitiva"* ou *"regra do dobro/triplo"* (somar os materiais visíveis e multiplicar por 2 ou 3).

Essa prática gerava prejuízos silenciosos diários decorrentes de fatores negligenciados:
- **Tempo de bancada não remunerado**: O artesão passava 3 horas montando uma peça e cobrava apenas o equivalente a um salário mínimo diluído, desvalorizando sua arte.
- **Custos indiretos ocultos**: Gastos essenciais como caixas rígidas de veludo, certificados de autenticidade, fitas de cetim, energia elétrica do ateliê e depreciação de alicates, tesouras e pinças de joalheiro não eram incorporados ao custo unitário.
- **Perda técnica de bancada**: Rompimento de fios, pérolas que quebram ao serem perfuradas ou arames refugados que somam entre 5% e 15% de desperdício real.
- **Mordida das taxas de intermediação**: Taxas de gateway de pagamento (Pix 0%, Cartão 3,5% a 12%, Marketplaces 16% a 20%) incidentes sobre o preço bruto final, drenando toda a margem líquida calculada na planilha.

### 1.3 A Solução: Um ERP Especializado de Luxo Silencioso
O **Ateliê Sagrado ERP** foi projetado para ser muito mais que um software contábil: ele é o **guardião da sustentabilidade financeira e da dignidade artesanal** do ateliê. 

Ele integra em uma única malha de dados:
- O estoque com tripla conversão de unidades (compra, estoque, consumo).
- O motor de custos analítico com markup paramétrico.
- O CRM de atendimento litúrgico com dísticos personalizados.
- O chão de fábrica Kanban em 7 etapas físicas.
- O fluxo de caixa com conciliação bancária e faturamento automatizado.

---

## 2. Diretrizes Visuais, Princípios de UX & Design System

### 2.1 Identidade Visual do "Luxo Silencioso" (*Quiet Luxury*)
O design do Ateliê Sagrado ERP rejeita a estética de softwares corporativos cinzentos e caóticos. Inspirado nas grandes casas de alta-costura e joalheria da Europa, adota os seguintes pilares estéticos:

- **Fundo da Aplicação (`bg-bg-app` / `#FFFDF9`)**: Um tom off-white quente e acolhedor, evocando o linho puro, papel artesanal de alta gramatura e mármore de ateliê.
- **Ouro Nobre & Sagrado (`#D4AF37` / `text-gold-600` / `bg-gold-500`)**: A cor sagrada por excelência, simbolizando o ouro litúrgico, a divindade e o metal nobre que sustenta as peças. É utilizado cirurgicamente em botões de ação primária, emblemas de status e indicadores de excelência.
- **Carvão Litúrgico Profundo (`#2A2420` / `text-ink-900`)**: Substitui o preto 100% puro (#000000), conferindo uma leitura suave e descansada aos olhos dos artesãos e gestores que passam horas analisando tabelas e pedidos.

### 2.2 Hierarquia Cromática e Tipográfica
A tipografia privilegia a clareza e a legibilidade. Números monetários são sempre alinhados à direita, formatados em padrão brasileiro (`R$ 1.250,00`) e destacados em peso semibold (`font-semibold`) para evitar equívocos contábeis.

Status possuem paleta semântica estrita:
- **Verde Esmeralda (`emerald`)**: Concluído, Pago, Saldo Positivo, Estoque Seguro.
- **Âmbar Dourado (`amber`)**: Em Andamento, Pendente, Atenção Comercial.
- **Laranja Nobre (`orange`)**: Estoque Baixo, Alerta de Reposição Próxima.
- **Rubi Litúrgico (`rose`/`red`)**: Estoque Zerado/Crítico, Atrasado, Despesa, Cancelado.
- **Azul Safira (`blue`)**: Separação de Materiais, Em Análise, Dados Informativos.
- **Púrpura Imperial (`purple`)**: Acabamento Litúrgico, Joia em Polimento.

### 2.3 Profundidade Tridimensional e Ausência de Bordas Agressivas
O sistema evita intencionalmente bordas pretas espessas ou divisores pesados (`border-gray-300`). 
A separação de cartões e áreas de trabalho é alcançada por meio de:
1. **Sombras de precisão micrométrica**: `shadow-xs` para repouso e `shadow-md` para elevações interativas.
2. **Divisores translúcidos**: Linhas em `rgba(42, 36, 32, 0.04)`.
3. **Arredondamento generoso**: `rounded-xl` (16px) e `rounded-2xl` (24px), proporcionando uma sensação tátil de conforto.

### 2.4 Disciplina de Telas Completas (*Full-Screen Transitions*) vs. Opressão de Modais
Um dos maiores diferenciais arquiteturais do ERP é a eliminação do "inferno de modais empilhados" (*modal popup fatigue*). 

Nos módulos de alta densidade de dados (como Estoque, Pedidos, Orçamentos e Contas a Pagar/Receber), abrir um registro para edição ou ajuste **não abre um pop-up minúsculo**, mas transiciona para uma **tela completa dedicada (`activeScreen`)**.
- **Benefício**: Os filtros da listagem de origem, paginação e contexto de busca são mantidos intactos na memória do componente pai, evitando recargas ou perdas de dados quando o usuário retorna à lista.

### 2.5 Responsividade e Ergonomia no Chão de Fábrica
O sistema é 100% responsivo. Na bancada de trabalho do artesão (frequentemente usando tablets ou celulares fixados em suportes), a navegação converte-se automaticamente na `MobileBottomNav`, com alvos de toque de no mínimo 44px, facilitando o avanço de etapas de produção mesmo com as mãos ocupadas ou calçadas com luvas de algodão.

---

## 3. Arquitetura de Dados, Persistência & Segurança

### 3.1 Pilha Tecnológica Central
- **Framework Frontend**: React 19 executado sob o compilador Vite moderno, assegurando carregamento instantâneo.
- **Tipagem Estrita**: TypeScript cobrindo 100% dos modelos de domínio, utilitários matemáticos e componentes visuais.
- **Estilização**: Tailwind CSS v4 configurado com variáveis temáticas nativas do Ateliê.
- **Gráficos Executivos**: Recharts com renderização vetorial suave (`AreaChart`, `BarChart`, `ResponsiveContainer`).
- **Exportação de Documentos Oficiais**: Biblioteca `jsPDF` customizada para compilar orçamentos, recibos de garantia litúrgica e inventários patrimoniais com imagens em base64 e selos da marca.

### 3.2 O Modelo Multi-Tenant e Multi-Ateliê
O ERP foi concebido para suportar escalabilidade horizontal:
- **Tenant (`Tenant`)**: A organização ou empresa jurídica detentora da licença (CNPJ, Razão Social, Logotipo, Configurações de Faturamento).
- **Ateliê (`Atelier`)**: A unidade física ou bancada operacional (ex: *Bancada Central de Terços*, *Unidade de Alta Costura Litúrgica*, *Ateliê de Ourivesaria*).
- Cada registro no banco de dados carrega consigo as chaves de isolamento `tenantId` e `atelierId`, garantindo que os dados de uma empresa jamais se misturem aos de outra.

### 3.3 Sincronização Híbrida: LocalStorage e Cloud Firestore
A persistência opera em modelo resiliente através do `/src/context/DbContext.tsx`:
1. **Camada Local Imediata**: Dados gravados no `localStorage` sob o prefixo estruturado `as_*` (`as_inventory`, `as_orders`, `as_products`, `as_clients`, `as_transactions`, `as_settings`, `as_users`). Isso garante zero latência nas operações do dia a dia, mesmo diante de oscilações de conexão de internet.
2. **Camada de Nuvem Firestore**: Sincronização assíncrona com o banco NoSQL do Firebase, mantendo backup redundante, persistência entre múltiplos computadores e integração de regras de segurança via `firestore.rules`.

### 3.4 Controle de Acesso Baseado em Perfis (RBAC)
O sistema prevê permissões granulares mapeadas na entidade `AppUser`:
```typescript
permissions: {
  dashboard: boolean;
  inventory: boolean;
  purchases: boolean;
  products: boolean;
  pricing: boolean;
  clients: boolean;
  quotes: boolean;
  orders: boolean;
  production: boolean;
  financial: boolean;
  settings: boolean;
  subscription?: boolean;
}
```
Se um artesão estiver logado com perfil operacional restrito, ele visualizará exclusivamente as abas do **Chão de Fábrica** e **Estoque**, impedindo o acesso indevido aos demonstrativos financeiros de faturamento e lucro do ateliê.

### 3.5 Trilha de Auditoria Irreversível (*Audit Trail*)
Todas as operações de alto impacto (alteração manual de estoque, exclusão de transações financeiras, cancelamento de pedidos, faturamento de vendas ou redefinição geral de dados) geram um registro irrevogável na entidade `AuditLog`, carimbando:
- Identificação do Operador (`user`)
- Carimbo temporal de data e hora exata no padrão ISO (`timestamp`)
- Módulo afetado (`module`)
- Descrição detalhada do evento (`action`)

---

## 4. Memorial Detalhado Módulo por Módulo

---

### 4.0 Landing Page Institucional & Aquisição (`LandingPageView.tsx`)

#### A. Como foi Idealizado & Projetado
A `LandingPageView` foi concebida como a vitrine de entrada do ecossistema. Ela cumpre um duplo papel: apresenta a autoridade institucional do Ateliê Sagrado e funciona como um motor comercial para ateliês que desejam contratar a plataforma SaaS.

#### B. Estrutura de Telas & Elementos
1. **Hero Section Majestosa**: Apresentação da proposta de valor com dísticos sagrados, botão de abertura rápida do app e selos de segurança.
2. **Simulador Interativo de Precificação**: Um componente interativo em plena página inicial onde o visitante pode simular os custos de uma peça sacra e visualizar o markup em tempo real sem precisar criar conta.
3. **Demonstrador de Bancada Kanban**: Quadro interativo demonstrando visualmente o fluxo de produção de 7 etapas.
4. **Tabela de Tripla Unidade de Medida**: Comparador didático ensinando como o ateliê elimina a perda na conversão de gramas, rolos e unidades.
5. **Vitrine de Planos & Preços**: Apresentação transparente do plano ilimitado de R$ 49,90/mês.
6. **FAQ & Depoimentos**: Respostas a dúvidas de artesãos e devotos.

#### C. Como Funciona na Prática & Ações Disponíveis
- O usuário não autenticado pousa na landing page por padrão.
- Ao clicar em **"Acessar Minha Conta"**, é direcionado ao `ModernAuthView` em modo login.
- Ao clicar em **"Começar Agora"**, é direcionado ao formulário de registro com o plano selecionado.

---

### 4.1 Portal de Acesso, Autenticação & Recuperação (`ModernAuthView.tsx`)

#### A. Como foi Idealizado & Projetado
Projetado para oferecer uma entrada segura, elegante e rápida, respeitando as normas modernas de cibersegurança e autenticação sem atrito.

#### B. Modos de Operação
1. **Modo Login**: Entrada com e-mail/usuário e senha, com alternância de visibilidade do campo (`Eye`/`EyeOff`), opção "Lembrar de Mim" e cartões de acesso rápido para testes (Administrador e Vendedora).
2. **Modo Cadastro (Register)**: Formulário completo de abertura de novo ateliê contendo Nome do Artesão, Razão Social, E-mail, Telefone/WhatsApp, Senha e Seleção de Plano Comercial, auto-provisionando a conta imediatamente.
3. **Modo Recuperação de Senha (Recover)**: Envio de código seguro de redefinição de credenciais via e-mail.
4. **Modo Redefinição (Reset)**: Validação do código de uso único e definição de nova senha de alta entropia.

---

### 4.2 Painel Executivo & Customização de Widgets (`DashboardView.tsx`)

#### A. Como foi Idealizado & Projetado
O Dashboard é a central de comando da gestora do ateliê. Sua missão é fornecer clareza financeira e operacional em menos de 5 segundos de leitura visual, eliminando planilhas dispersas.

#### B. Componentes e Sub-widgets Integrados
1. **Banner de Boas-Vindas Configurável (`DashboardHeader`)**: Saudação personalizada com horário dinâmico (Bom dia / Boa tarde / Boa noite), citação inspiradora configurável e botões de ação rápida.
2. **Alertas Críticos & Avisos Inteligentes (`DashboardAlerts`)**:
   - Varre o estoque e lista insumos com saldo zerado (urgência vermelha) ou abaixo do estoque mínimo (urgência âmbar).
   - Identifica pedidos com entrega prevista para os próximos 3 dias ou com prazos estourados.
   - Cada alerta possui botão de **Drill-down direto** que direciona o usuário à respectiva página já filtrada com o item problemático.
3. **Indicadores de Performance Chave (`DashboardKpis`)**:
   - **Faturamento do Período**: Soma consolidada de pedidos de venda ativos pagos e transações financeiras de receita.
   - **Lucro Líquido Real Estimado**: Faturamento bruto deduzido dos custos de matérias-primas consumidas e tempo de mão de obra.
   - **Peças Concluídas**: Totalizador de itens sacros finalizados no intervalo de tempo.
   - **Horas de Bancada Trabalhadas**: Tempo acumulado gasto pelos artesãos na confecção das peças vendidas.
   - **Seletor de Período Dinâmico**: Alternância instantânea entre *Mês Atual*, *Trimestre*, *Ano Corrente* ou *Histórico Total*.
4. **Análise Gráfica de Receitas, Despesas & Saldo (`DashboardFinanceSales`)**:
   - Gráfico de área interativo (`Recharts`) com curvas suaves e gradientes dourados e esmeralda demonstrando a evolução temporal do caixa.
5. **Produtos Mais Vendidos & Canais de Faturamento (`DashboardProductsPlatform`)**:
   - Ranking das 5 peças mais vendidas com percentual de participação e divisão por canal de venda (Pix, Loja Física, WhatsApp, Marketplace).
6. **Acompanhamento de Estoque Crítico & Metas (`DashboardStockGoals`)**:
   - Barras de progresso visual das metas mensais de faturamento e produção com percentual atingido.
7. **Agenda do Dia & Histórico Operacional (`DashboardAgendaActivities`)**:
   - Lista cronológica de compromissos litúrgicos, entregas, compras e reuniões. Permite marcar atividades como concluídas com 1 clique (gravando o carimbo de conclusão e disparando toast sonoro/visual).

#### C. Personalizador de Layout
- Clicando em **"Personalizar Painel"**, o usuário pode reordenar os widgets por arrasto ou botões direcionais, definir largura de meia tela (`half`) ou tela inteira (`full`), e fixar os widgets vitais no topo (`pinned`). As preferências são salvas em `as_dashboard_widgets_v2`.

---

### 4.3 Gestão de Insumos & Engenharia de Unidades (`InventoryView.tsx` e Subtelas)

#### A. Como foi Idealizado & Projetado
O coração da joalheria sacra reside no controle rigoroso das matérias-primas. Um artesão não pode parar a confecção de um terço de noiva na véspera do casamento porque faltou um entremeio de Nossa Senhora ou 2 metros de contra-pino.

#### B. A Revolução das 3 Unidades Independentes de Medida
O ERP resolve o clássico problema das fábricas convencionais criando 3 dimensões de medida para cada insumo:
1. **Unidade de Compra (`purchaseUnit`)**: Como o fornecedor vende (ex: *Pacote com 500g*, *Rolo com 100 metros*, *Caixa com 1.000 unidades*).
2. **Unidade de Estoque (`stockUnit`)**: Como o almoxarifado conta e audita o saldo (ex: *Gramas*, *Metros*, *Unidades*).
3. **Unidade de Consumo da Receita (`consumptionUnit`)**: Como a ficha técnica do produto consome (ex: *50 cm*, *10 gramas*, *54 contas*).
- O sistema integra o **Fator de Conversão (`conversionFactor`)** e registra a sua origem (*Conferido fisicamente*, *Informado pelo fornecedor* ou *Estimado*), eliminando desvios contábeis.

#### C. Modos de Visualização
- **Modo Tabela**: Para conferência densa e rápida de dados, custos e saldos.
- **Modo Cartões**: Para inspeção visual com fotos dos insumos, estoque mínimo e etiquetas.
- **Modo Catálogo Comercial**: Uma funcionalidade engenhosa onde o ateliê pode abrir a tela de insumos na frente de um cliente/noiva para ela escolher as pérolas e crucifixos, **ocultando automaticamente os preços de custo e margens do ateliê**.

#### D. Subtelas Dedicadas (Arquitetura sem Modais Opressivos)
1. **`InventoryAddScreen`**: Cadastro completo de novos insumos, fotos, links de compra online (Shopee/Mercado Livre), peso em gramas e parâmetros tributários de frete.
2. **`InventoryEditScreen`**: Edição cirúrgica das especificações, dimensões e custos do insumo.
3. **`InventoryAdjustScreen`**: Ajuste manual de saldo físico. Permite adicionar ou retirar estoque informando o motivo estrito (*Balanço físico*, *Refugo de bancada*, *Nova compra*, *Devolução*). 
   - **Reflexo Financeiro Automático**: Caso o ajuste positivo seja motivado por nova aquisição, o sistema gera instantaneamente uma despesa contábil no módulo financeiro vinculada ao fornecedor informado.
4. **`InventoryBatchAdjustScreen`**: Tela de conferência em massa (inventário físico geral), onde o operador audita prateleira por prateleira digitando os saldos reais encontrados.
5. **`InventoryDetailsScreen`**: Dossiê de 360° do insumo com:
   - Gráfico de histórico de movimentações cronológicas (`movements`).
   - Ficha técnica reversa: lista exata de todos os produtos do catálogo que utilizam aquele insumo e o impacto de custos caso o preço da matéria-prima mude.
6. **`InventoryExportPdfScreen`**: Motor de compilação em PDF oficial de patrimônio em estoque, ordenado por categoria e valorizado ao custo médio.

---

### 4.4 Planejador Inteligente de Compras & Suprimentos (`PurchasesView.tsx`)

#### A. Como foi Idealizado & Projetado
Evita o capital de giro parado em matérias-primas desnecessárias e elimina o desabastecimento. Funciona como um MRP (*Material Requirements Planning*) simplificado e sob medida para a arte sacra.

#### B. O Algoritmo de Cálculo de Falta Real (*Shortfall*)
O motor de cálculo executa 4 etapas encadeadas em tempo real:
1. **Mapeamento de Demanda Bruta**: Varre todos os Pedidos de Venda ativos em carteira que ainda não estejam marcados como concluídos (`completed`) ou cancelados.
2. **Explosão das Fichas Técnicas**: Multiplica a quantidade de peças a fabricar pelas frações de matérias-primas cadastradas em suas receitas de composição.
3. **Comparação com Saldo Livre Disponível**:
   $$\text{Falta Real (Shortfall)} = \max\left(0, \, \sum \text{Consumo Requerido} - \text{Estoque Físico Disponível}\right)$$
4. **Orçamento Projetado de Compra**: Multiplica a quantidade em falta pelo custo unitário atual de aquisição do fornecedor:
   $$\text{Custo Projetado} = \text{Shortfall} \times \text{Valor Unitário}$$

#### C. Ação de "Compra Rápida de Reposição" em 1 Clique
Ao lado de cada insumo deficitário, existe o botão de compra rápida. Ao clicar:
1. O estoque físico do insumo é incrementado no valor exato da falta.
2. É gerado um lançamento de débito automático em **Contas a Pagar**, garantindo que o fluxo financeiro espelhe a realidade fabril.

---

### 4.5 Catálogo de Produtos & Ficha Técnica / BOM (`ProductsView.tsx`)

#### A. Como foi Idealizado & Projetado
Permite cadastrar o portfólio de produtos litúrgicos acabados (terços, coroas, escapulários, toalhas de altar) estruturando sua **Ficha Técnica de Engenharia** (Bill of Materials - BOM).

#### B. Estrutura da Ficha Técnica de Composição
Cada produto reúne:
- Lista associativa de insumos e suas quantidades exatas (ex: *54 contas de cristal 8mm*, *1 entremeio de zircônia*, *1 crucifixo ouro velho*, *3,2 metros de arame de alpaca*).
- **Tempo Estimado de Produção (em minutos)**: O tempo que o artesão passa ativamente na bancada para confeccionar a peça.
- **Peso Final da Peça (em gramas)**: Parâmetro crucial para cálculo de frete nos Correios/transportadora e controle patrimonial de metais nobres.
- **Matriz de Custos Indiretos Dedicados**:
  - Embalagem de luxo (caixa almofadada, saquinho de organza, certificado).
  - Energia elétrica da oficina (iluminação técnica, soldadores, motores de polimento).
  - Ferramentas & Desgaste (depreciação de brocas, alicates de bico fino).
  - Custo operacional geral alocado.
- **Margem de Perda Técnica de Bancada (`lossPercent`)**: Adicional padrão de 5% sobre os materiais para cobrir eventuais falhas artesanais.

#### C. Dossiê Completo de 3 Abas
Na visualização de detalhes do produto, a tela oferece:
1. **Aba BOM (Materiais)**: Tabela com custo unitário de cada insumo, fração usada e custo total de materiais.
2. **Aba Custos Indiretos & Mão de Obra**: Gráfico analítico de quanto representa o tempo do artesão e as embalagens no custo total.
3. **Aba Canais & Pagamentos**: Matriz de preços calculada para cada modalidade de pagamento (Pix, Cartão 1x, Cartão 12x, Shopee/Mercado Livre).

---

### 4.6 Motor Avançado de Precificação & Markup Real (`PricingView.tsx`)

#### A. Como foi Idealizado & Projetado
O `PricingView` é uma das maiores inovações do sistema. É um simulador analítico iterativo que desmistifica a precificação de luxo, transformando intuição em certeza matemática e garantindo lucro líquido inegociável.

#### B. As Fórmulas Matemáticas Integradas

1. **Custo Direto de Matérias-Primas ($\text{CM}$)**:
   $$\text{CM} = \sum_{i=1}^{n} (\text{Quantidade Utilizada}_i \times \text{Valor Unitário}_i)$$

2. **Custo de Perda Técnica ($\text{CP}$)**:
   $$\text{CP} = \text{CM} \times \left(\frac{\text{Percentual de Perda \%}}{100}\right)$$

3. **Custo Efetivo de Mão de Obra Artesanal ($\text{CMO}$)**:
   $$\text{CMO} = \left(\frac{\text{Tempo de Produção em Minutos}}{60}\right) \times \text{Valor da Hora de Trabalho (R\$/h)}$$

4. **Custos Indiretos Fixos Alocados ($\text{CIF}$)**:
   $$\text{CIF} = \text{Custo Embalagem} + \text{Custo Energia} + \text{Custo Ferramentas} + \text{Custo Operacional}$$

5. **Custo Base Industrial Total ($\text{CB}$)**:
   $$\text{CB} = \text{CM} + \text{CP} + \text{CMO} + \text{CIF}$$

6. **Fórmula Oficial do Preço de Venda Sugerido ($\text{PV}$)**:
   Para garantir que a margem desejada ($\text{ML}\%$) e as taxas variáveis do canal ($\text{TX}\%$) incidam sobre o **Preço Bruto Final faturado** (e não sobre o custo base):
   $$\text{PV} = \frac{\text{CB}}{1 - \left(\frac{\text{TX}\% + \text{ML}\%}{100}\right)}$$
   *Proteção de Limite*: Se a soma de taxas e margem exceder 85%, o motor transiciona com segurança para o Markup multiplicador sobre o custo base:
   $$\text{PV} = \frac{\text{CB} \times \left(1 + \frac{\text{ML}\%}{100}\right)}{1 - \frac{\text{TX}\%}{100}}$$

7. **Lucro Líquido Real ($\text{LL}$)**:
   $$\text{LL} = \text{PV} - \text{CB} - (\text{PV} \times \text{TX})$$

#### C. Simulação de Override e Canais de Pagamento
O artesão pode digitar um "Preço Manual Comercial" (ex: arredondar de R$ 187,42 para R$ 190,00). O motor recalcula instantaneamente na tela a **Margem Líquida Real** exata obtida com aquele preço e o ganho em reais.
- O botão **"Aplicar ao Produto"** grava a nova estrutura e a matriz de preços diretamente no catálogo oficial.

---

### 4.7 CRM, Dossiê de Clientes & Geolocalização (`ClientsView.tsx`)

#### A. Como foi Idealizado & Projetado
Na arte sacra e no mercado nupcial, o cliente busca uma experiência de bênção, afeto e reverência. O CRM foi idealizado para registrar minuciosamente o perfil devocional de cada cliente (padroeiro de devoção, data do casamento, nome dos noivos gravados).

#### B. Funcionalidades de CRM
1. **Dossiê 360° do Cliente**:
   - Total Gasto Acumulado (*Lifetime Value* - LTV).
   - Ticket Médio por Pedido.
   - Total de pedidos realizados e taxa de conversão de orçamentos.
   - Histórico cronológico de todos os pedidos efetuados.
2. **Integrações de Geolocalização e Receita Federal**:
   - **Busca CEP Automática (`ViaCEP`)**: Ao preencher os 8 dígitos do CEP, logradouro, bairro, cidade e estado são completados em milissegundos.
   - **Busca CNPJ Automática (`BrasilAPI`)**: Para paróquias, santuários ou dioceses (clientes PJ), a digitação do CNPJ preenche automaticamente Razão Social, Nome Fantasia, Telefone e Endereço.
3. **Múltiplos Endereços por Cliente**: Suporte para cadastrar endereço de entrega da noiva, endereço da igreja e endereço de faturamento.
4. **Acionamento Rápido via WhatsApp**: Botão que abre a conversa com dístico respeitoso contendo o nome do cliente.

---

### 4.8 Simulador de Orçamentos & Advisor de Insumos (`QuotesView.tsx`)

#### A. Como foi Idealizado & Projetado
Criar uma proposta para noivas ou sacerdotes requer velocidade e segurança. O sistema impede que o ateliê prometa a entrega de um terço de pérolas caso o estoque de pérolas esteja esgotado.

#### B. O Advisor de Insumos em Tempo Real
Durante a digitação do orçamento:
- O sistema realiza uma varredura instantânea nas fichas técnicas dos produtos inseridos.
- Se algum insumo for insuficiente para fabricar as quantidades orçadas, surge no topo da tela um painel âmbar proeminente intitulado **"Insumos Insuficientes para este Orçamento"**, discriminando:
  - Nome do insumo faltante.
  - Quantidade necessária para atender à proposta.
  - Saldo livre disponível no estoque físico.
  - Déficit exato que precisará ser encomendado.

#### C. Emissão de Proposta em PDF Oficial
Utilizando a biblioteca `jsPDF`, o orçamento gera com 1 clique um arquivo PDF luxuoso contendo logotipo do Ateliê Sagrado, dados do cliente, itens com valor unitário, prazos de validade da proposta, condições de pagamento e a assinatura digital da gestora.

#### D. Conversão Segura em Pedido de Venda (`convertToOrder`)
Ao clicar em **"Converter para Pedido"**:
1. O sistema audita o estoque físico. Se houver falta impeditiva, a conversão é bloqueada com exibição dos insumos deficitários.
2. Havendo insumos suficientes:
   - O orçamento muda seu status para `converted`.
   - As matérias-primas correspondentes são **deduzidas definitivamente do estoque**.
   - É criado um Pedido de Venda no status `received` com número oficial.
   - É gerada uma Tarefa no Chão de Fábrica (Kanban).
   - É criado um lançamento em **Contas a Receber** no módulo financeiro.

---

### 4.9 Gestão de Pedidos de Venda & Emissão de Recibos (`OrdersView.tsx`)

#### A. Como foi Idealizado & Projetado
O módulo de Pedidos governa o faturamento, prazos de entrega e formalização do contrato de venda.

#### B. Ciclo de Vida do Pedido (`OrderStatus`)
O pedido transita pelas fases:
1. `received` (Recebido)
2. `approved` (Separação de Materiais)
3. `production` (Em Produção)
4. `finishing` (Acabamento)
5. `packing` (Embalagem & Certificado)
6. `ready` (Pronto para Retirada/Envio)
7. `completed` (Entregue e Finalizado)
8. `cancelled` (Cancelado com estorno controlado)

#### C. Linha do Tempo Cronológica (*Order Timeline*)
Cada alteração de status, troca de artesão responsável ou emissão de recibo é registrada na timeline interna do pedido com o nome do operador e carimbo de data/hora.

#### D. Emissor de Recibo & Certificado de Garantia Litúrgica em PDF
Gera um documento de alta qualidade estética pronto para impressão em papel nobre:
- Identificação da joia sacra ou alfaiataria litúrgica.
- Cláusula de garantia permanente sobre a autenticidade dos metais e pedras semipreciosas.
- Instruções de conservação (não usar produtos abrasivos, limpar com flanela seca).
- Assinatura da gestora e código de autenticidade.

#### E. Cancelamento Seguro com Estorno
Caso um pedido precise ser cancelado:
- O estoque de matérias-primas consumido é automaticamente devolvido ao almoxarifado.
- Os lançamentos de contas a receber pendentes vinculados ao pedido são anulados.
- Um registro de auditoria é gerado.

---

### 4.10 Chão de Fábrica, Kanban Litúrgico & Arquivamento (`ProductionView.tsx`)

#### A. Como foi Idealizado & Projetado
Substitui o quadro branco físico da oficina por um quadro digital Kanban de alta precisão adaptado para a manufatura de arte sacra.

#### B. O Kanban Físico de 7 Raias Operacionais
Os cartões de produção fluem pelas 7 colunas:
1. **Pedido Recebido**: O pedido entrou no sistema e aguarda triagem da mestra artesã.
2. **Separação de Materiais**: O assistente reúne todas as contas, medalhas e crucifixos na bandeja de trabalho identificada com o número do pedido.
3. **Produção**: A joia está na bancada do artesão responsável sendo montada.
4. **Acabamento**: Fase de polimento, queima de pontas de arame, verificação de simetria do terço e banho protetor.
5. **Embalagem**: A peça é acomodada na caixa de veludo com o laço de cetim, sachê perfumado e o certificado de garantia.
6. **Pronto para Entrega**: Pedido liberado para retirada na recepção ou expedição via Correios/Sedex.
7. **Concluído**: Peça entregue e cliente encantado.

#### C. Atribuição de Artesãos & Inspetor de Insumos Reservados
Em cada cartão Kanban:
- É possível definir ou alterar o nome do artesão responsável em 1 clique.
- O botão **"Materiais Reservados"** abre uma janela lateral detalhando a lista dos insumos alocados para aquele pedido específico.
- Etiquetas de prioridade (*Baixa*, *Média*, *Alta*, *Urgente*) sinalizam visualmente pedidos com cerimônias iminentes.

#### D. Motor de Auto-Arquivamento e Aba de Arquivados
Para evitar que pedidos antigos acumulem e poluam a visualização do dia a dia:
- Pedidos no status `completed` por mais de 30 dias (ou arquivados manualmente) são movidos para a sub-aba **"Histórico de Arquivados"**.
- A aba de arquivados conta com busca em tempo real e filtros de período (*Mensal*, *Trimestral*, *Semestral*, *Anual*, *Personalizado*), permitindo consultar históricos de anos anteriores sem comprometer a velocidade da esteira fabril ativa.

---

### 4.11 Módulo Financeiro, Contas a Pagar/Receber & Gateway (`FinancialView.tsx`)

#### A. Como foi Idealizado & Projetado
Oferecer o rigor contábil de uma grande indústria com a simplicidade necessária para um ateliê de arte sacra.

#### B. Divisão em Sub-abas Estratégicas
1. **Painel Geral de Fluxo de Caixa**:
   - Faturamento total de entradas, despesas operacionais acumuladas e saldo líquido em caixa.
   - Demonstrativo de Resultados do Exercício (DRE) simplificado.
2. **Contas a Pagar (`PayablesTab.tsx`)**:
   - Cadastro e liquidação de fornecedores de metais, pedras, embalagens, aluguel e energia.
   - Suporte a parcelamentos de compras em até 12x com o motor `splitInstallments` (que distribui centavos de dízima na primeira parcela para que o somatório bata exatamente no centavo da nota fiscal).
   - Campos dedicados para Código de Barras (Boleto) e Chave Pix do fornecedor.
3. **Contas a Receber (`ReceivablesTab.tsx`)**:
   - Controle das vendas a prazo efetuadas para noivas e paróquias.
   - Indicação de títulos vencidos (*overdue*), pendentes e liquidados.
   - Geração de Código Pix Copia e Cola e QR Code dinâmico para envio ao cliente.
4. **Gateway & Pagamentos Digitais (`GatewayTab.tsx`)**:
   - Integração com intermediadores de cobrança (Asaas, Mercado Pago, Pix Direto BACEN).
   - Webhook para baixa automática de recebíveis quando o cliente efetua o pagamento no banco.
   - Alternância entre ambiente de Homologação (Sandbox) e Produção.
5. **Conciliação Bancária Assistida por Inteligência Comercial**:
   - Importação de extratos bancários nos formatos padronizados `.OFX` ou `.CSV`.
   - O algoritmo cruza valores e datas com os pedidos e faturas em aberto no ERP, sugerindo o *matching* contábil.
   - Conciliação em 1 clique que atualiza o saldo oficial de tesouraria do ateliê.
6. **Escaneamento OCR de Cupons Fiscais**:
   - Carregamento de imagens de cupons e recibos de compras rápidas na rua (ex: papelaria, armarinho).
   - Reconhecimento automático de data, valor total e itens, preenchendo o formulário de despesa em 2 segundos.
7. **Simulador de Cenários Futuros (*What-If*)**:
   - Sliders de sensibilidade financeira: Simula o impacto no lucro caso o ateliê aumente os preços em 15%, sofra aumento de 20% no custo do ouro, ou aumente em 30% a produtividade dos artesãos.

---

### 4.12 Assinatura, Planos & Cobrança Transparente (`SubscriptionBillingView.tsx`)

#### A. Como foi Idealizado & Projetado
Eliminar a frustração de "planos com recursos bloqueados". O Ateliê Sagrado ERP adota uma postura ética de **Acesso Integral e Ilimitado**.

#### B. O Plano Único: Ateliê Sagrado Completo
- **Valor Base**: R$ 49,90 por mês.
- **Cobertura**: Todos os 11 módulos desbloqueados (sem cotas de produtos, sem limites de pedidos, sem cobrança extra por artesãos cadastrados).
- **Ciclos de Faturamento com Desconto Progressivo**:
  - **Mensal**: R$ 49,90 / mês (sem fidelidade).
  - **Trimestral**: R$ 134,70 (10% de desconto — equivalente a R$ 44,90/mês).
  - **Semestral**: R$ 254,49 (15% de desconto — equivalente a R$ 42,41/mês).
  - **Anual**: R$ 449,10 (25% de desconto — equivalente a R$ 37,42/mês).
- **Histórico de Faturas**: Tabela com código de autenticação, data de emissão, valor e botão de download do recibo oficial em PDF.

---

### 4.13 Perfil do Operador, Dispositivos & Segurança (`UserProfileView.tsx`)

#### A. Como foi Idealizado & Projetado
Gerenciar a identidade do operador logado, preferências individuais de idioma/fuso horário e a segurança de sua conta.

#### B. Funcionalidades
1. **Dados Pessoais & Foto**: Atualização de nome, e-mail, telefone e imagem de avatar.
2. **Alteração Segura de Senha**: Validação de senha atual e exigência de padrão seguro para nova senha.
3. **Gerenciador de Sessões Ativas**:
   - Lista todos os dispositivos conectados à conta (computador da recepção, tablet da bancada, celular da gestora).
   - Mostra tipo de dispositivo, navegador, sistema operacional e horário do último acesso.
   - Permite **revogar remotamente** sessões suspeitas ou desconhecidas com 1 clique.
4. **Matriz de Permissões Visual**: O operador pode inspecionar quais módulos seu perfil tem autorização para visualizar e editar.

---

### 4.14 Central de Configurações, Parâmetros & Setup Gate (`SettingsView.tsx`)

#### A. Como foi Idealizado & Projetado
A sala de máquinas do ERP. Define as regras do jogo para cálculos, identidade corporativa e governança.

#### B. O "Setup Gate" de Primeira Inicialização
Se o sistema for iniciado pela primeira vez (`settings.firstSetup = true`):
- O menu lateral fica bloqueado, exibindo apenas a aba de **Configuração Inicial**.
- A gestora é orientada a cadastrar os dados essenciais da empresa (Razão Social, Nome Fantasia, CNPJ, Telefone, Logotipo e Favicon).
- Após salvar, o portão se abre e todos os 11 módulos operacionais são liberados instantaneamente.

#### C. Painéis de Configuração
1. **Dados Institucionais**: Cadastro de CNPJ, Inscrição Estadual, Endereço, Telefones, Redes Sociais, Logotipo, Favicon e Cores Primárias do Sistema (gerando temas CSS dinâmicos em tempo real).
2. **Motor Financeiro Global**:
   - Valor padrão da hora do artesão (ex: R$ 30,00/h).
   - Custos operacionais fixos padrão.
   - Margem mínima permitida (ex: 30%) e margem ideal (ex: 50%).
   - Alíquota tributária e comissão de vendas.
3. **Personalização de Documentos Oficiais**:
   - Logotipo para orçamentos e recibos em PDF.
   - Textos de cabeçalho, rodapé e termo de garantia litúrgica permanente.
4. **Gestão de Operadores (Usuários)**:
   - Adicionar, editar ou inativar contas de operadores.
   - Marcar o operador como Administrador ou aplicar permissões cirúrgicas em cada módulo.
5. **Trilha de Auditoria (*Audit Log*)**:
   - Visualização da tabela cronológica irrevogável de todos os eventos críticos do ateliê.
6. **Manutenção & Backup**:
   - **Exportar Backup JSON**: Download completo de todas as tabelas do sistema em 1 arquivo.
   - **Restaurar Backup**: Importação de arquivo JSON para restauração de dados.
   - **Reset de Fábrica**: Botão protegido por diálogo de confirmação que limpa o cache local e retorna aos dados iniciais semente.

---

## 5. Componentes Transversais & Infraestrutura de Experiência

### 5.1 Barra de Comandos Global (`CommandPalette.tsx` / `Ctrl+K`)
Inspirada nos melhores softwares modernos do mundo, pressionar `Ctrl+K` (ou `Cmd+K` no Mac) abre a qualquer momento um modal flutuante centralizado:
- Permite buscar qualquer módulo, cliente, produto ou atalho apenas digitando no teclado.
- Elimina o uso repetitivo do mouse, aumentando a produtividade de gestores experientes.

### 5.2 Cabeçalho Inteligente & Central de Notificações (`Header.tsx`)
- **Seletor de Unidade/Ateliê**: Permite alternar entre bancadas operacionais com 1 clique.
- **Menu de Ações Rápidas**: Atalhos rápidos para *Novo Pedido*, *Novo Cliente*, *Novo Insumo* e *Novo Orçamento*.
- **Sino de Notificações com Inbox Inteligente**: Exibe contadores de alertas não lidos, permitindo marcar individualmente ou em lote e limpar o histórico.
- **Badge de Status de Assinatura**: Informa os dias restantes do ciclo de acesso ativo.

### 5.3 Navegação Móvel de Bancada (`MobileBottomNav.tsx`)
Barra de navegação inferior que surge automaticamente em telas móveis, fixando os módulos mais utilizados no chão de fábrica (*Dashboard*, *Chão de Fábrica*, *Estoque*, *Pedidos* e *Menu Geral*).

### 5.4 Sistema de Notificações Flutuantes (`Toast.tsx`)
Motor de feedback imediato que notifica o usuário sobre o sucesso, falha ou processamento de qualquer ação (ex: *"Orçamento convertido com sucesso"*, *"Estoque atualizado"*, *"Arquivo PDF baixado"*).

---

## 6. Compêndio Matemático, Algorítmico e Fórmulas Oficiais

### 6.1 Fórmulas de Precificação e Dedução Contábil
A matemática financeira do ERP obedece ao princípio da **margem líquida sobre a receita bruta**:

$$\text{Preço Sugerido} = \frac{\text{Custo de Fabricação} + \text{Custos Fixos Indiretos Alocados}}{1 - \left(\frac{\text{Taxas Variáveis do Meio de Pagamento} + \text{Margem Líquida Alvo}}{100}\right)}$$

- **Proteção IEEE-754**: Todos os cálculos utilizam a função `roundCurrency(v)` implementada com proteção de precisão micrométrica:
  ```typescript
  export function roundCurrency(value: number): number {
    if (typeof value !== 'number' || isNaN(value) || !isFinite(value)) return 0;
    return Math.round((value + Number.EPSILON) * 100) / 100;
  }
  ```

### 6.2 Custo Médio Ponderado Móvel (CMPM)
Quando um novo lote de matéria-prima é comprado por um valor diferente do lote anterior, o ERP não descarta o histórico, mas recalcula o custo médio ponderado móvel:

$$\text{CMPM} = \frac{(\text{Estoque Físico Atual} \times \text{Custo Médio Anterior}) + (\text{Quantidade Comprada} \times \text{Novo Custo Unitário})}{\text{Estoque Físico Atual} + \text{Quantidade Comprada}}$$

### 6.3 Algoritmo de Falta Crítica de Insumos (*Shortfall*)
$$\text{Demanda Total}_j = \sum_{k \in \text{Pedidos Ativos}} (\text{Qtd do Produto}_k \times \text{Consumo do Insumo}_{j, k})$$
$$\text{Falta Real}_j = \max(0, \, \text{Demanda Total}_j - \text{Estoque Disponível}_j)$$

### 6.4 Rateio de Centavos em Parcelamentos Contábeis
Ao dividir um valor como R$ 100,00 em 3 parcelas, divisões convencionais geram três parcelas de R$ 33,33, resultando em R$ 99,99 e uma perda contábil de R$ 0,01. 
O motor `splitInstallments` do Ateliê Sagrado ERP resolve esse problema atribuindo a sobra de centavos na primeira parcela:
- **Parcela 1**: R$ 33,34
- **Parcela 2**: R$ 33,33
- **Parcela 3**: R$ 33,33
- **Total**: Exatamente R$ 100,00.

---

## 7. Considerações Finais & Manutenibilidade Futura

O **Ateliê Sagrado ERP** foi concebido não como um amontoado estático de telas, mas como um **organismo vivo e integrado**. Cada ação em um módulo reverbera harmoniosamente em todo o sistema:
- Uma compra de matéria-prima abastece o estoque, atualiza o custo médio, debita o contas a pagar e retira o insumo da lista de compras críticas.
- A aprovação de um orçamento reserva matérias-primas, agenda uma tarefa na bancada do artesão, projeta a receita no fluxo de caixa e atualiza os KPIs executivos do dashboard.

Este memorial descritivo serve como a bíblia de engenharia, arquitetura e negócio do software, documentando em profundidade o valor entregue aos artesãos e garantindo a perfeita rastreabilidade para manutenções, evoluções e auditorias futuras.
