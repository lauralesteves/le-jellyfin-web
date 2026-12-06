// LE Jellyfin: the artwork of the Canais folders (groups.json names), 512 px webp. A folder
// without one keeps the folder icon.
import brasileirao from 'assets/img/le/canais/brasileirao.webp';
import desenhos from 'assets/img/le/canais/desenhos.webp';
import esportes from 'assets/img/le/canais/esportes.webp';
import estaduais from 'assets/img/le/canais/estaduais.webp';
import jogosDoDia from 'assets/img/le/canais/jogos-do-dia.webp';
import noticias from 'assets/img/le/canais/noticias.webp';
import tvAberta from 'assets/img/le/canais/tv-aberta.webp';
import variedades from 'assets/img/le/canais/variedades.webp';

const IMAGES = [
    ['JOGOS DO DIA', jogosDoDia],
    ['BRASILEIRAO', brasileirao],
    ['ESTADUAIS', estaduais],
    ['ESPORTES', esportes],
    ['TV ABERTA', tvAberta],
    ['DESENHOS', desenhos],
    ['NOTICIAS', noticias],
    ['VARIEDADES', variedades]
];

function key(name) {
    return String(name || '').trim().toUpperCase()
        .normalize('NFD').replace(/[̀-ͯ]/g, '');
}

/** The image URL for a Canais folder, or '' when it has none. */
export function channelFolderImage(name) {
    const k = key(name);
    const found = IMAGES.find(function (entry) {
        return entry[0] === k;
    });
    return found ? found[1] : '';
}
