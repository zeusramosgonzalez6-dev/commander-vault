const SCRYFALL_NAMED_URL = "https://api.scryfall.com/cards/named?exact=";

function obtenerArteScryfall(cardData) {
  return (
    cardData.image_uris?.art_crop ||
    cardData.card_faces?.[0]?.image_uris?.art_crop ||
    null
  );
}

async function cargarComandanteEnTarjeta(faceElement) {
  const nombreComandante = faceElement.dataset.commander;
  if (!nombreComandante) return;

  const imgElement = faceElement.querySelector(".commander-art");
  if (!imgElement) return;

  try {
    const url = SCRYFALL_NAMED_URL + encodeURIComponent(nombreComandante);
    const respuesta = await fetch(url);

    if (!respuesta.ok) {
      throw new Error(`Scryfall respondió con estado ${respuesta.status}`);
    }

    const data = await respuesta.json();
    const artUrl = obtenerArteScryfall(data);
    if (!artUrl) return;

    imgElement.onload = () => {
      faceElement.classList.add("has-art");
    };

    imgElement.onerror = () => {
      faceElement.classList.remove("has-art");
    };

    imgElement.src = artUrl;
  } catch (error) {
    console.warn(`No se pudo cargar "${nombreComandante}":`, error.message);
  }
}