// Reduz uma foto escolhida pelo usuário para avatar de token: recorte quadrado no centro, lado fixo, JPEG leve (~10 KB).
// Fica guardada como data URL dentro da ficha (avatar do jogador) ou dos dados do mestre (imagem do adversário).
export function reduzirImagem(arquivo, lado = 160, qualidade = 0.82) {
  return new Promise((ok, falha) => {
    if (!arquivo || !/^image\//.test(arquivo.type)) { falha(new Error("Escolha um arquivo de imagem.")); return; }
    const url = URL.createObjectURL(arquivo), img = new Image();
    img.onload = () => {
      const q = Math.min(img.naturalWidth, img.naturalHeight), cv = document.createElement("canvas");
      cv.width = cv.height = lado;
      const c = cv.getContext("2d");
      c.imageSmoothingQuality = "high";
      c.fillStyle = "#1d1a24"; c.fillRect(0, 0, lado, lado); // fundo para PNG transparente
      c.drawImage(img, (img.naturalWidth - q) / 2, (img.naturalHeight - q) / 2, q, q, 0, 0, lado, lado);
      URL.revokeObjectURL(url);
      ok(cv.toDataURL("image/jpeg", qualidade));
    };
    img.onerror = () => { URL.revokeObjectURL(url); falha(new Error("Não consegui abrir essa imagem.")); };
    img.src = url;
  });
}
