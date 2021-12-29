import React, { useState } from 'react';
import { Dialog, DialogTitle, DialogContent, Grid, TextField, DialogActions, Button, Typography } from '@mui/material';
import request from '../helpers/myAxios'
import i18next from 'i18next';

import { Trans } from 'react-i18next';
import { useEffect } from 'react';
import { AxiosError } from 'axios';
import { useNotify } from './Notify/NotifyProvider';
import { makeStyles } from './hooks/makeStyles';

const useStyles = makeStyles()(() => ({
    root: {
        padding: '10px'
    },
}));

export interface ChangePasswordModalProps {
    open: boolean,
    userId?: string,
    onClose: () => void
}

const ChangePasswordModal = (props: ChangePasswordModalProps) => {
    const { classes } = useStyles();
    const notify = useNotify();
    const initialState = { oldPassword: '', newPassword: '', confirmPassword: '' };
    const [data, setData] = useState(initialState);
    const [errorMessage, setErrorMessage] = useState<string>('');
    const [errors, setErrors] = useState<string[]>([]);

    useEffect(() => {
        setData(initialState);
        setErrorMessage('');
        setErrors([]);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [props])

    const handleSave = () => {
        let newErrors: string[] = [];
        let errorMsg = '';
        if (!data.oldPassword) {
            newErrors.push('oldPassword');
            errorMsg = i18next.t('ChangePassword.msgFillAllField');
        }
        if (!data.newPassword) {
            newErrors.push('newPassword');
            errorMsg = i18next.t('ChangePassword.msgFillAllField');
        }
        if (!data.confirmPassword) {
            newErrors.push('confirmPassword');
            errorMsg = i18next.t('ChangePassword.msgFillAllField');
        }

        if (newErrors.length === 0 && data.newPassword !== data.confirmPassword) {
            newErrors.push('newPassword');
            newErrors.push('confirmPassword');
            errorMsg = i18next.t('ChangePassword.msgPasswordMustBeIdentical');
        }

        if (newErrors.length) {
            setErrorMessage(errorMsg);
            setErrors(newErrors);
            return;
        }
        request().post('/user/changepassword', { id: props.userId, oldPassword: data.oldPassword, newPassword: data.newPassword })
            .then(() => {

                notify.success(i18next.t('ChangePassword.msgPasswordChanged'));
                props.onClose();
                setErrorMessage('');
                setErrors([]);

            }).catch((err: AxiosError) => {
                setErrorMessage(err.response?.data.error);
            });
    }

    const isError = (id: string) => {
        return errors.includes(id);
    }

    const handleChange = (event: any) => {
        const newData: any = { ...data };
        newData[event.target.id] = event.target.value;
        setData(newData);
    }

    return (
        <Dialog open={props.open}>
            <DialogTitle id="form-dialog-title"><Trans i18nKey='ChangePassword.title' /></DialogTitle>
            <DialogContent className={classes.root}>
                <Grid container spacing={1}>
                    <Grid item xs={12}>
                        <TextField id="oldPassword" fullWidth type='password' label={i18next.t('ChangePassword.oldPassword')} size='small'
                            value={data.oldPassword} onChange={handleChange} variant="outlined" required error={isError('oldPassword')} />
                    </Grid>
                    <Grid item xs={12}>
                        <TextField id="newPassword" fullWidth type='password' label={i18next.t('ChangePassword.newPassword')} size='small'
                            value={data.newPassword} onChange={handleChange} variant="outlined" required error={isError('newPassword')} />
                    </Grid>
                    <Grid item xs={12}>
                        <TextField id="confirmPassword" fullWidth type='password' label={i18next.t('ChangePassword.confirmPassword')} size='small'
                            value={data.confirmPassword} onChange={handleChange} variant="outlined" required error={isError('confirmPassword')} />
                    </Grid>
                    <Grid item xs={12}>
                        <Typography variant='body2' color='error'>{errorMessage}</Typography>
                    </Grid>
                </Grid>
            </DialogContent>
            <DialogActions>
                <Button variant='contained' color='primary' onClick={handleSave}><Trans i18nKey='buttons.save' /></Button>
                <Button variant='outlined' color='primary' onClick={() => props.onClose()}><Trans i18nKey='buttons.cancel' /></Button>
            </DialogActions>
        </Dialog >
    )

}

export default ChangePasswordModal