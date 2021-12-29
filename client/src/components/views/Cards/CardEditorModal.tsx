import React, { useState } from 'react';
import { Dialog, DialogTitle, DialogContent, Grid, TextField, DialogActions, Button, Box, Typography, Checkbox, FormControlLabel } from '@mui/material';
import request from '../../../helpers/myAxios'
import i18next from 'i18next';

import { Trans } from 'react-i18next';
import { useNotify } from '../../Notify/NotifyProvider';
import { useEffect } from 'react';
import { IUser } from '../../../data/IUser';
import { makeStyles } from '../../hooks/makeStyles';

const useStyles = makeStyles()(() => ({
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

export interface UserEditorModalProps {
    open?: boolean,
    onSave?: (object: IUser) => void,
    onAbort?: () => void,
    editUser?: IUser | null
}

interface IFormData {
    _id: string,
    email: string,
    username: string,
    firstName: string,
    lastName: string,
    newPassword: string,
    newPasswordConfirm: string
}

const UserEditorModal = (props: UserEditorModalProps) => {
    const { classes } = useStyles();
    const notify = useNotify();
    const emptyFormData: IFormData = {
        _id: '', email: '', username: '', newPassword: '', newPasswordConfirm: '', firstName: 'user', lastName: 'enabled'

    }

    const [errors, setErrors] = useState<string[]>([]);

    const [formData, setFormData] = useState<IFormData>(emptyFormData);

    const isEdition = (props.editUser) ? true : false;

    const loadUser = (user: IUser) => {
        if (user._id) {
            const formData: IFormData = {
                _id: user._id,
                email: user.email,
                username: user.username ? user.username : '',
                firstName: user.firstName,
                lastName: user.lastName,
                newPassword: '',
                newPasswordConfirm: ''
            };
            setFormData(formData);
        }

    }

    useEffect(() => {
        if (props.editUser)
            loadUser(props.editUser);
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
        const userToPost: IUser = {
            email: formData.email,
            firstName: formData.firstName,
            lastName: formData.lastName,
            username: formData.username
        };

        if (formData._id)
            userToPost._id = formData._id;

        if (formData.newPassword)
            userToPost.newPassword = formData.newPassword;

        let newErrors: string[] = [];
        if (!formData.username)
            newErrors.push('username');
        if (!formData.email)
            newErrors.push('email');
        if ((formData.newPassword && formData.newPassword !== formData.newPasswordConfirm) || (!formData.newPassword && !props.editUser)) {
            newErrors.push('newPassword');
            newErrors.push('newPasswordConfirm');
        }

        if (newErrors.length) {
            setErrors(newErrors);
            return;
        }

        request()[isEdition ? 'put' : 'post']('/user', { user: userToPost }).then((res) => {
            let createdUser = userToPost;
            if (!createdUser._id) {
                createdUser._id = res.data._id;
            }
            if (props.onSave)
                props.onSave(createdUser);

            notify.success(i18next.t(isEdition ? 'UserEditor.msgUserModified' : 'UserEditor.msgUserCreated'));
            handleClear();

        }).catch((err) => {
            if (err?.response?.data?.error === 'Barcode already in use')
                notify.error(i18next.t('UserEditor.msgBarcodeInUse'));
            else
                notify.error(err.message);
        });

        if (e)
            e.preventDefault();
    }

    const handleChange = (event: any) => {
        const newFormData: any = { ...formData };
        switch (event.target.id) {
            case 'email':
            case 'username':
            case 'newPassword':
            case 'newPasswordConfirm':
            case 'firstName':
            case 'lastName':
                newFormData[event.target.id] = event.target.value;
                break;
            default:
                newFormData.customFields[event.target.id] = event.target.value;
                break;
        }
        setFormData(newFormData);
    }

    const handleStatusCheckChange = (event: any) => {
        const newFormData: any = { ...formData };
        newFormData.status = event.target.checked ? 'enabled' : 'disabled';
        setFormData(newFormData);
    }

    const isError = (componentId: string, isRequired: boolean) => {
        if (isRequired)
            return errors.includes(componentId);
        return false;
    }

    return (
        <Dialog open={props.open ? true : false} fullWidth maxWidth='md'>
            <DialogTitle id="form-dialog-title">{isEdition ? <Trans i18nKey='UserEditor.titleEditUser' /> : <Trans i18nKey='UserEditor.titleCreateUser' />}</DialogTitle>
            <DialogContent className={classes.root}>
                <Grid component="form" container spacing={1} alignItems='flex-start' justifyContent="center">
                    <Grid container item xs={6}>
                        <Grid item xs={12}>
                            <Typography className={classes.groupHeader} variant='overline' color='primary'><Trans i18nKey='UserEditor.general' /></Typography>
                            <Grid container spacing={1} className={classes.generalFields}>
                                <Grid item xs={12}>
                                    <TextField id="firstName" fullWidth label={i18next.t('UserEditor.firstName')} size='small'
                                        value={formData.firstName} onChange={handleChange} variant="outlined" required error={isError('firstName', true)} />
                                </Grid>
                                <Grid item xs={12}>
                                    <TextField id="lastName" fullWidth label={i18next.t('UserEditor.lastName')} size='small'
                                        value={formData.lastName} onChange={handleChange} variant="outlined" required error={isError('lastName', true)} />
                                </Grid>
                                <Grid item xs={12}>
                                    <TextField id="username" fullWidth label={i18next.t('UserEditor.username')} size='small'
                                        value={formData.username} onChange={handleChange} variant="outlined" required error={isError('username', true)} />
                                </Grid>
                                <Grid item xs={6}>
                                    <TextField id="newPassword" type='password' fullWidth label={i18next.t('UserEditor.newPassword')} size='small'
                                        value={formData.newPassword} onChange={handleChange} variant="outlined" required={props.editUser ? false : true} error={isError('newPassword', true)} />
                                </Grid>
                                <Grid item xs={6}>
                                    <TextField id="newPasswordConfirm" type='password' fullWidth label={i18next.t('UserEditor.newPasswordConfirm')} size='small'
                                        value={formData.newPasswordConfirm} onChange={handleChange} variant="outlined" required={props.editUser ? false : true} error={isError('newPasswordConfirm', true)} />
                                </Grid>
                                <Grid item xs={12}>
                                    <TextField id="email" fullWidth label={i18next.t('UserEditor.email')} size='small'
                                        value={formData.email} onChange={handleChange} variant="outlined" required error={isError('email', true)} />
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

export default UserEditorModal