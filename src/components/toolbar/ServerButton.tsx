import Button from '@mui/material/Button/Button';
import React, { FC } from 'react';
import { Link } from 'react-router-dom';

import { useSystemInfo } from 'hooks/useSystemInfo';

import icon from 'assets/img/le/icon.png';

const ServerButton: FC = () => {
    // LE Jellyfin: the app name instead of the server's; still waits for the server like upstream.
    const { isPending } = useSystemInfo();

    return (
        <Button
            variant='text'
            size='large'
            color='inherit'
            startIcon={
                <img
                    src={icon}
                    alt=''
                    aria-hidden
                    style={{
                        maxHeight: '1.25em',
                        maxWidth: '1.25em'
                    }}
                />
            }
            component={Link}
            to='/'
        >
            {isPending ? '' : 'LE Jellyfin'}
        </Button>
    );
};

export default ServerButton;
