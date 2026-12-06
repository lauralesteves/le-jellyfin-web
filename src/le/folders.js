// LE Jellyfin: names and icons for the IPTV panel's catalog folders. The panel sends them in
// capitals ("AMAZON PRIME VIDEO", "FICCAO/FANTASIA"); this gives each a readable name and either
// the streaming service's logo (dashboard-icons, Apache-2.0; Globoplay from Wikimedia Commons) or
// a Phosphor duotone icon. A folder not listed here keeps its own name and a generic icon.
// orderedGroups() sets the order Laura chose, in groups shown with a gap between them.
import appleTvPlus from 'assets/img/le/brands/apple-tv-plus.svg';
import crunchyroll from 'assets/img/le/brands/crunchyroll.svg';
import disneyPlus from 'assets/img/le/brands/disney-plus.svg';
import globoplay from 'assets/img/le/brands/globoplay.svg';
import hbo from 'assets/img/le/brands/hbo.svg';
import netflix from 'assets/img/le/brands/netflix.svg';
import paramountPlus from 'assets/img/le/brands/paramount-plus.svg';
import primeVideo from 'assets/img/le/brands/prime-video.svg';

// [panel name without accents, info]: a list, since the panel names are not identifier-like.
const SERIES = [
    ['NETFLIX', { name: 'Netflix', logo: netflix }],
    ['AMAZON PRIME VIDEO', { name: 'Prime Video', logo: primeVideo }],
    ['DISNEY+', { name: 'Disney+', logo: disneyPlus }],
    ['APPLETV+', { name: 'Apple TV+', logo: appleTvPlus }],
    ['GLOBOPLAY', { name: 'Globoplay', logo: globoplay }],
    ['HBO MAX', { name: 'HBO Max', logo: hbo }],
    ['PARAMOUNT+', { name: 'Paramount+', logo: paramountPlus }],
    ['STAR+', { name: 'Star+', icon: 'star' }],
    ['DISCOVERY+', { name: 'Discovery+', icon: 'globe-hemisphere-west' }],
    ['BRASIL PARALELO', { name: 'Brasil Paralelo', icon: 'flag-banner' }],
    ['SERIES TV', { name: 'Séries de TV', icon: 'television-simple' }],
    ['DORAMA', { name: 'Doramas', icon: 'flower-lotus' }],
    ['NOVELAS', { name: 'Novelas', icon: 'television' }],
    ['DESENHOS', { name: 'Desenhos', icon: 'smiley' }],
    ['CRUNCHYROLL', { name: 'Crunchyroll', logo: crunchyroll }],
    ['SHORTS', { name: 'Shorts', icon: 'device-mobile' }],
    ['SHOWS', { name: 'Shows', icon: 'microphone-stage' }]
];

const MOVIES = [
    ['LANCAMENTOS', { name: 'Lançamentos', icon: 'sparkle' }],
    ['LANCAMENTOS LEGENDADOS', { name: 'Lançamentos Legendados', icon: 'subtitles' }],
    ['ACAO', { name: 'Ação', icon: 'sword' }],
    ['ANIMACAO/INFANTIL', { name: 'Animação e infantil', icon: 'baby' }],
    ['COMEDIA', { name: 'Comédia', icon: 'mask-happy' }],
    ['DRAMA', { name: 'Drama', icon: 'mask-sad' }],
    ['ROMANCE', { name: 'Romance', icon: 'heart' }],
    ['GUERRA', { name: 'Guerra', icon: 'crosshair' }],
    ['SUSPENSE', { name: 'Suspense', icon: 'eye' }],
    ['FICCAO/FANTASIA', { name: 'Ficção e fantasia', icon: 'planet' }],
    ['DOCUMENTARIOS', { name: 'Documentários', icon: 'video-camera' }],
    ['FAROESTE', { name: 'Faroeste', icon: 'horse' }],
    ['TERROR', { name: 'Terror', icon: 'ghost' }],
    ['NACIONAIS', { name: 'Nacionais', icon: 'flag-banner' }],
    ['RELIGIOSOS', { name: 'Religiosos', icon: 'hands-praying' }],
    ['LEGENDADOS', { name: 'Legendados', icon: 'translate' }],
    ['MARVEL', { name: 'Marvel', icon: 'lightning' }],
    ['DC', { name: 'DC', icon: 'shield-chevron' }],
    ['ANIMES', { name: 'Animes', icon: 'shooting-star' }],
    ['UHD 4K', { name: '4K', icon: 'monitor' }],
    ['ESPECIAL DE NATAL', { name: 'Especial de Natal', icon: 'tree-evergreen' }],
    ['CINEMA', { name: 'Cinema', icon: 'popcorn' }],
    ['STAND-UP', { name: 'Stand-up', icon: 'microphone-stage' }],
    ['SHOWS NACIONAIS', { name: 'Shows nacionais', icon: 'music-notes' }],
    ['SHOWS INTERNACIONAIS', { name: 'Shows internacionais', icon: 'globe-hemisphere-west' }]
];

