import { ImageType } from '@jellyfin/sdk/lib/generated-client/models/image-type';
import { ItemFields } from '@jellyfin/sdk/lib/generated-client/models/item-fields';
import { getLiveTvApi } from '@jellyfin/sdk/lib/utils/api/live-tv-api';
import Box from '@mui/material/Box';
import { useQuery } from '@tanstack/react-query';
import React, { type FC, type MouseEvent, useCallback, useEffect, useMemo, useRef, useState } from 'react';

import Cards from 'components/cardbuilder/Card/Cards';
import { CardShape } from 'components/cardbuilder/utils/shape';
import NoItemsMessage from 'components/common/NoItemsMessage';
import Loading from 'components/loading/LoadingComponent';
import ItemsContainer from 'elements/emby-itemscontainer/ItemsContainer';
import { useApi } from 'hooks/useApi';
import globalize from 'lib/globalize';
import type { ItemDto } from 'types/base/models/item-dto';
import type { CardOptions } from 'types/cardOptions';
import { createCatalog } from 'le/catalog';
import { channelFolderImage } from 'le/channelFolders';

import ItemsView from './ItemsView';

/**
 * LE Jellyfin: the Live TV Channels tab grouped by the curated m3u's folders (group-title).
 * Jellyfin drops group-title, so the server's jellyfin-proxy serves the folders at
 * /le/groups.json as folder -> channel numbers (the m3u's tvg-chno, Jellyfin's ChannelNumber).
 * Without that file this falls back to the stock flat list (ItemsView).
 * Below the folders sits the Catálogo row (src/le/catalog.js); while a channel folder or a catalog
 * folder is open, the other one is hidden.
 */
interface LeFolder {
    name: string;
    channels: string[];
}

// A plain button: no browser border or background around the back arrow and the folder name.
const BACK_STYLE: React.CSSProperties = {
    background: 'none',
    border: 0,
    padding: '.3em 0',
    color: 'inherit',
    font: 'inherit',
    cursor: 'pointer',
    display: 'flex',
    alignItems: 'center'
};

