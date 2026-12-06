import { ImageType } from '@jellyfin/sdk/lib/generated-client/models/image-type';
import { ItemFields } from '@jellyfin/sdk/lib/generated-client/models/item-fields';
import { getLiveTvApi } from '@jellyfin/sdk/lib/utils/api/live-tv-api';
import Box from '@mui/material/Box';
import { useQuery } from '@tanstack/react-query';
import React, { type FC, type MouseEvent, useCallback, useMemo, useState } from 'react';

import Cards from 'components/cardbuilder/Card/Cards';
import { CardShape } from 'components/cardbuilder/utils/shape';
import NoItemsMessage from 'components/common/NoItemsMessage';
import Loading from 'components/loading/LoadingComponent';
import ItemsContainer from 'elements/emby-itemscontainer/ItemsContainer';
import { useApi } from 'hooks/useApi';
import type { ItemDto } from 'types/base/models/item-dto';
import type { CardOptions } from 'types/cardOptions';

import ItemsView from './ItemsView';

/**
 * LE Jellyfin: the Live TV Channels tab grouped by the curated m3u's folders (group-title).
 * Jellyfin drops group-title, so the server's jellyfin-proxy serves the folders at
 * /le/groups.json as folder -> channel numbers (the m3u's tvg-chno, Jellyfin's ChannelNumber).
 * Without that file this falls back to the stock flat list (ItemsView).
 */
interface LeFolder {
    name: string;
    channels: string[];
}

const LeFoldersView: FC = () => {
    const { api, user, __legacyApiClient__ } = useApi();
    const [current, setCurrent] = useState<number | null>(null);
    const openFolder = useCallback((e: MouseEvent<HTMLButtonElement>) => {
        setCurrent(parseInt(e.currentTarget.dataset.index ?? '0', 10));
    }, []);
    const closeFolder = useCallback(() => setCurrent(null), []);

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

    if (groups.isPending) return <Loading />;
    // No groups.json (or an empty one): the stock channel list.
    if (!groups.data) return <ItemsView />;

    if (current === null) {
        return (
            <Box className='padded-bottom-page'>
                <div className='itemsContainer vertical-wrap padded-left padded-right'>
                    {groups.data.map((folder, index) => (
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
                                    <div className={`cardImageContainer coveredImage defaultCardBackground defaultCardBackground${(index % 5) + 1} cardContent`}>
                                        <span className='cardImageIcon material-icons folder' aria-hidden='true' />
                                    </div>
                                </div>
                                <div className='cardText cardTextCentered cardText-first'>{folder.name}</div>
                                <div className='cardText cardTextCentered cardText-secondary'>
                                    {folder.channels.length} {folder.channels.length === 1 ? 'canal' : 'canais'}
                                </div>
                            </div>
                        </button>
                    ))}
                </div>
            </Box>
        );
    }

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
        <Box className='padded-bottom-page'>
            <div className='sectionTitleContainer padded-left'>
                <button
                    type='button'
                    className='button-flat button-flat-mini sectionTitleTextButton leBtnFolders'
                    onClick={closeFolder}
                >
                    <span className='material-icons arrow_back' aria-hidden='true' />
                    <h2 className='sectionTitle sectionTitle-cards' style={{ display: 'inline-block', verticalAlign: 'middle', marginLeft: '.5em' }}>
                        {groups.data[current].name}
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
        </Box>
    );
};

export default LeFoldersView;
