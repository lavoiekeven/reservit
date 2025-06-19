import { Box, Button, Dialog, DialogActions, DialogContent, DialogTitle, TextField, ToggleButton, ToggleButtonGroup, Typography } from '@mui/material';
import Grid from '@mui/material/Grid2';
import i18next from 'i18next';
import React, { useState } from 'react';
import request from '../../../../helpers/myAxios';
import Tabs from '@mui/material/Tabs';
import Tab from '@mui/material/Tab';

import { useEffect } from 'react';
import { Trans } from 'react-i18next';
import { Policy } from '../../../../types/PricingModel';
import { useNotify } from '../../../Notify/NotifyProvider';

import Markdown from 'react-markdown'

export const UNIT_TYPE = ["mm", "cm", "m", "in", "ft"];
export const DATA_TYPE = ["boolean", "string", "number", "length", "surface", "volume", "combobox", "combobox_multiple"];

export interface PolicyEditorModalProps {
    open?: boolean,
    onSave?: (object: Policy) => void,
    onAbort?: () => void,
    editPolicy?: Policy | null
}


const PolicyEditorModal = (props: PolicyEditorModalProps) => {
    const notify = useNotify();
    const emptyPolicy: Policy = {
        name: '',
        description: '',
        markdown_content: { fr: '', en: '' },
    }

    const [policy, setPolicy] = useState<Policy>(emptyPolicy);
    const [preview, setPreview] = useState(false);
    const [lang, setLang] = useState<'fr' | 'en'>('fr');

    const isEdition = (props.editPolicy) ? true : false;

    useEffect(() => {
        if (props.editPolicy)
            setPolicy(props.editPolicy);
        else
            handleClear();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [props])

    const handleClear = () => {
        setPolicy(emptyPolicy);
    }

    const handleAbort = () => {
        if (props.onAbort)
            props.onAbort();
        handleClear();
    }

    const handleSubmit = (e: React.FormEvent | null) => {
        if (!policy.name) {
            notify.error(i18next.t('PolicyEditor.msgNameRequired'));
            return;
        }

        request().post('/api/policy', policy).then((res) => {
            if (!policy.id)
                policy.id = res.data.id;

            if (props.onSave)
                props.onSave(res.data);

            notify.success(i18next.t(isEdition ? 'PolicyEditor.msgResourceModified' : 'PolicyEditor.msgResourceCreated'));
            handleClear();

        }).catch((err) => {
            notify.error(err.message);
        });

        if (e)
            e.preventDefault();
    }

    const handleChange = (event: any) => {
        const newPolicy: any = { ...policy };
        let key = event.target.id;
        if (!key)
            key = event.target.name;

        if (key === 'markdown_content') {
            if (lang === 'fr')
                newPolicy.markdown_content.fr = event.target.value;
            else if (lang === 'en')
                newPolicy.markdown_content.en = event.target.value;
        }
        else
            newPolicy[key] = event.target.value;

        setPolicy(newPolicy);
    }

    return (
        <Dialog open={props.open ? true : false} fullWidth maxWidth='lg'>
            <DialogTitle id="form-dialog-title">{isEdition ? <Trans i18nKey='PolicyEditor.titleEditResource' /> : <Trans i18nKey='PolicyEditor.titleCreateResource' />}</DialogTitle>
            <DialogContent sx={{
                flexGrow: 1, // Ensures the content stretches
                display: 'flex',
                flexDirection: 'column',
                height: '100vh',
                p: 2,
            }}>
                <Grid component="form" container spacing={1} alignItems='flex-start' justifyContent="center">
                    <Grid container spacing={1} size={12}>
                        <Grid size={12}>
                            <TextField id="name" fullWidth label={i18next.t('PolicyEditor.name')} size='small'
                                value={policy.name} onChange={handleChange} variant="filled" required />
                        </Grid>
                        <Grid size={12}>
                            <TextField id="description" fullWidth label={i18next.t('PolicyEditor.description')} size='small' multiline
                                rows={2} value={policy.description} onChange={handleChange} variant="filled" />
                        </Grid>
                        <Grid size={12}>
                        </Grid>
                    </Grid>

                </Grid>
                <Box
                    sx={{
                        flexGrow: 1, // Ensures the Box fills available space
                        bgcolor: 'background.default',
                        p: 2,
                        border: '1px solid grey',
                    }}
                >
                    <Box sx={{ borderBottom: 1, borderColor: 'divider' }}>
                        <ToggleButtonGroup
                            color="primary"
                            value={lang}
                            exclusive
                            onChange={(_e, value) => setLang(value)}
                            aria-label="Platform"
                            size='small'>
                            <ToggleButton value="fr">{i18next.t("PolicyEditor.french")}</ToggleButton>
                            <ToggleButton value="en">{i18next.t("PolicyEditor.english")}</ToggleButton>
                        </ToggleButtonGroup>
                    </Box>

                    {(preview ?
                        <Markdown>{lang === 'fr' ? policy.markdown_content.fr : policy.markdown_content.en}</Markdown>
                        :
                        <TextField id="markdown_content" fullWidth label={i18next.t('PolicyEditor.content')} size='small' multiline
                            value={lang === 'fr' ? policy.markdown_content.fr : policy.markdown_content.en} onChange={handleChange} variant="filled" slotProps={{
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
                    <Button variant='contained' onClick={() => setPreview(prev => { return !prev; })}><Trans i18nKey='Buttons.edit' /></Button>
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

export default PolicyEditorModal