function key(name) {
    return String(name || '').trim().toUpperCase()
        .normalize('NFD').replace(/[̀-ͯ]/g, '');
}

function titleCase(name) {
    return String(name || '').trim().toLowerCase().replace(/(^|[\s/-])(\S)/g, function (m, sep, c) {
        return sep + c.toUpperCase();
    });
}

/** { name, logo?, icon } for a folder of kind 'movies' or 'series'. */
export function folderInfo(kind, rawName) {
    const k = key(rawName);
    const known = (kind === 'series' ? SERIES : MOVIES).find(function (entry) {
        return entry[0] === k;
    });
    if (known) return known[1];
    if (/LOLLAPALOOZA|THE TOWN|ROCK IN RIO|FESTIVAL/.test(key(rawName))) {
        return { name: titleCase(rawName), icon: 'confetti' };
    }
    return { name: titleCase(rawName), icon: kind === 'series' ? 'television-simple' : 'film-strip' };
}

// Groups for the Catálogo home: the folders named here first, in this order, each list a group;
// '*' is every other folder in alphabetical order. Unknown or missing names are skipped.
const ORDER = {
    series: [
        ['NETFLIX', 'AMAZON PRIME VIDEO', 'DISNEY+', 'HBO MAX', 'APPLETV+', 'PARAMOUNT+', 'CRUNCHYROLL', 'GLOBOPLAY'],
        ['*']
    ],
    movies: [
        ['CINEMA', 'LANCAMENTOS', 'LANCAMENTOS LEGENDADOS', 'UHD 4K'],
        ['LEGENDADOS', '*'],
        ['SHOWS NACIONAIS', 'SHOWS INTERNACIONAIS', 'LOLLAPALOOZA BRASIL 2025', 'THE TOWN 2025']
    ]
};

/**
 * The folders of kind 'movies' or 'series' as a list of groups, each a list of
 * { folder, index } (index: the folder's position in the panel's list).
 */
export function orderedGroups(kind, folders) {
    const plan = ORDER[kind] || [['*']];
    const entries = folders.map(function (folder, index) {
        return { folder: folder, index: index, key: key(folder.name), name: folderInfo(kind, folder.name).name };
    });
    const named = {};
    plan.forEach(function (group) {
        group.forEach(function (k) {
            named[k] = true;
        });
    });
    return plan.map(function (group) {
        const out = [];
        group.forEach(function (k) {
            if (k === '*') {
                entries.filter(function (e) {
                    return !named[e.key];
                }).sort(function (a, b) {
                    return a.name.localeCompare(b.name, 'pt-BR');
                }).forEach(function (e) {
                    out.push(e);
                });
            } else {
                entries.filter(function (e) {
                    return e.key === k;
                }).forEach(function (e) {
                    out.push(e);
                });
            }
        });
        return out;
    }).filter(function (group) {
        return group.length > 0;
    });
}
