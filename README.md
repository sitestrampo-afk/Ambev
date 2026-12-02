# Vila Bebidas

Catálogo estático em HTML, CSS e JavaScript. Abra `index.html` no navegador para conferir a loja. O carrinho fica salvo no navegador e o cliente revisa e envia a mensagem pelo WhatsApp. A loja confirma disponibilidade, entrega ou retirada durante o atendimento.

## Configurar a loja

- Em `catalogo.js`, preencha `loja.whatsapp` com o número comercial usando código do país, DDD e telefone, só com dígitos. Para o Brasil, comece com `55`.
- Substitua os produtos demonstrativos em `catalogo.js`. Mantenha um ID único por item e informe os preços em centavos. Por exemplo, `649` representa R$ 6,49.
- Coloque as fotos em `assets/` e atualize os caminhos relativos no catálogo. Se mudar a marca, ajuste o nome em `catalogo.js`, os textos em `index.html` e a imagem do banner em `assets/hero.webp`.

## Publicar no GitHub Pages

Envie os arquivos para o repositório. No GitHub, abra **Settings → Pages** e selecione **Deploy from a branch**, a branch **main** e a pasta **/ (root)**. Clique em **Save** e confira o endereço exibido pelo GitHub Pages. [Instruções do GitHub Pages](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site)
