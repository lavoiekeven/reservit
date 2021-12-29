import React, { useState } from 'react';
import { Dialog, DialogTitle, DialogContent, Grid, TextField, DialogActions, Button, Box, Typography, Checkbox, FormControlLabel } from '@mui/material';
import request from '../../../helpers/myAxios'
import i18next from 'i18next';

import { Trans } from 'react-i18next';
import { useNotify } from '../../Notify/NotifyProvider';
import { useEffect } from 'react';
import { IUser } from '../../../data/IUser';
import { IGate } from '../../../data/IGate';
import { IReservation } from '../../../data/IReservation';
import { makeStyles } from '../../hooks/makeStyles';

const useStyles = makeStyles()((theme) => ({
    root: {
        width: '100%',
        paddingTop: '10px'
    },
    search: {
        flex: 'auto',
        display: 'flex',
        padding: '8px',
        alignItems: 'center',
        justifyContent: 'flex-end'
    },
    filterButton: {
        marginLeft: '4px',
        marginRight: '4px'
    },
    datePicker: {
        padding: '0px',
        margin: '0px'
    },
    generalFields: {
        paddingTop: '8px'
    },
    customFields: {
        overflow: 'auto',
        height: '300px',
        width: '100%'
    },
    groupHeader: {
        padding: '0px'
    },
    locationGroup: {
        paddingTop: '67px'
    }
}));

export interface ReservationEditorModalProps {
    open?: boolean,
    onSave?: (gate: IGate) => void,
    onAbort?: () => void,
    editReservation?: IReservation | null
}

interface IFormData {
    _id?: string,
    name: string,
    location: string,
    url?: string,
}

const ReservationEditorModal = (props: ReservationEditorModalProps) => {
    const { classes } = useStyles();
    const notify = useNotify();
    const emptyFormData: IFormData = {
        _id: '', name: '', location: '', url: ''
    }

    const [errors, setErrors] = useState<string[]>([]);
    const [formData, setFormData] = useState<IFormData>(emptyFormData);
    const isEdition = (props.editReservation) ? true : false;

    const loadReservation = (reservation: IReservation) => {
        /*if (gate._id) {
            const formData: IFormData = {
                _id: gate._id,
                name: gate.name,
                location: gate.location ? gate.location : '',
                url: gate.url ? gate.url : ''
            };
            setFormData(formData);
        }*/

    }

    useEffect(() => {
        if (props.editReservation)
            loadReservation(props.editReservation);
        else
            handleClear();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [props])

    const handleClear = () => {
        setErrors([]);
        setFormData(emptyFormData);
    }

    const handleAbort = () => {
        if (props.onAbort)
            props.onAbort();
        handleClear();
    }

    const handleSubmit = (e: React.FormEvent | null) => {
        /*const gateToPost: IGate = {
            name: formData.name,
            location: formData.location,
            url: formData.url
        };

        if (formData._id)
            gateToPost._id = formData._id;

        let newErrors: string[] = [];
        if (!formData.name)
            newErrors.push('name');
        if (!formData.location)
            newErrors.push('location');

        if (newErrors.length) {
            setErrors(newErrors);
            return;
        }

        request()['post']('/gate', { gate: gateToPost }).then((res) => {
            let createdGate = gateToPost;
            if (!createdGate._id) {
                createdGate._id = res.data._id;
            }
            if (props.onSave)
                props.onSave(createdGate);

            notify.success(i18next.t(isEdition ? 'GateEditor.msgGateModified' : 'GateEditor.msgGateCreated'));
            handleClear();

        }).catch((err) => {
            notify.error(err.message);
        });

        if (e)
            e.preventDefault();*/
    }

    const handleChange = (event: any) => {
        const newFormData: any = { ...formData };
        newFormData[event.target.id] = event.target.value;
        setFormData(newFormData);
    }

    const handleStatusCheckChange = (event: any) => {
        const newFormData: any = { ...formData };
        newFormData[event.target.id] = event.target.checked ? 'enabled' : 'disabled';
        setFormData(newFormData);
    }

    const isError = (componentId: string, isRequired: boolean) => {
        if (isRequired)
            return errors.includes(componentId);
        return false;
    }

    return (
        <Dialog open={props.open ? true : false} fullWidth>
            <DialogTitle id="form-dialog-title">{isEdition ? <Trans i18nKey='GateEditor.titleEditGate' /> : <Trans i18nKey='GateEditor.titleCreateGate' />}</DialogTitle>
            <DialogContent className={classes.root}>
                <Grid component="form" container spacing={1} alignItems='flex-start' justifyContent="center">
                    <Grid container item xs={6}>
                        <Grid item xs={12}>
                            <Grid container spacing={1} className={classes.generalFields}>
                                <Grid item xs={12}>
                                    <TextField id="name" fullWidth label={i18next.t('GateEditor.name')} size='small'
                                        value={formData.name} onChange={handleChange} variant="outlined" required error={isError('name', true)} />
                                </Grid>
                                <Grid item xs={12}>
                                    <TextField id="location" fullWidth label={i18next.t('GateEditor.location')} size='small'
                                        value={formData.location} onChange={handleChange} variant="outlined" required error={isError('location', true)} />
                                </Grid>
                                <Grid item xs={12}>
                                    <TextField id="url" fullWidth label={i18next.t('GateEditor.url')} size='small'
                                        value={formData.url} onChange={handleChange} variant="outlined" required error={isError('url', true)} />
                                </Grid>
                            </Grid>
                        </Grid>
                    </Grid>
                </Grid>
            </DialogContent>
            <DialogActions>
                <Button variant='contained' color='primary' onClick={handleSubmit}>{isEdition ? <Trans i18nKey='buttons.edit' /> : <Trans i18nKey='buttons.create' />}</Button>
                <Button variant='outlined' color='primary' onClick={handleAbort}><Trans i18nKey='buttons.cancel' /></Button>
            </DialogActions>
        </Dialog >
    )

}

export default ReservationEditorModal