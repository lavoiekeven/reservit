import { Button, Dialog, DialogActions, DialogContent, DialogTitle, Grid2 as Grid, IconButton, Link, MenuItem, Stack, TextField, Typography } from '@mui/material';
import i18next from 'i18next';
import React, { useState } from 'react';
import request from '../../../../helpers/myAxios';

import moment from 'moment';
import { useEffect } from 'react';
import { Trans } from 'react-i18next';
import { PricingModel } from '../../../../types/PricingModel';
import { Customer, Reservation } from '../../../../types/Reservation';
import { Resource, ResourceType } from '../../../../types/Resource';
import { useNotify } from '../../../Notify/NotifyProvider';

import ClearIcon from '@mui/icons-material/Clear';
import TravelExploreIcon from '@mui/icons-material/TravelExplore';
import { DatePicker } from '@mui/x-date-pickers';
import { useConfirm } from '../../../modals/ConfirmModal';
import ResourceFinderModal from './ResourceFinderModal';
import { makeInvoice } from '../../../../helpers/InvoiceCreator';

export interface ReservationEditorModalProps {
    open?: boolean,
    onSave?: (reservation: Reservation) => void,
    onAbort?: () => void,
    editReservation?: Reservation | null,
    resourceTypes: ResourceType[]
    sellingModels: PricingModel[]
}

