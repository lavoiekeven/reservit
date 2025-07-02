import { Box, Button, Dialog, DialogActions, DialogContent, DialogTitle, TextField, ToggleButton, ToggleButtonGroup } from '@mui/material';
import i18next from 'i18next';
import React, { useState } from 'react';
import request from '../../../../helpers/myAxios';

import { useEffect } from 'react';
import { Trans } from 'react-i18next';
import { Notification } from '../../../../types/Notification';
import { useNotify } from '../../../Notify/NotifyProvider';

export const UNIT_TYPE = ["mm", "cm", "m", "in", "ft"];
export const DATA_TYPE = ["boolean", "string", "number", "length", "surface", "volume", "combobox", "combobox_multiple"];

export interface NotificationEditorModalProps {
    open?: boolean,
    onSave?: (object: Notification) => void,
    onAbort?: () => void,
    editNotification?: Notification | null
}


const NotificationEditorModal = (props: NotificationEditorModalProps) => {
    const notify = useNotify();
    const emptyNotification: Notification = {
        type: 'confirmation',
        resource_type_id: '',
        subject: { fr: '', en: '' },
        content_html: { fr: '', en: '' },
        cc_email: '',
        sender_email: '',
    }

    const [notification, setNotification] = useState<Notification>(emptyNotification);
    const [preview, setPreview] = useState(true);
    const [lang, setLang] = useState<'fr' | 'en'>('fr');

    const isEdition = (props.editNotification) ? true : false;

    useEffect(() => {
        if (props.editNotification)
            setNotification(props.editNotification);
        else {
            handleClear();

            if (props.open) {
                request().get('/api/notification/template').then((res) => {
                    setNotification({ ...notification, content_html: { fr: res.data, en: res.data } });
                }).catch(() => {
                });
            }
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [props])

    const handleClear = () => {
        setNotification(emptyNotification);
    }

    const handleAbort = () => {
        if (props.onAbort)
            props.onAbort();
        handleClear();
    }

    const handleSubmit = (e: React.FormEvent | null) => {
        if (!notification.subject || !notification.subject.fr || !notification.subject.en) {
            notify.error(i18next.t('NotificationEditor.msgSubjectRequired'));
            return;
        }

        request().post('/api/notification', notification).then((res) => {
            if (!notification.id)
                notification.id = res.data.id;

            if (props.onSave)
                props.onSave(res.data);

            notify.success(i18next.t(isEdition ? 'NotificationEditor.msgNotificationModified' : 'NotificationEditor.msgNotificationCreated'));
            handleClear();

        }).catch((err) => {
            notify.error(err.message);
        });

        if (e)
            e.preventDefault();
    }

    const handleChange = (event: any) => {
        const newNotification: any = { ...notification };
        let key = event.target.id;
        if (!key)
            key = event.target.name;

        if (key === 'content_html') {
            if (lang === 'fr')
                newNotification.content_html.fr = event.target.value;
            else if (lang === 'en')
                newNotification.content_html.en = event.target.value;
        }
        else if (key === 'subject') {
            if (lang === 'fr')
                newNotification.subject.fr = event.target.value;
            else if (lang === 'en')
                newNotification.subject.en = event.target.value;
        }
        else
            newNotification[key] = event.target.value;

        setNotification(newNotification);
    }

    return (
        <Dialog open={props.open ? true : false} fullWidth maxWidth='lg'>
            <DialogTitle id="form-dialog-title">{isEdition ? <Trans i18nKey='NotificationEditor.titleEdit' /> : <Trans i18nKey='NotificationEditor.titleCreate' />}</DialogTitle>
            <DialogContent sx={{
                flexGrow: 1, // Ensures the content stretches
                display: 'flex',
                flexDirection: 'column',
                height: '100vh',
                p: 2,
            }}>
                {/*<Grid component="form" container spacing={1} alignItems='flex-start' justifyContent="center">
                    <Grid container spacing={1} size={12}>
                        <Grid size={12}>
                            <TextField id="name" fullWidth label={i18next.t('PolicyEditor.name')} size='small'
                                value={notification.name} onChange={handleChange} variant="filled" required />
                        </Grid>
                        <Grid size={12}>
                            <TextField id="description" fullWidth label={i18next.t('PolicyEditor.description')} size='small' multiline
                                rows={2} value={notification.description} onChange={handleChange} variant="filled" />
                        </Grid>
                        <Grid size={12}>
                        </Grid>
                    </Grid>
                </Grid>*/}


                <TextField id="sender_email" fullWidth label={i18next.t('NotificationEditor.senderEmail')} size='small'
                    value={notification.sender_email} onChange={handleChange} variant="outlined" sx={{ mt: 1 }} />
                <TextField id="cc_email" fullWidth label={i18next.t('NotificationEditor.ccEmail')} size='small'
                    value={notification.cc_email} onChange={handleChange} variant="outlined" sx={{ my: 1 }}
                />
                <Box sx={{ borderBottom: 2, borderColor: 'divider' }}>
                    <ToggleButtonGroup
                        color="primary"
                        value={lang}
                        exclusive
                        onChange={(_e, value) => setLang(value)}
                        aria-label="Platform"
                        size='small'>
                        <ToggleButton value="fr">{i18next.t("NotificationEditor.french")}</ToggleButton>
                        <ToggleButton value="en">{i18next.t("NotificationEditor.english")}</ToggleButton>
                    </ToggleButtonGroup>
                </Box>
                <Box
                    sx={{
                        flexGrow: 1, // Ensures the Box fills available space
                        bgcolor: 'background.default',
                        p: 2,
                        border: '1px solid grey',
                    }}
                >
                    <TextField id="subject" fullWidth label={i18next.t('NotificationEditor.subject')} size='small'
                        value={lang === 'fr' ? notification.subject.fr : notification.subject.en} onChange={handleChange} variant="outlined"
                        sx={{ my: 1 }} />

                    {(preview ?
                        <div
                            style={{ border: '1px solid #ccc', padding: '10px' }}
                            dangerouslySetInnerHTML={{ __html: lang === 'fr' ? notification.content_html.fr : notification.content_html.en }}
                        />

                        :
                        <TextField id="content_html" fullWidth label={i18next.t('NotificationEditor.content')} size='small' multiline
                            value={lang === 'fr' ? notification.content_html.fr : notification.content_html.en} onChange={handleChange} variant="filled" slotProps={{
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
                <div style={{ flexGrow: 1 }} />
                <Button variant='contained' color='primary' onClick={handleSubmit}>{isEdition ? <Trans i18nKey='Buttons.edit' /> : <Trans i18nKey='Buttons.create' />}</Button>
                <Button variant='outlined' color='primary' onClick={handleAbort}><Trans i18nKey='Buttons.cancel' /></Button>
            </DialogActions>
        </Dialog >
    )
}

export default NotificationEditorModal