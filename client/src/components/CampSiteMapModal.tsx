import { Box, Button, Dialog, DialogActions, DialogContent, DialogTitle, IconButton } from '@mui/material';
import i18next from 'i18next';
import React from 'react';

import map from '../images/campsite_map.png'; // Import using relative path
import { Trans } from 'react-i18next';
import { TransformComponent, TransformWrapper, useControls } from 'react-zoom-pan-pinch';

import ZoomInIcon from '@mui/icons-material/ZoomIn';
import ZoomOutIcon from '@mui/icons-material/ZoomOut';
import ZoomInMapIcon from '@mui/icons-material/ZoomInMap';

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
                <TransformWrapper
                    initialScale={1}
                    initialPositionX={0}
                    initialPositionY={0}
                >
                    {({ zoomIn, zoomOut, resetTransform, ...rest }) => (
                        <>
                            <Controls />
                            <TransformComponent>
                                <Box sx={{ height: 750 }}
                                    component="img"
                                    alt="CampingDomaineLavoie"
                                    src={map}
                                />
                            </TransformComponent>
                        </>
                    )}
                </TransformWrapper>

            </DialogContent>
            <DialogActions>
                <Button variant='outlined' color='primary' onClick={props.onAbort}><Trans i18nKey='Buttons.close' /></Button>
            </DialogActions>
        </Dialog >
    )
}

export default CampSiteMapModal
