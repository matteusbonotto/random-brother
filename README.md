# Comunhão Semanal

Aplicação web para gerar grupos semanais de comunhão entre pessoas cadastradas, com filtros por sexo, visualização individual e exportação dos grupos em PNG.

## ✨ Funcionalidades

- 👥 Geração automática de grupos com 2 ou 3 pessoas.
- ⚖️ Opção para formar pares somente com pessoas do mesmo sexo.
- 🔎 Filtros de visualização: todos, homens, mulheres, misturados e individual.
- 🧾 Gerenciamento de pessoas com cadastro, edição, ativação, inativação e exclusão.
- 💾 Persistência local usando `localStorage`.
- 🖼️ Exportação da visão completa, do grupo atual ou de cada grupo em imagem PNG.

## 🛠️ Tecnologias

- **HTML5**: estrutura da interface.
- **CSS3**: layout responsivo, estilos visuais e componentes.
- **JavaScript Vanilla**: regras de negócio, estado da aplicação e interações.
- **html2canvas**: geração de imagens PNG a partir dos grupos exibidos.
- **Font Awesome**: ícones de navegação e ações.

## 📁 Estrutura

```text
.
├── assets/
│   ├── css/
│   │   └── style.css
│   ├── data/
│   │   └── defaultPeople.js
│   ├── images/
│   │   └── logo.svg
│   └── js/
│       └── app.js
├── index.html
└── README.md
```

## 🚀 Como Usar

Abra o arquivo `index.html` no navegador.

Depois disso, você pode:

1. Clicar em **Gerar novos grupos**.
2. Usar os filtros de visualização.
3. Gerenciar pessoas no botão **Gerenciar pessoas**.
4. Exportar os resultados em PNG.

## 🧠 Organização do Código

O projeto foi organizado com nomes claros e em `camelCase` no JavaScript:

- `defaultPeople`: lista padrão de pessoas.
- `state.people`: pessoas carregadas na aplicação.
- `state.groups`: grupos gerados.
- `buildGroups()`: cria os grupos ativos.
- `renderGroupDisplay()`: renderiza a lista de grupos.
- `renderPeopleList()`: renderiza a área administrativa.

## 📌 Observações

As alterações feitas no gerenciamento de pessoas ficam salvas no navegador via `localStorage`. Para voltar à lista original, use o botão **Restaurar lista original** dentro do painel de gerenciamento.
