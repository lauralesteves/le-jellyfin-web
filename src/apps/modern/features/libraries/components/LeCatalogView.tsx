import Box from '@mui/material/Box';
import React, { type FC, useEffect, useRef } from 'react';

import { useApi } from 'hooks/useApi';
import { createCatalog } from 'le/catalog';

/**
 * LE Jellyfin: Streaming > Catálogo, the IPTV panel's movies and series. The catalog itself is
 * plain DOM shared with the TV layout (src/le/catalog.js); this only mounts it.
 */
const LeCatalogView: FC = () => {
    const { api } = useApi();
    const ref = useRef<HTMLDivElement>(null);

    useEffect(() => {
        if (!ref.current || !api) return;
        const base = api.basePath.replace(/\/$/, '');
        const catalog = createCatalog(ref.current, {
            getUrl: (path: string) => `${base}/${path}`
        });
        void catalog.show();
        return () => catalog.destroy();
    }, [api]);

    return <Box ref={ref} className='padded-bottom-page' />;
};

export default LeCatalogView;
