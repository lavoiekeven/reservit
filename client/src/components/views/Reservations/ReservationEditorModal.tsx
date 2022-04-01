import React, { useState } from 'react';
import { Dialog, DialogTitle, DialogContent, Grid, TextField, DialogActions, Button, Box, Typography, Checkbox, FormControlLabel, MenuItem, IconButton } from '@mui/material';
import request from '../../../helpers/myAxios'
import i18next from 'i18next';

import { Trans } from 'react-i18next';
import { useNotify } from '../../Notify/NotifyProvider';
import { useEffect } from 'react';
import { IGate } from '../../../data/IGate';
import { IReservation } from '../../../data/IReservation';
import { makeStyles } from '../../hooks/makeStyles';
import { IResource, IResourceType } from '../../../data/IResource';
import { ISellingModel } from '../../../data/ISellingModel';
import { DatePicker, LocalizationProvider } from '@mui/lab';
import AdapterDateFns from '@mui/lab/AdapterDateFns';
import moment from 'moment';
import { Country, State, City } from 'country-state-city';

import ClearIcon from '@mui/icons-material/Clear';
import ImageSearchIcon from '@mui/icons-material/ImageSearch';
import TravelExploreIcon from '@mui/icons-material/TravelExplore';
import ResourceFinderModal from './ResourceFinderModal';
import { Schedule } from '@mui/icons-material';
import { makeBill } from '../../../helpers/BillingCalculator';
import { useConfirm } from '../../modals/ConfirmModal';

export interface ReservationEditorModalProps {
    open?: boolean,
    onSave?: (reservation: IReservation) => void,
    onAbort?: () => void,
    editReservation?: IReservation | null,
    resourceTypes: IResourceType[]
    sellingModels: ISellingModel[]
}

