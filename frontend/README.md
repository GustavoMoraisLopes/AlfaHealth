# Frontend ALFAS

Aplicação web desenvolvida com React e Vite. O ponto de entrada está em `src/main.jsx`; a página inicial e os estilos globais estão em `src/App.jsx` e `src/styles.css`.

## Rotas

A navegação usa React Router. A página inicial está em `/`, enquanto `/login` e `/registo` já estão disponíveis para implementação futura. Todas partilham o cabeçalho e o rodapé.

## Executar localmente

Requer Node.js e npm.

```bash
npm install
npm run dev
```

O Vite apresenta no terminal o endereço local da aplicação. Para validar a compilação de produção:

```bash
npm run build
npm run preview
```

O guia visual e os tokens partilhados estão em [`../docs/guia-estilo.md`](../docs/guia-estilo.md).