import { Padding } from '@mui/icons-material';
import { Box, CardMedia, Dialog, DialogContent, IconButton } from '@mui/material';
import React, { use, useEffect, useState } from 'react';

import CloseIcon from '@mui/icons-material/Close';

interface SafeImageZoomProps extends React.ImgHTMLAttributes<HTMLImageElement> {
    src: string;
    alt?: string;
}

const SafeImageZoom: React.FC<SafeImageZoomProps> = ({ src, alt = '', style, ...props }) => {
    const [visible, setVisible] = useState(true);
    const [open, setOpen] = useState(false);

    const handleError = () => {
        setVisible(false);
    };

    const handleOpen = () => {
        if (visible) setOpen(true);
    };

    const handleClose = () => {
        setOpen(false);
    };

    return (
        <>
            {visible && (
                <Box sx={{ pb: 0, pr: 1 }}>

                    <CardMedia
                        component="img"
                        height="160"
                        image={src}
                        onError={handleError}
                        onClick={handleOpen}
                        style={{ cursor: 'zoom-in', ...style }}
                        alt={alt}
                    />
                </Box>
            )}

            <Dialog open={open} onClose={handleClose} maxWidth="lg">
                <DialogContent sx={{ position: 'relative', p: 0 }}>
                    <IconButton
                        onClick={handleClose}
                        sx={{ position: 'absolute', top: 8, right: 8, zIndex: 1, color: 'white' }}
                    >
                        <CloseIcon />
                    </IconButton>
                    <Box
                        component="img"
                        src={src}
                        alt={alt}
                        sx={{
                            width: '100%',
                            height: 'auto',
                            maxHeight: '90vh',
                            objectFit: 'contain',
                            backgroundColor: 'black'
                        }}
                    />
                </DialogContent>
            </Dialog>
        </>
    );
};

export default SafeImageZoom;