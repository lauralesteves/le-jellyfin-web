
import ArrowDropDown from '@mui/icons-material/ArrowDropDown';
import Button from '@mui/material/Button/Button';
import Menu from '@mui/material/Menu/Menu';
import MenuItem from '@mui/material/MenuItem/MenuItem';
import Typography from '@mui/material/Typography';
import React, { FC, useCallback, useState } from 'react';
import { useLocation, useSearchParams } from 'react-router-dom';

import { LibraryRoutes } from 'apps/modern/features/libraries/constants/libraryRoutes';
import useCurrentTab from 'hooks/useCurrentTab';
import globalize from 'lib/globalize';

const LIBRARY_VIEW_MENU_ID = 'library-view-menu';
// LE Jellyfin: up to this many views show as buttons side by side instead of a dropdown, so
// Streaming's Canais and Catálogo are both in sight.
const INLINE_VIEWS_MAX = 3;

const LibraryViewMenu: FC = () => {
    const location = useLocation();
    const [ searchParams, setSearchParams ] = useSearchParams();
    const { activeTab } = useCurrentTab();

    const [ menuAnchorEl, setMenuAnchorEl ] = useState<null | HTMLElement>(null);
    const isMenuOpen = Boolean(menuAnchorEl);

    const onMenuButtonClick = useCallback((event: React.MouseEvent<HTMLElement>) => {
        setMenuAnchorEl(event.currentTarget);
    }, []);

    const onMenuClose = useCallback(() => {
        setMenuAnchorEl(null);
    }, []);

    const onInlineClick = useCallback((event: React.MouseEvent<HTMLElement>) => {
        searchParams.set('tab', event.currentTarget.dataset.index ?? '0');
        setSearchParams(searchParams);
    }, [ searchParams, setSearchParams ]);

    const currentRoute = LibraryRoutes.find(({ path }) => path === location.pathname);
    const currentTab = currentRoute?.views.find(({ index }) => index === activeTab);

    // LE Jellyfin: a single view (Streaming) needs no menu.
    if (!currentTab || !currentRoute || currentRoute.views.length < 2) return null;

    if (currentRoute.views.length <= INLINE_VIEWS_MAX) {
        return (
            <>
                {currentRoute.views.map(tab => (
                    <Button
                        key={tab.view}
                        variant='text'
                        size='large'
                        color='inherit'
                        data-index={tab.index}
                        onClick={onInlineClick}
                        aria-current={tab.index === currentTab.index ? 'page' : undefined}
                        sx={{
                            opacity: tab.index === currentTab.index ? 1 : 0.6,
                            borderBottom: 2,
                            borderColor: tab.index === currentTab.index ? 'primary.main' : 'transparent',
                            borderRadius: 0
                        }}
                    >
                        <Typography variant='h2' component='span'>
                            {globalize.translate(tab.label)}
                        </Typography>
                    </Button>
                ))}
            </>
        );
    }

    return (
        <>
            <Button
                variant='text'
                size='large'
                color='inherit'
                endIcon={<ArrowDropDown />}
                aria-controls={LIBRARY_VIEW_MENU_ID}
                aria-haspopup='true'
                onClick={onMenuButtonClick}
            >
                <Typography variant='h2' component='span'>
                    {globalize.translate(currentTab.label)}
                </Typography>
            </Button>

            <Menu
                anchorEl={menuAnchorEl}
                id={LIBRARY_VIEW_MENU_ID}
                keepMounted
                open={isMenuOpen}
                onClose={onMenuClose}
            >
                {currentRoute?.views.map(tab => (
                    <MenuItem
                        key={tab.view}
                        // eslint-disable-next-line react/jsx-no-bind
                        onClick={() => {
                            searchParams.set('tab', `${tab.index}`);
                            setSearchParams(searchParams);
                            onMenuClose();
                        }}
                        selected={tab.index === currentTab.index}
                    >
                        {globalize.translate(tab.label)}
                    </MenuItem>
                ))}
            </Menu>
        </>
    );
};

export default LibraryViewMenu;
