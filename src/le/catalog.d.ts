export interface LeCatalog {
    show(): Promise<void>;
    back(): boolean;
    destroy(): void;
}

export function createCatalog(
    container: HTMLElement,
    options: {
        getUrl: (path: string) => string;
        focus?: (elem: Element | null) => void;
        onChange?: (deep: boolean) => void;
    }
): LeCatalog;