const LeFoldersView: FC = () => {
    const { api, user, __legacyApiClient__ } = useApi();
    const [current, setCurrent] = useState<number | null>(null);
    const openFolder = useCallback((e: MouseEvent<HTMLButtonElement>) => {
        setCurrent(parseInt(e.currentTarget.dataset.index ?? '0', 10));
    }, []);
    const closeFolder = useCallback(() => setCurrent(null), []);
    const [ catalogDeep, setCatalogDeep ] = useState(false);
    const catalogRef = useRef<HTMLDivElement>(null);

    const groups = useQuery({
        queryKey: ['LeJellyfin', 'Groups', api?.basePath],
        queryFn: async () => {
            const response = await fetch(`${api?.basePath}/le/groups.json`, { cache: 'no-cache' });
            if (!response.ok) throw new Error(`HTTP ${response.status}`);
            const data = await response.json() as { folders?: LeFolder[] };
            return data.folders?.length ? data.folders : null;
        },
        enabled: !!api,
        retry: false
    });

    const channels = useQuery({
        queryKey: ['LeJellyfin', 'Channels', user?.Id],
        queryFn: async () => {
            if (!api || !user?.Id) return [];
            const response = await getLiveTvApi(api).getLiveTvChannels({
                userId: user.Id,
                fields: [ItemFields.PrimaryImageAspectRatio],
                enableImageTypes: [ImageType.Primary]
            });
            return (response.data.Items ?? []) as ItemDto[];
        },
        enabled: !!api && !!user?.Id && current !== null
    });

    const folderItems = useMemo(() => {
        if (current === null || !groups.data || !channels.data) return [];
        const byNumber = new Map(channels.data.map(channel => [channel.ChannelNumber, channel]));
        return groups.data[current].channels
            .map(number => byNumber.get(number))
            .filter((channel): channel is ItemDto => !!channel);
    }, [current, groups.data, channels.data]);

    const hasGroups = !!groups.data;
    useEffect(() => {
        if (!hasGroups || !catalogRef.current || !api) return;
        const base = api.basePath.replace(/\/$/, '');
        const catalog = createCatalog(catalogRef.current, {
            getUrl: (path: string) => `${base}/${path}`,
            onChange: setCatalogDeep
        });
        void catalog.show();
        return () => catalog.destroy();
    }, [ api, hasGroups ]);

    if (groups.isPending) return <Loading />;
    // No groups.json (or an empty one): the stock channel list.
    if (!groups.data) return <ItemsView />;

    return (
        <Box className='padded-bottom-page'>
            {!catalogDeep && renderChannels(groups.data)}
            <Box ref={catalogRef} className='padded-top' sx={{ display: current === null ? 'block' : 'none' }} />
        </Box>
    );

    function renderChannels(folders: LeFolder[]) {
        if (current === null) {
            return renderFolders(folders);
        }
        return renderFolder(folders[current]);
    }

    function renderFolders(folders: LeFolder[]) {
        return (
            <>
                <h2 className='sectionTitle sectionTitle-cards padded-left'>{globalize.translate('Channels')}</h2>
                <div className='itemsContainer vertical-wrap padded-left padded-right'>
                    {folders.map((folder, index) => (
                        <button
                            key={folder.name}
                            type='button'
                            className='card squareCard card-hoverable leFolder'
                            data-index={index}
                            onClick={openFolder}
                        >
                            <div className='cardBox cardBox-bottompadded'>
                                <div className='cardScalable'>
                                    <div className='cardPadder cardPadder-square' />
                                    {channelFolderImage(folder.name) ? (
                                        <div
                                            className='cardImageContainer coveredImage cardContent'
                                            style={{
                                                backgroundImage: `url('${channelFolderImage(folder.name)}')`,
                                                backgroundSize: 'cover',
                                                backgroundPosition: 'center'
                                            }}
                                        />
                                    ) : (
                                        <div className={`cardImageContainer coveredImage defaultCardBackground defaultCardBackground${(index % 5) + 1} cardContent`}>
                                            <span className='cardImageIcon material-icons folder' aria-hidden='true' />
                                        </div>
                                    )}
                                </div>
                                <div className='cardText cardTextCentered cardText-first'>{folder.name}</div>
                                <div className='cardText cardTextCentered cardText-secondary'>
                                    {folder.channels.length} {folder.channels.length === 1 ? 'canal' : 'canais'}
                                </div>
                            </div>
                        </button>
                    ))}
                </div>
            </>
        );
    }

    function renderFolder(folder: LeFolder) {
        const cardOptions: CardOptions = {
            shape: CardShape.Square,
            showTitle: true,
            centerText: true,
            coverImage: true,
            context: 'livetv',
            showDetailsMenu: true,
            showCurrentProgram: true,
            showCurrentProgramTime: true,
            serverId: __legacyApiClient__?.serverId()
        };

        return (
            <>
                <div className='sectionTitleContainer padded-left'>
                    <button
                        type='button'
                        className='button-flat button-flat-mini sectionTitleTextButton leBtnFolders'
                        style={BACK_STYLE}
                        onClick={closeFolder}
                    >
                        <span className='material-icons arrow_back' aria-hidden='true' />
                        <h2 className='sectionTitle sectionTitle-cards' style={{ display: 'inline-block', verticalAlign: 'middle', marginLeft: '.5em' }}>
                            {folder.name}
                        </h2>
                    </button>
                </div>
                {channels.isPending ? (
                    <Loading />
                ) : (
                    <ItemsContainer
                        className='vertical-wrap padded-left padded-right'
                        reloadItems={channels.refetch}
                    >
                        {folderItems.length ?
                            <Cards items={folderItems} cardOptions={cardOptions} /> :
                            <NoItemsMessage message='MessageNoItemsAvailable' />}
                    </ItemsContainer>
                )}
            </>
        );
    }
};

export default LeFoldersView;
