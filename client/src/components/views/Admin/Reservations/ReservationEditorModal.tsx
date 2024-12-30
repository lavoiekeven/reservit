import { Button, Dialog, DialogActions, DialogContent, DialogTitle, Grid2 as Grid, IconButton, Link, MenuItem, Stack, TextField, Typography } from '@mui/material';
import i18next from 'i18next';
import React, { useState } from 'react';
import request from '../../../../helpers/myAxios';

import moment from 'moment';
import { useEffect } from 'react';
import { Trans } from 'react-i18next';
import { PricingModel } from '../../../../types/PricingModel';
import { Customer, PaymentStatus, Reservation } from '../../../../types/Reservation';
import { Resource, ResourceType } from '../../../../types/Resource';
import { useNotify } from '../../../Notify/NotifyProvider';

import ClearIcon from '@mui/icons-material/Clear';
import TravelExploreIcon from '@mui/icons-material/TravelExplore';
import { DatePicker } from '@mui/x-date-pickers';
import { useConfirm } from '../../../modals/ConfirmModal';
import ResourceFinderModal from './ResourceFinderModal';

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
    const emptyReservation: Reservation = {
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
    /*if (props.editReservation) {
        defaultDuration = moment(props.editReservation.end_date).diff(moment(props.editReservation.start_date), 'days') + 1;
    }*/

    const [reservation, setReservation] = useState<Reservation>(emptyReservation);
    const [duration, setDuration] = useState<number>(defaultDuration);

    const [selectedResourceType, setSelectedResourceType] = useState<ResourceType | null>(null);
    const isEdition = (props.editReservation) ? true : false;
    const [openResourceFinder, setOpenResourceFinder] = useState(false);
    const [selectedResource, setSelectedResource] = useState<Resource | null>(null);

    const loadReservation = (reservation: Reservation) => {
        setReservation(reservation);

        let resourceType = props.resourceTypes.find(item => item.id === reservation.resource_type_id);
        setSelectedResourceType(resourceType ? resourceType : null);

        setDuration(moment(reservation.end_date).diff(moment(reservation.start_date), 'days') + 1);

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

    useEffect(() => {

        if (selectedResource && duration && reservation.start_date) {

            if (props.open && reservation.payment_status != 'paid') {
                const params = {
                    resource_id: selectedResource?.id,
                    start_date: moment(reservation.start_date).startOf('day').format("YYYY-MM-DDTHH:mm:ss"),
                    duration: duration
                };

                request().get('/api/reservation/invoice', { params }).then((res) => {
                    setReservation(prev => {
                        return {
                            ...prev,
                            invoice: res.data
                        }
                    });
                }).catch((err) => {
                });
            }
        }

        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [selectedResource, duration])

    const handleClear = () => {
        setReservation(emptyReservation);
        setDuration(1);
    }

    const handleAbort = () => {
        if (props.onAbort)
            props.onAbort();
        handleClear();
    }

    const handleSubmit = (e: React.FormEvent | null) => {
        if (e)
            e.preventDefault();

        if (!reservation.customer.first_name) {
            notify.error(i18next.t('ReservationEditorModal.msgFirstNameRequired'));
            return;
        }
        if (!reservation.resource_id) {
            notify.error(i18next.t('ReservationEditorModal.msgResourceRequired'));
            return;
        }
        if (!reservation.start_date) {
            notify.error(i18next.t('ReservationEditorModal.msgStartDateRequired'));
            return;
        }

        reservation.start_date = moment(reservation.start_date).startOf('day').format("YYYY-MM-DDTHH:mm:ssZ");
        reservation.end_date = moment(reservation.start_date).add(duration - 1, 'days').endOf('day').format("YYYY-MM-DDTHH:mm:ssZ");

        request().post('/api/reservation', reservation).then((res) => {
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
            confirmationText: i18next.t('Buttons.yes'),
            cancellationText: i18next.t('Buttons.no')
        }).then(() => {
            request().delete('/api/reservation/' + reservation.id).then((res) => {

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
        const newFormData: any = { ...reservation };
        let keys = event.target.name.split('.');
        if (keys.length === 0)
            keys = event.target.id.split('.');

        if (keys.length === 1)
            newFormData[keys[0]] = event.target.value;
        else if (keys.length === 2)
            newFormData[keys[0]][keys[1]] = event.target.value;
        setReservation(newFormData);
    }

    const handleTypedDataChange = (field: string, value: any) => {
        const newFormData: any = { ...reservation };

        newFormData[field] = value;
        setReservation(newFormData);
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
            ...reservation,
            resource_id: ''
        };
        setReservation(newFormData);
        setSelectedResource(null);
    }

    const handleSelectResource = (resource: Resource, pricingModel: PricingModel | null) => {
        const newFormData: Reservation = {
            ...reservation,
            resource_id: resource.id as string,
            resource_type_id: resource.resource_type_id
        };

        setReservation(newFormData);
        setSelectedResource(resource);
        setOpenResourceFinder(false);
    }

    const validateNumber = (value: any): any => {
        if (value === "")
            return "";
        if (value <= 0)
            return 1;
        return value;
    }

    const formatPrice = (price?: number) => {
        if (price)
            return (price / 100).toFixed(2).replace('.', ',') + ' $';
        return 0;
    }

    const formatOrder = () => {
        let uiItems: any = [];
        if (reservation.invoice) {
            for (let item of reservation.invoice.lines.data) {
                uiItems.push(
                    <Grid size={{ xs: 12 }}>
                        <Typography variant='body2'>{item.description} : {formatPrice(item.amount_excluding_tax)}</Typography>
                    </Grid>
                )
            }

            uiItems.push(<Typography variant='body2' sx={{ borderTop: 1 }}>{i18next.t('ReservationEditorModal.subTotal') + " : " + formatPrice(reservation.invoice.total_excluding_tax)}</Typography>);
            uiItems.push(<Typography variant='body2' sx={{ borderTop: 1 }}>{i18next.t('ReservationEditorModal.taxes') + " : " + formatPrice(reservation.invoice.tax)}</Typography>);
            uiItems.push(<Typography variant='body2' sx={{ borderTop: 1 }}>{i18next.t('ReservationEditorModal.total') + " : " + formatPrice(reservation.invoice.total)}</Typography>);
            uiItems.push(<Typography variant='body2'>{i18next.t('ReservationEditorModal.amountRemaining') + " : " + formatPrice(reservation.invoice.amount_remaining)}</Typography>);
            if (reservation?.invoice?.hosted_invoice_url)
                uiItems.push(<Link href={reservation.invoice.hosted_invoice_url}>Facture: {reservation.invoice?.number}</Link>);

        }

        return uiItems;
    }

    return (
        <Dialog open={props.open ? true : false} maxWidth='md' fullWidth>
            <DialogTitle id="form-dialog-title">{isEdition ? <Trans i18nKey='ReservationEditorModal.titleEdit' /> : <Trans i18nKey='ReservationEditorModal.titleCreate' />}</DialogTitle>
            <DialogContent>
                <Grid container spacing={1}>
                    <Grid size={{ xs: 7 }}>
                        <Grid container spacing={1} sx={{ mt: 1, border: 1, p: 1, borderRadius: 1 }}>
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
                                <DatePicker slotProps={{ textField: { size: 'small', fullWidth: true } }}
                                    label={i18next.t('ReservationEditorModal.startDate')} value={moment(reservation.start_date)}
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
                                <Typography variant='body1'>{reservation.resource_id ? selectedResource?.name : ''}</Typography>
                            </Grid>
                            <Grid size={{ xs: 2 }}>
                                <Stack direction="row" spacing={1} sx={{ justifyContent: "flex-end", alignItems: "center" }}>
                                    <IconButton sx={{ borderRadius: 1, border: 1, p: '4px' }} onClick={handleClearResource} disabled={reservation.resource_id === ''}>
                                        <ClearIcon />
                                    </IconButton>
                                    <IconButton sx={{ ml: 1, borderRadius: 1, border: 1, p: '4px' }} onClick={handleFindResource} >
                                        <TravelExploreIcon />
                                    </IconButton>
                                </Stack>
                            </Grid>
                            <Grid size={{ xs: 12 }} sx={{ pl: 1, backgroundColor: 'lightgreen' }}>
                                <Typography variant='overline'><Trans i18nKey='ReservationEditorModal.who' /></Typography>
                            </Grid>

                            <Grid size={{ xs: 6 }}>
                                <TextField name="customer.first_name" fullWidth label={i18next.t('Customer.first_name')} size='small'
                                    value={(reservation.customer as Customer).first_name} onChange={handleChange} variant="outlined" required />
                            </Grid>
                            <Grid size={{ xs: 6 }}>
                                <TextField name="customer.last_name" fullWidth label={i18next.t('Customer.last_name')} size='small'
                                    value={(reservation.customer as Customer).last_name} onChange={handleChange} variant="outlined" />
                            </Grid>
                            <Grid size={{ xs: 12 }}>
                                <TextField name="customer.email" fullWidth label={i18next.t('Customer.email')} size='small'
                                    value={(reservation.customer as Customer).email} onChange={handleChange} variant="outlined" />
                            </Grid>
                            <Grid size={{ xs: 12 }}>
                                <TextField name="customer.phone" fullWidth label={i18next.t('Customer.phone')} size='small'
                                    value={(reservation.customer as Customer).phone} onChange={handleChange} variant="outlined" />
                            </Grid>
                            <Grid size={{ xs: 4 }}>
                                <TextField name="customer.zipcode" fullWidth label={i18next.t('Customer.zipcode')} size='small'
                                    value={(reservation.customer as Customer).zipcode} onChange={handleChange} variant="outlined" />
                            </Grid>
                        </Grid>
                    </Grid>
                    <Grid size={{ xs: 5 }}>
                        <Grid container spacing={1} sx={{ mt: 1, border: 1, p: 1, borderRadius: 1 }}>
                            <Grid size={{ xs: 12 }} sx={{ pl: 1, backgroundColor: 'lightgreen' }}>
                                <Typography variant='overline' ><Trans i18nKey='ReservationEditorModal.payment' /></Typography>
                            </Grid>
                            <TextField name="payment_status" value={reservation.payment_status} label={i18next.t('ReservationEditorModal.paymentStatus')}
                                onChange={e => setReservation(prev => { return { ...prev, payment_status: e.target.value as PaymentStatus }; })} select fullWidth size='small'>
                                <MenuItem value='paid'>{i18next.t('ReservationEditorModal.paid')}</MenuItem>
                                <MenuItem value='unpaid_with_deposit'>{i18next.t('ReservationEditorModal.unpaid_with_deposit')}</MenuItem>
                                <MenuItem value='unpaid'>{i18next.t('ReservationEditorModal.unpaid')}</MenuItem>
                                <MenuItem value='reimbursed'>{i18next.t('ReservationEditorModal.reimbursed')}</MenuItem>
                            </TextField>

                            <Grid size={{ xs: 12 }}>
                                {formatOrder()}
                            </Grid>
                        </Grid>

                    </Grid>
                </Grid>
                <ResourceFinderModal open={openResourceFinder} resourceType={selectedResourceType}
                    onAbort={() => { setOpenResourceFinder(false); }} onSelect={handleSelectResource} startDate={reservation.start_date}
                    duration={duration} />
            </DialogContent>
            <DialogActions>
                {isEdition ? <Button variant='outlined' onClick={handleDelete}><Trans i18nKey='Buttons.delete' /></Button> : null}
                <div style={{ flexGrow: 1 }} />
                <Button variant='contained' color='primary' onClick={handleSubmit}>{isEdition ? <Trans i18nKey='Buttons.edit' /> : <Trans i18nKey='Buttons.reserve' />}</Button>
                <Button variant='outlined' color='primary' onClick={handleAbort}><Trans i18nKey='Buttons.cancel' /></Button>
            </DialogActions>
        </Dialog >
    )

}

export default ReservationEditorModal