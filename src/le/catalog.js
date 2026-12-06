// LE Jellyfin: the "Catálogo" tab (Streaming > Catálogo). Movies and series of the IPTV panel,
// in the panel's folders. The lists come from the Pi (scripts/iptv-build-catalog, served by
// jellyfin-proxy at /le/catalog/ and /le/series/<id>); the video plays straight from the panel
// (see ./player). Plain DOM, so the TV layout (legacy) and the modern layout share it.
//
// Levels: home (movie and series folders) > folder (posters) > series (seasons) > season (episodes).
// It sits below Canais on the Streaming page; options.onChange(deep) tells the page when it leaves
// (or returns to) the home level, so the page can hide the channels meanwhile.
import { play, isOpen } from './player';

const PAGE = 60;

function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text == null ? '' : String(text);
    return div.innerHTML;
}

function getJson(url) {
    return fetch(url, { cache: 'no-cache' }).then(function (response) {
        if (!response.ok) throw new Error('HTTP ' + response.status);
        return response.json();
    });
}

function folderCard(index, name, sub, icon) {
    return '<button type="button" class="card squareCard card-hoverable leCatFolder" data-index="' + index + '">'
        + '<div class="cardBox cardBox-bottompadded"><div class="cardScalable">'
        + '<div class="cardPadder cardPadder-square"></div>'
        + '<div class="cardImageContainer coveredImage defaultCardBackground defaultCardBackground' + ((index % 5) + 1) + ' cardContent">'
        + '<span class="cardImageIcon material-icons ' + icon + '" aria-hidden="true"></span></div></div>'
        + '<div class="cardText cardTextCentered cardText-first">' + escapeHtml(name) + '</div>'
        + '<div class="cardText cardTextCentered cardText-secondary">' + escapeHtml(sub) + '</div>'
        + '</div></button>';
}

