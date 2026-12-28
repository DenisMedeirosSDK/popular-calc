import { defineConfig } from 'astro/config';

// Ao publicar, informe o endereço em `site`. Se ele não ficar na raiz do domínio, os links também precisam de `base`.
export default defineConfig({
  output: 'static',
});
