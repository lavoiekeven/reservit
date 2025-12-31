import { Box, Button, Dialog, DialogActions, DialogContent, DialogTitle, IconButton, TextField } from '@mui/material';
import i18next from 'i18next';
import React, { useEffect, useState } from 'react';
import { Trans } from 'react-i18next';
import { Notification } from '../../../../types/Notification';
import { PlaceholdersInfoModal } from './PlaceHolderInfoModal';
import { Info } from "@mui/icons-material";

export interface NotificationEditorModalProps {
    open?: boolean,
    onSave?: (contentHtml: string) => void,
    onAbort?: () => void,
    notification?: Notification | null
}


const NotificationEditorModal = (props: NotificationEditorModalProps) => {
    const [showPlaceholdersInfo, setShowPlaceholdersInfo] = useState(false);
    const [contentHtml, setContentHtml] = useState<string | null>(props.notification ? props.notification.content_html : null);
    const [preview, setPreview] = useState(true);

    useEffect(() => {
        setContentHtml(props.notification ? props.notification.content_html : null);
    }, [props.notification]);

    const handleClear = () => {
        //setNotification(emptyNotification);
    }

    const handleAbort = () => {
        if (props.onAbort)
            props.onAbort();
        handleClear();
    }

    const handleSubmit = (e: React.FormEvent | null) => {
        if (props.onSave)
            props.onSave(contentHtml ?? "");
        handleClear();
    }

    return (
        <Dialog open={props.open ? true : false} fullWidth maxWidth='lg'>
            <DialogTitle id="form-dialog-title">{<Trans i18nKey='NotificationEditor.titleEdit' />}</DialogTitle>
            <DialogContent sx={{
                flexGrow: 1, // Ensures the content stretches
                display: 'flex',
                flexDirection: 'column',
                height: '100vh',
                p: 2,
            }}>
                <Box
                    sx={{
                        flexGrow: 1, // Ensures the Box fills available space
                        bgcolor: 'background.default',
                        p: 2,
                        border: '1px solid grey',
                    }}
                >
                    {(preview ?
                        <div
                            style={{ border: '1px solid #ccc', padding: '10px' }}
                            dangerouslySetInnerHTML={{ __html: contentHtml ?? '' }}
                        />

                        :
                        <TextField id="content_html" fullWidth label={i18next.t('NotificationEditor.content')} size='small' multiline
                            value={contentHtml} onChange={(e) => setContentHtml(e.target.value)} variant="filled" slotProps={{
                                input: {
                                    sx: {
                                        height: '100%', // Make the input fill the height
                                        alignItems: 'flex-start', // Align text at the top
                                        overflowY: 'auto', // Enable vertical scrolling
                                        display: 'block', // Ensure proper block-level layout
                                    },
                                },
                            }}
                            sx={{
                                height: '100%', // Make the TextField take the full height
                            }} />)}
                </Box>
            </DialogContent>
            <DialogActions>
                {preview ?
                    <Button variant='contained' onClick={() => setPreview(prev => { return !prev; })}><Trans i18nKey='Buttons.editContent' /></Button>
                    :
                    <Button variant='outlined' onClick={() => setPreview(prev => { return !prev; })}><Trans i18nKey='Buttons.preview' /></Button>
                }
                <IconButton onClick={() => setShowPlaceholdersInfo(true)} >
                    <Info />
                </IconButton>
                <div style={{ flexGrow: 1 }} />
                <Button variant='contained' color='primary' onClick={handleSubmit}>{<Trans i18nKey='Buttons.edit' />}</Button>
                <Button variant='outlined' color='primary' onClick={handleAbort}><Trans i18nKey='Buttons.cancel' /></Button>
            </DialogActions>
            <PlaceholdersInfoModal open={showPlaceholdersInfo} onClose={() => setShowPlaceholdersInfo(false)} />
        </Dialog >
    )
}

export default NotificationEditorModal