const ReservationEditorModal = (props: ReservationEditorModalProps) => {
    const notify = useNotify();
    const confirm = useConfirm();
    const emptyFormData: Reservation = {
        id: '',
        start_date: moment().startOf('day').toDate(),
        end_date: moment().startOf('day').add(1, 'd').toDate(),
        resource_id: '',
        resource_type_id: '',
        customer: {
            id: '',
            first_name: '',
            last_name: '',
            address1: '',
            address2: '',
            email: '',
            country: '',
            city: '',
            state: '',
            zipcode: '',
            phone: ''
        },
        payment_status: 'unpaid',
        card_ids: [],
        note: '',
        status: 'planning'
    }

    let defaultDuration = 1;
    if (props.editReservation) {
        defaultDuration = moment(props.editReservation.end_date).diff(moment(props.editReservation.start_date), 'days') + 1;
    }

    const [errors, setErrors] = useState<string[]>([]);
    const [formData, setFormData] = useState<Reservation>(emptyFormData);
    const [duration, setDuration] = useState<number>(defaultDuration);

    const [selectedResourceType, setSelectedResourceType] = useState<ResourceType | null>(null);
    const isEdition = (props.editReservation) ? true : false;
    const [openResourceFinder, setOpenResourceFinder] = useState(false);
    const [selectedResource, setSelectedResource] = useState<Resource | null>(null);

    const loadReservation = (reservation: Reservation) => {
        setFormData(reservation);

        let resourceType = props.resourceTypes.find(item => item.id === reservation.resource_type_id);
        setSelectedResourceType(resourceType ? resourceType : null);

        request().get('/api/resource/' + reservation.resource_id, {}).then((res) => {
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
    }, [props.editReservation])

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
        if (e)
            e.preventDefault();

        if (!formData.customer.first_name) {
            notify.error(i18next.t('ReservationEditorModal.msgFirstNameRequired'));
            return;
        }
        if (!formData.resource_id) {
            notify.error(i18next.t('ReservationEditorModal.msgResourceRequired'));
            return;
        }
        if (!formData.start_date) {
            notify.error(i18next.t('ReservationEditorModal.msgStartDateRequired'));
            return;
        }

        formData.start_date = moment(formData.start_date).startOf('day').format("YYYY-MM-DDTHH:mm:ssZ");
        formData.end_date = moment(formData.start_date).add(duration - 1, 'days').endOf('day').format("YYYY-MM-DDTHH:mm:ssZ");

        request().post('/api/reservation', formData).then((res) => {
            let reservation = formData;
            if (!reservation.id) {
                reservation.id = res.data.id;
            }
            if (props.onSave)
                props.onSave(reservation);

            notify.success(i18next.t(isEdition ? 'ReservationEditorModal.msgModified' : 'ReservationEditorModal.msgCreated'));
            handleClear();

        }).catch((err) => {
            notify.error(err.message);
        });
    }

    const handleDelete = () => {
        confirm({
            description: i18next.t('ReservationEditorModal.msgConfirmDelete'),
            confirmationText: i18next.t('buttons.yes'),
            cancellationText: i18next.t('buttons.no')
        }).then(() => {
            request().delete('/api/reservation/' + formData.id).then((res) => {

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
        let resourceType = props.resourceTypes.find(item => item.id === event.target.value);
        setSelectedResourceType(resourceType ? resourceType : null);
    }

    const handleFindResource = () => {
        setOpenResourceFinder(true);
    }

    const handleClearResource = () => {
        const newFormData: Reservation = {
            ...formData,
            resource_id: ''
        };
        setFormData(newFormData);
        setSelectedResource(null);
    }

    const handleSelectResource = (resource: Resource, pricingModel: PricingModel | null) => {
        const newFormData: Reservation = {
            ...formData,
            resource_id: resource.id as string,
            resource_type_id: resource.resource_type_id
        };

        if (pricingModel)
            newFormData.invoice = makeInvoice(duration, pricingModel);

        setFormData(newFormData);
        setSelectedResource(resource);
        setOpenResourceFinder(false);
    }

    const isError = (componentId: string, isRequired: boolean) => {
        if (isRequired)
            return errors.includes(componentId);
        return false;
    }



    const validateNumber = (value: any): any => {
        if (value === "")
            return "";
        if (value <= 0)
            return 1;
        return value;
    }

    const formatPrice = (price: number) => {
        return (price / 100).toFixed(2).replace('.', ',') + ' $';
    }

    return (
        <Dialog open={props.open ? true : false} fullWidth>
            <DialogTitle id="form-dialog-title">{isEdition ? <Trans i18nKey='ReservationEditorModal.titleEdit' /> : <Trans i18nKey='ReservationEditorModal.titleCreate' />}</DialogTitle>
            <DialogContent>
                <Grid container spacing={1} sx={{ mt: 1 }}>
                    <Grid size={{ xs: 12 }}>
                        <TextField name="resource_type_id" value={selectedResourceType?.id} label={i18next.t('ReservationEditorModal.resourceType')}
                            onChange={handleTypeChange} select fullWidth size='small'>
                            {props.resourceTypes.map(item => { return <MenuItem value={item.id}>{item.name}</MenuItem> })}
                        </TextField>
                    </Grid>
                    <Grid size={{ xs: 12 }} sx={{ pl: 1, backgroundColor: 'lightgreen' }}>
                        <Typography variant='overline'><Trans i18nKey='ReservationEditorModal.when' /></Typography>
                    </Grid>
                    <Grid size={{ xs: 6 }}>
                        <DatePicker openTo="month" views={['month', 'day']} slotProps={{ textField: { size: 'small', fullWidth: true } }}
                            label={i18next.t('ReservationEditorModal.startDate')} value={moment(formData.start_date)}
                            onChange={(newValue: any) => handleTypedDataChange('start_date', newValue)} format='YYYY-MM-DD'
                        />
                    </Grid>
                    <Grid size={{ xs: 6 }}>
                        <TextField id="outlined-basic" label={i18next.t('ReservationEditorModal.duration')}
                            variant="outlined" size='small' type='number'
                            fullWidth onChange={(event: any) => setDuration(validateNumber(event.target.value))} value={duration} />
                    </Grid>
                    <Grid size={{ xs: 12 }} sx={{ pl: 1, backgroundColor: 'lightgreen' }}>
                        <Typography variant='overline'><Trans i18nKey='ReservationEditorModal.what' /></Typography>
                    </Grid>
                    <Grid size={{ xs: 10 }} sx={{ border: 1, borderRadius: 1, p: 0.5, m: 0 }}>
                        <Typography variant='body1'>{formData.resource_id ? selectedResource?.name : ''}</Typography>
                    </Grid>
                    <Grid size={{ xs: 2 }}>
                        <Stack direction="row" spacing={1} sx={{ justifyContent: "flex-end", alignItems: "center" }}>
                            <IconButton sx={{ borderRadius: 1, border: 1, p: '4px' }} onClick={handleClearResource} disabled={formData.resource_id === ''}>
                                <ClearIcon />
                            </IconButton>
                            <IconButton sx={{ ml: 1, borderRadius: 1, border: 1, p: '4px' }} onClick={handleFindResource} disabled={formData.resource_id !== ''}>
                                <TravelExploreIcon />
                            </IconButton>
                        </Stack>
                    </Grid>
                    <Grid size={{ xs: 12 }} sx={{ pl: 1, backgroundColor: 'lightgreen' }}>
                        <Typography variant='overline'><Trans i18nKey='ReservationEditorModal.who' /></Typography>
                    </Grid>

                    <Grid size={{ xs: 6 }}>
                        <TextField name="customer.first_name" fullWidth label={i18next.t('Customer.first_name')} size='small'
                            value={(formData.customer as Customer).first_name} onChange={handleChange} variant="outlined" />
                    </Grid>
                    <Grid size={{ xs: 6 }}>
                        <TextField name="customer.last_name" fullWidth label={i18next.t('Customer.last_name')} size='small'
                            value={(formData.customer as Customer).last_name} onChange={handleChange} variant="outlined" />
                    </Grid>
                    <Grid size={{ xs: 12 }}>
                        <TextField name="customer.email" fullWidth label={i18next.t('Customer.email')} size='small'
                            value={(formData.customer as Customer).email} onChange={handleChange} variant="outlined" />
                    </Grid>
                    <Grid size={{ xs: 12 }}>
                        <TextField name="customer.phone" fullWidth label={i18next.t('Customer.phone')} size='small'
                            value={(formData.customer as Customer).phone} onChange={handleChange} variant="outlined" />
                    </Grid>
                    <Grid size={{ xs: 4 }}>
                        <TextField name="customer.zipcode" fullWidth label={i18next.t('Customer.zipcode')} size='small'
                            value={(formData.customer as Customer).zipcode} onChange={handleChange} variant="outlined" />
                    </Grid>
                    <Grid size={{ xs: 12 }} sx={{ pl: 1, backgroundColor: 'lightgreen' }}>
                        <Typography variant='overline' ><Trans i18nKey='ReservationEditorModal.price' /></Typography>
                    </Grid>

                    <Grid size={{ xs: 12 }}>
                        <Typography variant='subtitle2'>Sous-total :{formData.invoice ? formatPrice(formData.invoice.total_excluding_tax) : ''}</Typography>
                        <Typography variant='subtitle2'>Taxes :{formData.invoice ? formatPrice(formData.invoice.tax) : ''}</Typography>
                        <Typography variant='body2'>Total :{formData.invoice ? formatPrice(formData.invoice.total) : ''}</Typography>
                        {formData?.invoice?.hosted_invoice_url && <Link href={formData.invoice.hosted_invoice_url}>Facture: {formData.invoice?.number}</Link>}
                    </Grid>

                </Grid>
                <ResourceFinderModal open={openResourceFinder} resourceType={selectedResourceType}
                    onAbort={() => { setOpenResourceFinder(false); }} onSelect={handleSelectResource} startDate={formData.start_date}
                    duration={duration} />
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