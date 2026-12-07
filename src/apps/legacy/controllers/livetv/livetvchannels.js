import cardBuilder from 'components/cardbuilder/cardBuilder';
import imageLoader from 'components/images/imageLoader';
import libraryBrowser from 'scripts/libraryBrowser';
import layoutManager from 'components/layoutManager';
import loading from 'components/loading/loading';
import inputManager from 'scripts/inputManager';
import * as userSettings from 'scripts/settings/userSettings';
import Events from 'utils/events';
import { setFilterStatus } from 'components/filterdialog/filterIndicator';
import globalize from 'lib/globalize';
import { createCatalog } from 'le/catalog';
import { channelFolderImage } from 'le/channelFolders';

import 'elements/emby-itemscontainer/emby-itemscontainer';

export default function (view, params, tabContent) {
    function getPageData() {
        if (!pageData) {
            pageData = {
                query: {
                    StartIndex: 0,
                    Fields: 'PrimaryImageAspectRatio'
                }
            };
        }

        if (userSettings.libraryPageSize() > 0) {
            pageData.query['Limit'] = userSettings.libraryPageSize();
        }

        return pageData;
    }

    function getQuery() {
        return getPageData().query;
    }

    function getChannelsHtml(channels) {
        return cardBuilder.getCardsHtml({
            items: channels,
            shape: 'square',
            showTitle: true,
            lazy: true,
            cardLayout: true,
            showDetailsMenu: true,
            showCurrentProgram: true,
            showCurrentProgramTime: true
        });
    }

    function renderChannels(context, result) {
        function onNextPageClick() {
            if (isLoading) {
                return;
            }

            if (userSettings.libraryPageSize() > 0) {
                query.StartIndex += query.Limit;
            }
            reloadItems(context).then(() => {
                window.scrollTo(0, 0);
            });
        }

        function onPreviousPageClick() {
            if (isLoading) {
                return;
            }

            if (userSettings.libraryPageSize() > 0) {
                query.StartIndex = Math.max(0, query.StartIndex - query.Limit);
            }
            reloadItems(context).then(() => {
                window.scrollTo(0, 0);
            });
        }

        const query = getQuery();

        for (const elem of context.querySelectorAll('.paging')) {
            elem.innerHTML = libraryBrowser.getQueryPagingHtml({
                startIndex: query.StartIndex,
                limit: query.Limit,
                totalRecordCount: result.TotalRecordCount,
                showLimit: false,
                updatePageSizeSetting: false,
                filterButton: false
            });
        }

        const html = getChannelsHtml(result.Items);
        const elem = context.querySelector('#items');
        elem.innerHTML = html;
        imageLoader.lazyChildren(elem);
        let i;
        let length;
        let elems;

        for (elems = context.querySelectorAll('.btnNextPage'), i = 0, length = elems.length; i < length; i++) {
            elems[i].addEventListener('click', onNextPageClick);
        }

        for (elems = context.querySelectorAll('.btnPreviousPage'), i = 0, length = elems.length; i < length; i++) {
            elems[i].addEventListener('click', onPreviousPageClick);
        }
    }

    function showFilterMenu(context) {
        import('components/filterdialog/filterdialog').then(({ default: FilterDialog }) => {
            const filterDialog = new FilterDialog({
                query: getQuery(),
                mode: 'livetvchannels',
                serverId: ApiClient.serverId()
            });
            Events.on(filterDialog, 'filterchange', function () {
                reloadItems(context);
            });
            filterDialog.show();
        });
    }

    function reloadItems(context) {
        loading.show();
        isLoading = true;
        const query = getQuery();
        setFilterStatus(context, query);

        const apiClient = ApiClient;
        query.UserId = apiClient.getCurrentUserId();
        return apiClient.getLiveTvChannels(query).then(function (result) {
            renderChannels(context, result);
            loading.hide();
            isLoading = false;

            import('components/autoFocuser').then(({ default: autoFocuser }) => {
                autoFocuser.autoFocus(context);
            });
        });
    }

    // LE Jellyfin: the Channels tab shows the curated m3u's folders (group-title), which Jellyfin
    // drops. The server's jellyfin-proxy serves them at /le/groups.json as folder -> channel numbers
    // (the m3u's tvg-chno, Jellyfin's ChannelNumber). Without that file the tab stays the flat list.
    function loadGroups() {
        return fetch(ApiClient.getUrl('le/groups.json'), { cache: 'no-cache' })
            .then(function (response) {
                if (!response.ok) {
                    throw new Error('HTTP ' + response.status);
                }
                return response.json();
            })
            .then(function (data) {
                return (data && data.folders && data.folders.length) ? data.folders : null;
            })
            .catch(function (err) {
                console.warn('[le] groups.json unavailable, showing the flat channel list', err);
                return null;
            });
    }

    function setFlatControls(context, visible) {
        for (const elem of context.querySelectorAll('.paging, .btnFilter-wrapper')) {
            elem.classList.toggle('hide', !visible);
        }
    }

    function getFolderHeaderHtml(title) {
        return '<div class="leFolderHeader sectionTitleContainer padded-left" style="width:100%;">'
            + '<button type="button" is="emby-button" class="button-flat button-flat-mini sectionTitleTextButton leBtnFolders" style="background:none;border:0;padding:.3em 0;color:inherit;font:inherit;cursor:pointer;display:flex;align-items:center;">'
            + '<span class="material-icons arrow_back" aria-hidden="true"></span>'
            + '<h2 class="sectionTitle sectionTitle-cards" style="display:inline-block;vertical-align:middle;margin-left:.5em;">'
            + escapeHtml(title) + '</h2></button></div>';
    }

    function escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }

    function renderFolders(context) {
        setFlatControls(context, false);
        const html = folders.map(function (folder, index) {
            const count = folder.channels.length;
            const image = channelFolderImage(folder.name);
            const art = image ?
                ' style="background-image:url(\'' + image + '\');background-size:cover;background-position:center;"' :
                '';
            return '<button type="button" class="card squareCard card-hoverable leFolder' + (layoutManager.tv ? ' show-focus' : '') + '" data-index="' + index + '">'
                + '<div class="cardBox cardBox-bottompadded">'
                + '<div class="cardScalable">'
                + '<div class="cardPadder cardPadder-square"></div>'
                + '<div class="cardImageContainer coveredImage defaultCardBackground defaultCardBackground' + ((index % 5) + 1) + ' cardContent"' + art + '>'
                + (image ? '' : '<span class="cardImageIcon material-icons folder" aria-hidden="true"></span>')
                + '</div></div>'
                + '<div class="cardText cardTextCentered cardText-first">' + escapeHtml(folder.name) + '</div>'
                + '<div class="cardText cardTextCentered cardText-secondary">' + count + (count === 1 ? ' canal' : ' canais') + '</div>'
                + '</div></button>';
        }).join('');
        const elem = context.querySelector('#items');
        elem.innerHTML = '<h2 class="sectionTitle sectionTitle-cards" style="width:100%;">'
            + escapeHtml(globalize.translate('Channels')) + '</h2>' + html;
        showCatalog(context);
        for (const button of elem.querySelectorAll('.leFolder')) {
            button.addEventListener('click', function () {
                openFolder(context, parseInt(button.getAttribute('data-index'), 10));
            });
        }
        focusFirst(context, lastFolderIndex);
    }

    function openFolder(context, index) {
        const folder = folders[index];
        currentFolder = index;
        lastFolderIndex = index;
        loading.show();
        isLoading = true;
        // All the channels in one call (the list is small) and matched by number, so the folder
        // keeps the m3u's order and always reflects the last rebuild (Jogos do Dia change daily).
        return ApiClient.getLiveTvChannels({
            UserId: ApiClient.getCurrentUserId(),
            Fields: 'PrimaryImageAspectRatio'
        }).then(function (result) {
            const byNumber = {};
            for (const channel of result.Items) {
                byNumber[channel.ChannelNumber] = channel;
            }
            const items = folder.channels.map(function (number) {
                return byNumber[number];
            }).filter(Boolean);
            const elem = context.querySelector('#items');
            elem.innerHTML = getFolderHeaderHtml(folder.name) + getChannelsHtml(items);
            setCatalogVisible(context, false);
            window.scrollTo(0, 0);
            imageLoader.lazyChildren(elem);
            elem.querySelector('.leBtnFolders').addEventListener('click', function () {
                closeFolder(context);
            });
            loading.hide();
            isLoading = false;
            focusFirst(context, 0, '.card:not(.leFolder)');
        }, function () {
            loading.hide();
            isLoading = false;
        });
    }

    function closeFolder(context) {
        currentFolder = null;
        renderFolders(context);
    }

    function focusFirst(context, index, selector) {
        import('components/focusManager').then(({ default: focusManager }) => {
            const cards = context.querySelectorAll(selector || '.leFolder');
            const target = cards[Math.min(index || 0, cards.length - 1)];
            if (target) {
                focusManager.focus(target);
            }
        });
    }

    // LE Jellyfin: the Catálogo row below Canais (src/le/catalog.js). While one of the two is
    // opened (a channel folder, or a catalog folder or series) the other one is hidden.
    function setCatalogVisible(context, visible) {
        context.querySelector('.leCatalog').classList.toggle('hide', !visible);
    }

    function showCatalog(context) {
        setCatalogVisible(context, true);
        if (!catalog) {
            catalog = createCatalog(context.querySelector('.leCatalog'), {
                getUrl: (path) => ApiClient.getUrl(path),
                focus: (elem) => focusElem(elem),
                onChange: (deep) => {
                    context.querySelector('#items').classList.toggle('hide', deep);
                }
            });
            catalog.show();
        }
    }

    function focusElem(elem) {
        if (!elem) return;
        import('components/focusManager').then(({ default: focusManager }) => {
            focusManager.focus(elem);
        });
    }

    // Back on the remote inside a folder (of channels or of the catalog) goes up one level
    // instead of leaving the page. The catalog player handles its own Back first.
    function onInputCommand(evt) {
        if (evt.detail.command !== 'back' || evt.defaultPrevented) return;
        if (folders && currentFolder !== null) {
            evt.preventDefault();
            closeFolder(tabContent);
        } else if (catalog?.back()) {
            evt.preventDefault();
        }
    }

    function showGroupsOrFlat(context) {
        return loadGroups().then(function (result) {
            folders = result;
            if (!folders) {
                setFlatControls(context, true);
                return reloadItems(context);
            }
            if (currentFolder !== null && currentFolder < folders.length) {
                return openFolder(context, currentFolder);
            }
            currentFolder = null;
            renderFolders(context);
        });
    }

    let pageData;
    const self = this;
    let isLoading = false;
    let folders = null;
    let currentFolder = null;
    let lastFolderIndex = 0;
    let catalog = null;
    tabContent.querySelector('.btnFilter').addEventListener('click', function () {
        showFilterMenu(tabContent);
    });

    function listenBack(enable) {
        if (enable !== listening) {
            listening = enable;
            if (enable) {
                inputManager.on(window, onInputCommand);
            } else {
                inputManager.off(window, onInputCommand);
            }
        }
    }

    let listening = false;

    self.renderTab = function () {
        listenBack(true);
        showGroupsOrFlat(tabContent);
    };

    self.onShow = function () {
        listenBack(true);
        // Coming back from a channel: reread, so a new rebuild shows up.
        showGroupsOrFlat(tabContent);
    };

    self.onHide = function () {
        listenBack(false);
    };

    self.destroy = function () {
        listenBack(false);
        catalog?.destroy();
    };
}
