// LE Jellyfin: a minimal full-screen player for the Catálogo. The video comes straight from the
// IPTV panel (an mp4 URL), not through Jellyfin, so the Pi does no work. Works with the TV remote
// (through inputManager: Back closes, OK pauses, left/right seek) and with a mouse/keyboard.
import inputManager from 'scripts/inputManager';

const SEEK_SECONDS = 10;
let current = null;

function el(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text) node.textContent = text;
    return node;
}

function close() {
    if (!current) return;
    const { root, video, onCommand, onKey, onClose } = current;
    current = null;
    inputManager.off(window, onCommand);
    document.removeEventListener('keydown', onKey, true);
    try {
        video.pause();
        video.removeAttribute('src');
        video.load();
    } catch (err) {
        console.warn('[le] player cleanup', err);
    }
    root.parentNode?.removeChild(root);
    if (onClose) onClose();
}

function togglePause(video) {
    if (video.paused) {
        video.play();
    } else {
        video.pause();
    }
}

function seek(video, delta) {
    if (!isFinite(video.duration)) return;
    video.currentTime = Math.max(0, Math.min(video.duration - 1, video.currentTime + delta));
}

/**
 * Plays url full screen. onClose runs when the player closes (Back, Esc, the X button or the end).
 */
export function play(url, title, onClose) {
    close();

    const root = el('div', 'lePlayer');
    root.style.cssText = 'position:fixed;inset:0;top:0;left:0;right:0;bottom:0;z-index:99999;background:#000;';
    const video = el('video');
    video.style.cssText = 'width:100%;height:100%;background:#000;';
    video.setAttribute('autoplay', '');
    video.setAttribute('controls', '');
    video.setAttribute('playsinline', '');
    const bar = el('div');
    bar.style.cssText = 'position:absolute;top:0;left:0;right:0;padding:1.2em 1.5em;display:flex;align-items:center;'
        + 'background:linear-gradient(#000c,#0000);color:#fff;font-size:1.3em;transition:opacity .4s;';
    const closeBtn = el('button', 'paper-icon-button-light');
    closeBtn.type = 'button';
    closeBtn.setAttribute('title', 'Fechar');
    closeBtn.innerHTML = '<span class="material-icons close" aria-hidden="true"></span>';
    closeBtn.style.cssText = 'color:#fff;margin-right:1em;';
    bar.appendChild(closeBtn);
    bar.appendChild(el('div', null, title || ''));
    const message = el('div');
    message.style.cssText = 'position:absolute;inset:0;top:0;left:0;right:0;bottom:0;display:none;align-items:center;'
        + 'justify-content:center;color:#fff;font-size:1.5em;text-align:center;padding:2em;';
    root.appendChild(video);
    root.appendChild(bar);
    root.appendChild(message);
    document.body.appendChild(root);

    let hideTimer;
    function showBar() {
        bar.style.opacity = '1';
        clearTimeout(hideTimer);
        hideTimer = setTimeout(function () {
            if (!video.paused) bar.style.opacity = '0';
        }, 3000);
    }

    function onCommand(evt) {
        switch (evt.detail.command) {
            case 'back':
                evt.preventDefault();
                close();
                return;
            case 'select':
            case 'play':
            case 'pause':
            case 'playpause':
                evt.preventDefault();
                togglePause(video);
                break;
            case 'left':
            case 'rewind':
                evt.preventDefault();
                seek(video, -SEEK_SECONDS);
                break;
            case 'right':
            case 'fastforward':
                evt.preventDefault();
                seek(video, SEEK_SECONDS);
                break;
            case 'up':
            case 'down':
                evt.preventDefault();
                break;
            default:
                return;
        }
        showBar();
    }

    function onKey(evt) {
        if (evt.key === 'Escape' || evt.key === 'Backspace') {
            evt.preventDefault();
            evt.stopPropagation();
            close();
        } else if (evt.key === ' ') {
            evt.preventDefault();
            togglePause(video);
            showBar();
        }
    }

    current = { root, video, onCommand, onKey, onClose };
    inputManager.on(window, onCommand);
    document.addEventListener('keydown', onKey, true);
    closeBtn.addEventListener('click', close);
    root.addEventListener('mousemove', showBar);
    video.addEventListener('ended', close);
    video.addEventListener('error', function () {
        message.textContent = 'Não foi possível tocar este vídeo agora. Volte e tente outro.';
        message.style.display = 'flex';
        bar.style.opacity = '1';
    });
    video.src = url;
    showBar();
}

export function isOpen() {
    return !!current;
}
