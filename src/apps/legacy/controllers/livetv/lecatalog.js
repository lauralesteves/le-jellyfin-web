// LE Jellyfin: the "Catálogo" tab of Streaming (TV layout). See src/le/catalog.js.
import { createCatalog } from 'le/catalog';
import inputManager from 'scripts/inputManager';

export default function (view, params, tabContent) {
    const self = this;
    let catalog = null;
    let listening = false;

    function focus(elem) {
        if (!elem) return;
        import('components/focusManager').then(({ default: focusManager }) => {
            focusManager.focus(elem);
        });
    }

    // Back on the remote goes up one catalog level before it leaves the page. The player handles
    // its own Back (and marks the event handled) while it is open.
    function onInputCommand(evt) {
        if (evt.detail.command === 'back' && !evt.defaultPrevented && catalog?.back()) {
            evt.preventDefault();
        }
    }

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

    self.renderTab = function () {
        listenBack(true);
        if (!catalog) {
            catalog = createCatalog(tabContent.querySelector('.leCatalog'), {
                getUrl: (path) => ApiClient.getUrl(path),
                focus: focus
            });
        }
        catalog.show();
    };

    self.onShow = function () {
        listenBack(true);
        catalog?.show();
    };

    self.onHide = function () {
        listenBack(false);
    };

    self.destroy = function () {
        listenBack(false);
        catalog?.destroy();
    };
}
