# Caixa de entrada de mapas

Coloque aqui a resposta da IA com o JSON do mapa e o GitHub desenha sozinho, sem precisar do computador.

1. No site ou no app do GitHub, abra esta pasta (`mapas/specs/`) e toque em **Add file → Create new file**.
2. Dê um nome qualquer (ex.: `sessao-12-cais.json` ou `.txt`) e cole a resposta inteira da IA; o gerador acha o bloco JSON sozinho, inclusive vários mapas no mesmo arquivo.
3. **Commit changes** direto na `main`.
4. Em 1 a 3 minutos o mapa aparece em **Mestre → Mapas** (a aba **Actions** do repositório mostra o andamento). A versão de impressão em alta fica anexada à execução, em *Artifacts → mapas-hd*, por 14 dias.

Se o JSON tiver erro, a execução fica vermelha e o resumo dela traz a lista de problemas em português: copie e cole para a IA corrigir, depois edite o mesmo arquivo com o JSON novo e salve de novo.

Para redesenhar (por exemplo, depois de melhorar o gerador): Actions → **Gerar mapas** → *Run workflow*. Campo vazio redesenha os arquivos desta pasta; escreva `publicados` para redesenhar todos os mapas do site.