function posterCard(index, name, sub, image, icon) {
    const background = image ?
        ' style="background-image:url(\'' + encodeURI(image).replace(/'/g, '%27') + '\');background-size:cover;background-position:center;"' :
        '';
    return '<button type="button" class="card portraitCard card-hoverable leCatItem" data-index="' + index + '">'
        + '<div class="cardBox cardBox-bottompadded"><div class="cardScalable">'
        + '<div class="cardPadder cardPadder-portrait"></div>'
        + '<div class="cardImageContainer coveredImage defaultCardBackground defaultCardBackground' + ((index % 5) + 1) + ' cardContent"' + background + '>'
        + (image ? '' : '<span class="cardImageIcon material-icons ' + icon + '" aria-hidden="true"></span>')
        + '</div></div>'
        + '<div class="cardText cardTextCentered cardText-first">' + escapeHtml(name) + '</div>'
        + '<div class="cardText cardTextCentered cardText-secondary">' + escapeHtml(sub || ' ') + '</div>'
        + '</div></button>';
}

function moreCard() {
    return '<button type="button" class="card portraitCard card-hoverable leCatMore">'
        + '<div class="cardBox cardBox-bottompadded"><div class="cardScalable">'
        + '<div class="cardPadder cardPadder-portrait"></div>'
        + '<div class="cardImageContainer coveredImage defaultCardBackground defaultCardBackground1 cardContent">'
        + '<span class="cardImageIcon material-icons expand_more" aria-hidden="true"></span></div></div>'
        + '<div class="cardText cardTextCentered cardText-first">Mostrar mais</div>'
        + '<div class="cardText cardTextCentered cardText-secondary">&nbsp;</div>'
        + '</div></button>';
}

function rating(value) {
    const n = parseFloat(value);
    return n > 0 ? '★ ' + n.toFixed(1) : '';
}

/**
 * Renders the catalog into container. Returns { show, back, destroy }:
 * show() (re)draws the current level; back() goes up one level and returns false at the top.
 */
export function createCatalog(container, options) {
    const getUrl = options.getUrl; // path -> absolute URL on the Jellyfin server
    const focus = options.focus || function () { /* modern layout: no remote focus */ };
    const onChange = options.onChange || function () { /* nothing to sync */ };
    const stack = [{ level: 'home' }];
    let index = null;
    const lists = {};
    let destroyed = false;

    function top() {
        return stack[stack.length - 1];
    }

    function setLoading(text) {
        container.innerHTML = '<div class="padded-left padded-right" style="padding-top:2em;opacity:.7;">' + escapeHtml(text) + '</div>';
    }

    function header(title) {
        if (stack.length < 2) return '';
        return '<div class="sectionTitleContainer padded-left" style="width:100%;">'
            + '<button type="button" is="emby-button" class="button-flat button-flat-mini sectionTitleTextButton leCatBack">'
            + '<span class="material-icons arrow_back" aria-hidden="true"></span>'
            + '<h2 class="sectionTitle sectionTitle-cards" style="display:inline-block;vertical-align:middle;margin-left:.5em;">'
            + escapeHtml(title) + '</h2></button></div>';
    }

    function grid(html) {
        return '<div class="itemsContainer vertical-wrap padded-left padded-right">' + html + '</div>';
    }

    function bind(selector, handler) {
        container.querySelectorAll(selector).forEach(function (node) {
            node.addEventListener('click', function () {
                handler(parseInt(node.getAttribute('data-index'), 10), node);
            });
        });
        const backBtn = container.querySelector('.leCatBack');
        if (backBtn) backBtn.addEventListener('click', back);
    }

    function loadIndex() {
        if (index) return Promise.resolve(index);
        return getJson(getUrl('le/catalog/index.json')).then(function (data) {
            index = data;
            return data;
        });
    }

    function loadList(kind, id) {
        const key = kind + '/' + id;
        if (lists[key]) return Promise.resolve(lists[key]);
        return getJson(getUrl('le/catalog/' + kind + '/' + id + '.json')).then(function (data) {
            lists[key] = data;
            return data;
        });
    }

    function push(state) {
        stack.push(state);
        window.scrollTo(0, 0);
        show();
    }

    function renderHome() {
        setLoading('Carregando o catálogo…');
        return loadIndex().then(function (data) {
            if (destroyed) return;
            const movies = data.movies.map(function (f, i) {
                return folderCard(i, f.name, f.count + ' filmes', 'movie');
            }).join('');
            const series = data.series.map(function (f, i) {
                return folderCard(1000 + i, f.name, f.count + ' séries', 'tv');
            }).join('');
            // One row: the movie folders, then the series folders (icon and count tell them apart).
            container.innerHTML = '<h2 class="sectionTitle sectionTitle-cards padded-left">Catálogo</h2>'
                + grid(movies + series);
            bind('.leCatFolder', function (i, node) {
                top().focusIndex = Array.prototype.indexOf.call(container.querySelectorAll('.leCatFolder'), node);
                const kind = i >= 1000 ? 'series' : 'movies';
                const folder = kind === 'series' ? data.series[i - 1000] : data.movies[i];
                push({ level: 'folder', kind: kind, folder: folder, shown: PAGE });
            });
            // At home only after coming back from a folder: on arrival Canais has the focus.
            if (top().focusIndex !== undefined) refocus('.leCatFolder');
        });
    }

    function renderFolder(state) {
        setLoading('Carregando ' + state.folder.name + '…');
        return Promise.all([loadIndex(), loadList(state.kind, state.folder.id)]).then(function (results) {
            if (destroyed) return;
            const items = results[1];
            const shown = Math.min(state.shown, items.length);
            let html = '';
            for (let i = 0; i < shown; i++) {
                const it = items[i];
                const sub = state.kind === 'series' ? [it.y, rating(it.r)].filter(Boolean).join(' · ') : rating(it.r);
                html += posterCard(i, it.n, sub, it.p, state.kind === 'series' ? 'tv' : 'movie');
            }
            if (shown < items.length) html += moreCard();
            container.innerHTML = header(state.folder.name + ' (' + items.length + ')') + grid(html);
            bind('.leCatItem', function (i) {
                const it = items[i];
                state.focusIndex = i;
                if (state.kind === 'movies') {
                    play(index.base.movie + it.i + '.' + (it.e || 'mp4'), it.n, refocus);
                } else {
                    push({ level: 'series', serie: it });
                }
            });
            const more = container.querySelector('.leCatMore');
            if (more) {
                more.addEventListener('click', function () {
                    state.focusIndex = shown;
                    state.shown += PAGE;
                    renderFolder(state);
                });
            }
            refocus();
        });
    }

    function loadSeries(serie) {
        if (serie.info) return Promise.resolve(serie.info);
        return getJson(getUrl('le/series/' + serie.i)).then(function (data) {
            serie.info = data;
            return data;
        });
    }

    function seasonsOf(info) {
        const episodes = info.episodes || {};
        return Object.keys(episodes).sort(function (a, b) {
            return parseInt(a, 10) - parseInt(b, 10);
        }).map(function (number) {
            return { number: number, episodes: episodes[number] };
        });
    }

    function renderSeries(state) {
        setLoading('Carregando ' + state.serie.n + '…');
        return loadSeries(state.serie).then(function (info) {
            if (destroyed) return;
            const seasons = seasonsOf(info);
            if (seasons.length === 1) {
                // One season: straight to the episodes (and Back skips this level too).
                stack.pop();
                stack.push({ level: 'season', serie: state.serie, season: seasons[0], single: true });
                return show();
            }
            const html = seasons.map(function (s, i) {
                return folderCard(i, 'Temporada ' + s.number, s.episodes.length + ' episódios', 'video_library');
            }).join('');
            container.innerHTML = header(state.serie.n) + (html ? grid(html) : '<p class="padded-left">Nenhum episódio.</p>');
            bind('.leCatFolder', function (i) {
                state.focusIndex = i;
                push({ level: 'season', serie: state.serie, season: seasons[i] });
            });
            refocus('.leCatFolder');
        });
    }

    function renderSeason(state) {
        const serie = state.serie;
        const cover = serie.p;
        const html = state.season.episodes.map(function (ep, i) {
            const info = ep.info || {};
            const name = ep.title && !/^S\d+ ?E\d+$/i.test(ep.title.trim()) ?
                ep.title :
                'Episódio ' + (ep.episode_num || i + 1);
            const sub = (info.duration ? info.duration.replace(/^00:/, '') : '');
            return posterCard(i, name, sub, info.movie_image || cover, 'tv');
        }).join('');
        const title = serie.n + (state.single ? '' : ' · Temporada ' + state.season.number);
        container.innerHTML = header(title) + grid(html);
        bind('.leCatItem', function (i) {
            const ep = state.season.episodes[i];
            state.focusIndex = i;
            play(index.base.series + ep.id + '.' + (ep.container_extension || 'mp4'),
                serie.n + ' · T' + state.season.number + ' E' + (ep.episode_num || i + 1), refocus);
        });
        refocus();
        return Promise.resolve();
    }

    function refocus(selector) {
        const state = top();
        const cards = container.querySelectorAll(selector || '.leCatItem, .leCatMore');
        const target = cards[Math.min(state.focusIndex || 0, cards.length - 1)];
        if (target) focus(target);
    }

    function show() {
        const state = top();
        onChange(stack.length > 1);
        let job;
        if (state.level === 'home') job = renderHome();
        else if (state.level === 'folder') job = renderFolder(state);
        else if (state.level === 'series') job = renderSeries(state);
        else job = renderSeason(state);
        return job.catch(function (err) {
            console.warn('[le] catalog', err);
            container.innerHTML = header('Catálogo')
                + '<p class="padded-left padded-right">Não foi possível carregar o catálogo agora. Tente de novo em instantes.</p>';
            const backBtn = container.querySelector('.leCatBack');
            if (backBtn) backBtn.addEventListener('click', back);
        });
    }

    function back() {
        if (isOpen() || stack.length < 2) return false;
        // The one-season shortcut replaced the series level, so one pop is always one level up.
        stack.pop();
        show();
        return true;
    }

    return {
        show: show,
        back: back,
        destroy: function () {
            destroyed = true;
        }
    };
}