const ReservationEditorModal = (props: ReservationEditorModalProps) => {
    const notify = useNotify();
    const confirm = useConfirm();
    const emptyFormData: IReservation = {
        _id: '',
        scheduledDate: moment().startOf('day').toDate(),
        duration: 1,
        resource_id: '',
        resourceType_id: '',
        billingAddress: {
            _id: '',
            firstName: '',
            lastName: '',
            address1: '',
            address2: '',
            email: '',
            country: '',
            city: '',
            state: '',
            zipcode: '',
            phone: ''
        },
        paymentHistory: [],
        paymentStatus: 'unpaid',
        cardIds: [],
        note: '',
        bill: {
            itemLines: [],
            appliedTaxes: [],
            totalPriceBeforeTaxes: 0,
            totalPrice: 0
        },
        status: 'planning'
    }

    const [errors, setErrors] = useState<string[]>([]);
    const [formData, setFormData] = useState<IReservation>(emptyFormData);
    const [selectedResourceType, setSelectedResourceType] = useState<IResourceType | null>(null);
    const isEdition = (props.editReservation) ? true : false;
    const [openResourceFinder, setOpenResourceFinder] = useState(false);
    const [selectedResource, setSelectedResource] = useState<IResource | null>(null);
    const [selectedSellingModel, setSelectedSellingModel] = useState<ISellingModel | null>(null);

    const loadReservation = (reservation: IReservation) => {
        setFormData(reservation);

        let resourceType = props.resourceTypes.find(item => item._id === reservation.resourceType_id);
        setSelectedResourceType(resourceType ? resourceType : null);

        request().get('/resource/' + reservation.resource_id, {}).then((res) => {
            setSelectedResource(res.data);
        }).catch((err) => {
        });
    }

    useEffect(() => {
        if (!selectedResourceType && props.resourceTypes.length)
            setSelectedResourceType(props.resourceTypes[0])
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [props.resourceTypes])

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

        let newErrors: string[] = [];
        if (!formData.billingAddress.firstName)
            newErrors.push('firstName');
        if (!formData.resource_id)
            newErrors.push('resource_id');

        if (newErrors.length) {
            setErrors(newErrors);
            return;
        }

        request()['post']('/reservation', { reservation: formData }).then((res) => {
            let reservation = formData;
            if (!reservation._id) {
                reservation._id = res.data._id;
            }
            if (props.onSave)
                props.onSave(reservation);

            notify.success(i18next.t(isEdition ? 'ReservationEditorModal.msgModified' : 'ReservationEditorModal.msgCreated'));
            handleClear();

        }).catch((err) => {
            notify.error(err.message);
        });

        if (e)
            e.preventDefault();
    }

    const handleDelete = () => {
        confirm({
            description: i18next.t('ReservationEditorModal.msgConfirmDelete'),
            confirmationText: i18next.t('buttons.yes'),
            cancellationText: i18next.t('buttons.no')
        }).then(() => {
            request().delete('/reservation/' + formData._id).then((res) => {

                if (props.onAbort)
                    props.onAbort();

                notify.success(i18next.t('ReservationEditorModal.msgDeleted'));
                handleClear();

            }).catch((err) => {
                notify.error(err.message);
            });
        })
    }

    const handleChange = (event: any) => {
        const newFormData: any = { ...formData };
        let keys = event.target.name.split('.');
        if (keys.length === 0)
            keys = event.target.id.split('.');

        if (keys.length === 1)
            newFormData[keys[0]] = event.target.value;
        else if (keys.length === 2)
            newFormData[keys[0]][keys[1]] = event.target.value;
        setFormData(newFormData);
    }

    const handleTypedDataChange = (field: string, value: any) => {
        const newFormData: any = { ...formData };

        newFormData[field] = value;
        setFormData(newFormData);
    }

    const handleTypeChange = (event: any) => {
        let resourceType = props.resourceTypes.find(item => item._id === event.target.value);
        setSelectedResourceType(resourceType ? resourceType : null);
    }

    const handleFindResource = () => {
        setOpenResourceFinder(true);
    }

    const handleClearResource = () => {
        const newFormData: IReservation = {
            ...formData,
            resource_id: ''
        };
        setFormData(newFormData);
        setSelectedResource(null);
        setSelectedSellingModel(null)
    }

    const handleSelectResource = (resource: IResource, startDate: Date, duration: number, sellingModel: ISellingModel) => {
        const bill = makeBill(resource.name, startDate, duration, sellingModel);
        const newFormData: IReservation = {
            ...formData,
            resource_id: resource._id,
            resourceType_id: resource.resourceType_id,
            scheduledDate: startDate,
            duration: duration,
            bill: bill
        };
        setFormData(newFormData);
        setSelectedResource(resource);
        setOpenResourceFinder(false);
        setSelectedSellingModel(sellingModel);
    }

    const isError = (componentId: string, isRequired: boolean) => {
        if (isRequired)
            return errors.includes(componentId);
        return false;
    }

    const bill: any[] = [];
    if (formData.bill && formData.bill.itemLines.length) {
        bill.push(<Grid item xs={6} sx={{ border: 1 }}>
            <Typography variant='subtitle2'><Trans i18nKey='ReservationEditorModal.listItem' /></Typography>
        </Grid>);
        bill.push(<Grid item xs={2} sx={{ border: 1 }}>
            <Typography variant='subtitle2'><Trans i18nKey='ReservationEditorModal.count' /></Typography>
        </Grid>);
        bill.push(<Grid item xs={2} sx={{ border: 1 }}>
            <Typography variant='subtitle2'><Trans i18nKey='ReservationEditorModal.itemPrice' /></Typography>
        </Grid>);
        bill.push(<Grid item xs={2} sx={{ border: 1 }}>
            <Typography variant='subtitle2'><Trans i18nKey='ReservationEditorModal.sumPrice' /></Typography>
        </Grid>);

        formData.bill.itemLines.forEach(item => {
            bill.push(<Grid item xs={6}>
                <Typography variant='caption'>{item.label}</Typography>
            </Grid>);
            bill.push(<Grid item xs={2}>
                <Typography variant='caption'>{item.count}x</Typography>
            </Grid>);
            bill.push(<Grid item xs={2}>
                <Typography variant='caption'>{item.price}$</Typography>
            </Grid>);
            bill.push(<Grid item xs={2}>
                <Typography variant='caption'>{item.sumPrice}$</Typography>
            </Grid>);
        });

        formData.bill.appliedTaxes.forEach(item => {
            bill.push(<Grid item xs={6} />);
            bill.push(<Grid item xs={2} />);
            bill.push(<Grid item xs={2}>
                <Typography variant='caption'>({item.name})</Typography>
            </Grid>);
            bill.push(<Grid item xs={2}>
                <Typography variant='caption'>{item.price}$</Typography>
            </Grid>);
        });

        bill.push(<Grid item xs={6} sx={{ borderLeft: 1, borderTop: 1, borderBottom: 1 }}>
            <Typography variant='subtitle2'><Trans i18nKey='ReservationEditorModal.total' /></Typography>
        </Grid>);
        bill.push(<Grid item xs={2} sx={{ borderTop: 1, borderBottom: 1 }} />);
        bill.push(<Grid item xs={2} sx={{ borderTop: 1, borderBottom: 1 }} />);
        bill.push(<Grid item xs={2} sx={{ border: 1 }}>
            <Typography variant='caption'>{formData.bill.totalPrice}$</Typography>
        </Grid>);
    }

    return (
        <Dialog open={props.open ? true : false} fullWidth>
            <DialogTitle id="form-dialog-title">{isEdition ? <Trans i18nKey='ReservationEditorModal.titleEdit' /> : <Trans i18nKey='ReservationEditorModal.titleCreate' />}</DialogTitle>
            <DialogContent>
                <LocalizationProvider dateAdapter={AdapterDateFns}>
                    <Grid container spacing={1} sx={{ mt: 1 }}>
                        <Grid item xs={12}>
                            <TextField name="resourceType_id" value={selectedResourceType?._id} label={i18next.t('ReservationEditorModal.resourceType')}
                                onChange={handleTypeChange} select fullWidth size='small'>
                                {props.resourceTypes.map(item => { return <MenuItem value={item._id}>{item.name}</MenuItem> })}
                            </TextField>
                        </Grid>
                        <Grid item xs={12}>
                            <Typography variant='overline' color='primary'><Trans i18nKey='ReservationEditorModal.when' /></Typography>
                        </Grid>
                        <Grid item xs={6}>
                            <DatePicker disabled={formData.resource_id !== ''} openTo="month" views={['month', 'day']} label={i18next.t('ReservationEditorModal.startDate')} value={formData.scheduledDate}
                                onChange={(newValue) => handleTypedDataChange('scheduledDate', newValue)} inputFormat='yyyy-MM-dd'
                                renderInput={(params) => <TextField  {...params} fullWidth helperText={null} size='small' variant="filled" />}
                            />
                        </Grid>
                        <Grid item xs={6}>
                            <TextField disabled={formData.resource_id !== ''} name="duration" fullWidth label={i18next.t('ReservationEditorModal.duration')} size='small'
                                value={formData.duration} onChange={handleChange} variant="filled" />
                        </Grid>
                        <Grid item xs={12}>
                            <Typography variant='overline' color='primary'><Trans i18nKey='ReservationEditorModal.what' /></Typography>
                        </Grid>
                        <Grid item xs={10} sx={{ border: 1, borderRadius: 1 }}>
                            <Typography variant='h6'>{formData.resource_id ? selectedResource?.name : ''}</Typography>
                        </Grid>
                        <Grid item xs={2} sx={{ p: 1 }}>
                            <IconButton sx={{ borderRadius: 1, border: 1, p: '4px' }} onClick={handleClearResource} disabled={formData.resource_id === ''}>
                                <ClearIcon />
                            </IconButton>
                            <IconButton sx={{ ml: 1, borderRadius: 1, border: 1, p: '4px' }} onClick={handleFindResource} disabled={formData.resource_id !== ''}>
                                <TravelExploreIcon />
                            </IconButton>
                        </Grid>
                        <Grid item xs={12}>
                            <Typography variant='overline' color='primary'><Trans i18nKey='ReservationEditorModal.who' /></Typography>
                        </Grid>

                        <Grid item xs={6}>
                            <TextField name="billingAddress.firstName" fullWidth label={i18next.t('Address.firstName')} size='small'
                                value={formData.billingAddress.firstName} onChange={handleChange} variant="filled" />
                        </Grid>
                        <Grid item xs={6}>
                            <TextField name="billingAddress.lastName" fullWidth label={i18next.t('Address.lastName')} size='small'
                                value={formData.billingAddress.lastName} onChange={handleChange} variant="filled" />
                        </Grid>
                        <Grid item xs={12}>
                            <TextField name="billingAddress.address1" fullWidth label={i18next.t('Address.address1')} size='small'
                                value={formData.billingAddress.address1} onChange={handleChange} variant="filled" />
                        </Grid>
                        <Grid item xs={12}>
                            <TextField name="billingAddress.address2" fullWidth label={i18next.t('Address.address2')} size='small'
                                value={formData.billingAddress.address2} onChange={handleChange} variant="filled" />
                        </Grid>
                        <Grid item xs={4}>
                            <TextField name="billingAddress.country" fullWidth label={i18next.t('Address.country')} size='small'
                                value={formData.billingAddress.country} select onChange={handleChange} variant="filled" >
                                {Country.getAllCountries().map(item => { return <MenuItem value={item.isoCode}>{item.name}</MenuItem> })}
                            </TextField>
                        </Grid>
                        <Grid item xs={4}>
                            <TextField name="billingAddress.state" fullWidth label={i18next.t('Address.state')} size='small'
                                value={formData.billingAddress.state} select onChange={handleChange} variant="filled" disabled={!formData.billingAddress.country}>
                                {State.getStatesOfCountry(formData.billingAddress.country).map(item => { return <MenuItem value={item.isoCode}>{item.name}</MenuItem> })}
                            </TextField>
                        </Grid>
                        <Grid item xs={4}>
                            <TextField name="billingAddress.city" fullWidth label={i18next.t('Address.city')} size='small'
                                value={formData.billingAddress.city} select onChange={handleChange} variant="filled" disabled={!formData.billingAddress.state}>
                                {City.getCitiesOfState(formData.billingAddress.country, formData.billingAddress.state).map(item => { return <MenuItem value={item.name}>{item.name}</MenuItem> })}
                            </TextField>
                        </Grid>
                        <Grid item xs={4}>
                            <TextField name="billingAddress.zipcode" fullWidth label={i18next.t('Address.zipcode')} size='small'
                                value={formData.billingAddress.zipcode} onChange={handleChange} variant="filled" />
                        </Grid>
                        <Grid item xs={12}>
                            <Typography variant='overline' color='primary'><Trans i18nKey='ReservationEditorModal.price' /></Typography>
                        </Grid>
                        {bill}

                    </Grid>
                    <ResourceFinderModal open={openResourceFinder} resourceType={selectedResourceType}
                        onAbort={() => { setOpenResourceFinder(false); }} onSelect={handleSelectResource} scheduledDate={formData.scheduledDate}
                        duration={formData.duration} />
                </LocalizationProvider>
            </DialogContent>
            <DialogActions>
                {isEdition ? <Button variant='outlined' onClick={handleDelete}><Trans i18nKey='buttons.delete' /></Button> : null}
                <div style={{ flexGrow: 1 }} />
                <Button variant='contained' color='primary' onClick={handleSubmit}>{isEdition ? <Trans i18nKey='buttons.edit' /> : <Trans i18nKey='buttons.reserve' />}</Button>
                <Button variant='outlined' color='primary' onClick={handleAbort}><Trans i18nKey='buttons.cancel' /></Button>
            </DialogActions>
        </Dialog >
    )

}

export default ReservationEditorModal