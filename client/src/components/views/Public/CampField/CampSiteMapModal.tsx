import { Box, Button, Dialog, DialogActions, DialogContent, DialogTitle, IconButton } from '@mui/material';
import i18next from 'i18next';
import React from 'react';

import map from '../../../../images/campsite_map.png'; // Import using relative path
import { Trans } from 'react-i18next';
import { TransformComponent, TransformWrapper, useControls } from 'react-zoom-pan-pinch';

import ZoomInIcon from '@mui/icons-material/ZoomIn';
import ZoomOutIcon from '@mui/icons-material/ZoomOut';
import ZoomInMapIcon from '@mui/icons-material/ZoomInMap';

import Zoom from 'react-medium-image-zoom'
import 'react-medium-image-zoom/dist/styles.css'

export interface CampSiteMapModalProps {
    open?: boolean
    onAbort?: () => void,
}

const Controls = () => {
    const { zoomIn, zoomOut, resetTransform } = useControls();

    return (
        <Box className="tools">
            <IconButton onClick={() => zoomIn()}><ZoomInIcon /></IconButton >
            <IconButton onClick={() => zoomOut()}><ZoomOutIcon /></IconButton >
            <IconButton onClick={() => resetTransform()}><ZoomInMapIcon /></IconButton >
        </Box>
    );
};

const CampSiteMapModal = (props: CampSiteMapModalProps) => {
    return (
        <Dialog open={props.open ? true : false} maxWidth='xl'>
            <DialogTitle id="form-dialog-title">
                {i18next.t('CampSiteMapModal.title')}
            </DialogTitle>
            <DialogContent sx={{ pt: 2, }} >
                <Zoom>
                    <Box
                        component="img"
                        sx={{
                            width: { xs: '100%', md: '850px' },
                        }}
                        alt="CampingDomaineLavoie"
                        src={map}
                    />

                </Zoom>

            </DialogContent>
            <DialogActions>
                <Button variant='outlined' color='primary' onClick={props.onAbort}><Trans i18nKey='Buttons.close' /></Button>
            </DialogActions>
        </Dialog >
    )
}

export default CampSiteMapModal
