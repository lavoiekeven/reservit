import { Button, Dialog, DialogActions, DialogContent, DialogTitle, Grid2 as Grid, IconButton, Link, MenuItem, Stack, TextField, Typography } from '@mui/material';
import i18next from 'i18next';
import React, { useState } from 'react';
import request from '../../../../helpers/myAxios';

import moment from 'moment';
import { useEffect } from 'react';
import { Trans } from 'react-i18next';
import { PricingModel } from '../../../../types/PricingModel';
import { Customer, LineItem, PaymentHistory, PaymentSource, PaymentStatus, Reservation } from '../../../../types/Reservation';
import { Resource, ResourceType } from '../../../../types/Resource';
import { useNotify } from '../../../Notify/NotifyProvider';

import RefreshIcon from '@mui/icons-material/Refresh';
import EditIcon from '@mui/icons-material/Edit';
import ClearIcon from '@mui/icons-material/Clear';
import TravelExploreIcon from '@mui/icons-material/TravelExplore';
import { DatePicker } from '@mui/x-date-pickers';
import { useConfirm } from '../../../modals/ConfirmModal';
import ResourceFinderModal from './ResourceFinderModal';
import LineItemEditorModal from './LineItemEditorModal';
import PayModal from './PayModal';

export interface ReservationEditorModalProps {
    open?: boolean;
    onSave?: (reservation: Reservation) => void;
    onAbort?: () => void;
    editReservation?: Reservation | null;
    resourceTypes: ResourceType[];
    sellingModels: PricingModel[];
    defaultResourceId?: string | null;
    defaultStartDate?: Date | null;
}

export interface ReservationEditorModalState {
    reservation: Reservation;
    duration: number;
    selectedResourceType: ResourceType | null;
    openResourceFinder: boolean;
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

    const emptyState = { reservation: emptyReservation, duration: defaultDuration, selectedResourceType: null, openResourceFinder: false }

    const [state, setState] = useState<ReservationEditorModalState>(emptyState);
    const [editLineItem, setEditLineItem] = useState<{ idx: any, lineItem: LineItem } | null>(null);
    const [showPayModal, setShowPayModal] = useState(false);
    const [showPaymentHistory, setShowPaymentHistory] = useState(false);


    useEffect(() => {
        if (props.open) {
            let newState = { ...state };
            if (props.editReservation?.id)
                newState.reservation = props.editReservation;

            if (newState.reservation.resource_type_id) {
                let resourceType = props.resourceTypes.find(item => item.id === newState.reservation.resource_type_id);
                state.selectedResourceType = resourceType ? resourceType : null;
            }
            else if (props.resourceTypes.length > 0 && props.resourceTypes[0].id) {
                newState.selectedResourceType = props.resourceTypes[0];
                newState.reservation.resource_type_id = props.resourceTypes[0].id;
            }

            if (props.defaultStartDate) {
                newState.reservation.start_date = props.defaultStartDate;
                newState.reservation.end_date = moment(newState.reservation.start_date).endOf('d').toDate();
            }

            if (newState.reservation.start_date && newState.reservation.end_date)
                newState.duration = moment(newState.reservation.end_date).diff(moment(newState.reservation.start_date), 'days') + 1;

            if (props.defaultResourceId)
                newState.reservation.resource_id = props.defaultResourceId;

            if (newState.reservation.resource_id) {
                request().get('/api/resource/' + newState.reservation.resource_id, {}).then((res) => {
                    handleSelectResource(res.data);
                    newState.reservation.resource_id = res.data.id;
                    newState.reservation.resource = res.data;
                    setState(newState);
                }).catch((err) => {
                });
            }
            else
                setState(newState);
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [props])

    const updateInvoice = () => {
        const params = {
            resource_id: state.reservation.resource?.id,
            start_date: moment(state.reservation.start_date).startOf('day').format("YYYY-MM-DDTHH:mm:ss"),
            duration: state.duration
        };

        request().get('/api/reservation/invoice', { params }).then((res) => {

            setState(prev => { return { ...prev, reservation: { ...prev.reservation, invoice: res.data } } });
        }).catch((err) => {
        });
    }

    useEffect(() => {

        if (state.reservation.resource && state.duration && state.reservation.start_date) {

            if (props.open && state.reservation.payment_status != 'paid' && state.reservation.payment_mode != 'manual') {
                updateInvoice();
            }
        }

        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [state.reservation.resource, state.duration])

    const handleClear = () => {
        setState(emptyState);
    }

    const handleAbort = () => {
        if (props.onAbort)
            props.onAbort();
        handleClear();
    }

    const saveReservation = (reservation: Reservation) => {
        request().post('/api/reservation', reservation).then((res) => {
            if (!reservation.id) {
                reservation.id = res.data.id;
            }
            if (props.onSave)
                props.onSave(reservation);

            notify.success(i18next.t(reservation.id ? 'ReservationEditorModal.msgModified' : 'ReservationEditorModal.msgCreated'));
            handleClear();

        }).catch((err) => {
            notify.error(err.message);
        });
    }

    const handleSubmit = (e: React.FormEvent | null) => {
        if (e)
            e.preventDefault();

        let reservation = { ...state.reservation };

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
        reservation.end_date = moment(reservation.start_date).add(state.duration - 1, 'days').endOf('day').format("YYYY-MM-DDTHH:mm:ssZ");

        request().get('/api/reservation/', {
            params: {
                resource_id: reservation.resource_id,
                start_date: { $lte: reservation.end_date },
                end_date: { $gte: reservation.start_date },
            }
        }).then((res) => {

            let existingReservations = res.data;
            if (existingReservations.length > 0) {
                confirm({
                    description: i18next.t('ReservationEditorModal.msgReservationConflict'),
                    confirmationText: i18next.t('Buttons.yes'),
                    cancellationText: i18next.t('Buttons.no')
                }).then(() => {
                    saveReservation(reservation);
                })
            }
            else
                saveReservation(reservation);
        })
    }

    const handleDelete = () => {
        confirm({
            description: i18next.t('ReservationEditorModal.msgConfirmDelete'),
            confirmationText: i18next.t('Buttons.yes'),
            cancellationText: i18next.t('Buttons.no')
        }).then(() => {
            request().delete('/api/reservation/' + state.reservation.id).then((res) => {

                if (props.onAbort)
                    props.onAbort();

                notify.success(i18next.t('ReservationEditorModal.msgDeleted'));
                handleClear();

            }).catch((err) => {
                notify.error(err.message);
            });
        })
    }

    const handleReservationChange = (event: any) => {
        const newState: any = { ...state };
        let keys = event.target.name.split('.');
        if (keys.length === 0)
            keys = event.target.id.split('.');

        if (keys.length === 1)
            newState.reservation[keys[0]] = event.target.value;
        else if (keys.length === 2)
            newState.reservation[keys[0]][keys[1]] = event.target.value;

        setState(newState);
    }

    const handleReservationDataChange = (field: string, value: any) => {
        const newState: any = { ...state };
        newState.reservation[field] = value;
        setState(newState);
    }

    const handleTypeChange = (event: any) => {
        let resourceType = props.resourceTypes.find(item => item.id === event.target.value);
        setState(prev => { return { ...prev, selectedResourceType: resourceType ?? null } });
    }

    const handleFindResource = () => {
        setState(prev => { return { ...prev, openResourceFinder: true } });
    }

    const handleClearResource = () => {
        setState(prev => { return { ...prev, reservation: { ...prev.reservation, resource_id: '' } } });
    }

    const handleSelectResource = (resource: Resource) => {
        setState(prev => {
            return {
                ...prev,
                openResourceFinder: false,
                reservation: {
                    ...prev.reservation,
                    resource: resource,
                    resource_id: resource.id as string,
                    resource_type_id: resource.resource_type_id
                }
            };
        });
    }

    const handleLineItemChange = (lineIdx: any, newLineItem: LineItem) => {
        if (state.reservation.invoice) {
            let newState = { ...state };
            newState.reservation.invoice!.lines.data[lineIdx] = newLineItem;
            newState.reservation.payment_mode = 'manual';
            setState(newState);
            setEditLineItem(null);

            let params = {
                invoice: newState.reservation.invoice,
                paymentStatus: newState.reservation.payment_status,
            }

            request().post('/api/reservation/updateInvoice', params).then((res) => {
                setState(prev => { return { ...prev, reservation: { ...prev.reservation, invoice: res.data } } });
            }).catch((err) => {
            });
        }
    }

    const handleMakePayment = () => {
        setShowPayModal(true);
    }

    const handlePaymentHistory = () => {
        setShowPaymentHistory(true);
    }

    const onPayment = (source: PaymentSource, amount: number, status: PaymentStatus, transactionId?: string) => {
        let params = {
            payment: {
                reservation_id: state.reservation.id!,
                payment_source: source,
                payment_amount: amount * 100,
                status,
                transaction_id: transactionId
            },
            invoice: state.reservation.invoice,
        }
        request().post('/api/reservation/payment/' + state.reservation.id, params).then((res) => {
            setState(prev => { return { ...prev, reservation: res.data } });
            notify.success(i18next.t('ReservationEditorModal.msgPaymentSuccess'));
        }).catch((err) => {
            notify.error(err.message);
        });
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

        if (!state.reservation.invoice)
            return null;

        let uiItems: any = [];

        for (let idx in state.reservation.invoice.lines.data) {
            let item = state.reservation.invoice.lines.data[idx];
            uiItems.push(
                <Grid size={{ xs: 10 }}>
                    <Typography display={'inline-flex'} variant='body2'>{item.description} : {formatPrice(item.amount_excluding_tax) + " (" + item.quantity + " * " + formatPrice(item.unit_amount_excluding_tax) + ")"}</Typography>
                </Grid>
            );
            uiItems.push(
                <Grid size={{ xs: 1 }}>
                    <IconButton sx={{ p: 0, pl: 1, m: 0 }} onClick={() => { setEditLineItem({ idx, lineItem: item }) }}>
                        <EditIcon fontSize='small' />
                    </IconButton>
                </Grid>
            );
        }

        return <Grid container size={{ xs: 12 }}>
            {uiItems}
            <Grid size={{ xs: 12 }}>
                <Typography variant='body2' sx={{ borderTop: 1 }}>{i18next.t('ReservationEditorModal.subTotal') + " : " + formatPrice(state.reservation.invoice.total_excluding_tax)}</Typography>
            </Grid>
            <Grid size={{ xs: 12 }}>
                <Typography variant='body2' sx={{ borderTop: 1 }}>{i18next.t('ReservationEditorModal.taxes') + " : " + formatPrice(state.reservation.invoice.tax)}</Typography>
            </Grid>
            <Grid size={{ xs: 12 }}>
                <Typography variant='body2' sx={{ borderTop: 1 }}>{i18next.t('ReservationEditorModal.total') + " : " + formatPrice(state.reservation.invoice.total)}</Typography>
            </Grid>
            <Grid size={{ xs: 12 }}>
                <Typography variant='body2'>{i18next.t('ReservationEditorModal.amountRemaining') + " : " + formatPrice(state.reservation.invoice.amount_remaining)}</Typography>
            </Grid>
            {
                state.reservation?.invoice?.hosted_invoice_url &&
                <Grid size={{ xs: 12 }}>
                    <Link href={state.reservation.invoice.hosted_invoice_url}>Facture: {state.reservation.invoice?.number}</Link>
                </Grid>
            }
        </Grid >

    }

    const getRemainingAmount = () => {
        if (state.reservation.invoice) {
            return state.reservation.invoice.amount_remaining;
        }
        if (state.reservation.payment_total)
            return (state.reservation.payment_total - (state.reservation?.payment_deposit ?? 0));
        return 0;
    }


    return (
        <Dialog open={props.open ? true : false} maxWidth='md' fullWidth>
            <DialogTitle id="form-dialog-title">{state.reservation.id ? <Trans i18nKey='ReservationEditorModal.titleEdit' /> : <Trans i18nKey='ReservationEditorModal.titleCreate' />}</DialogTitle>
            <DialogContent>
                <Grid container spacing={1}>
                    <Grid size={{ xs: 7 }}>
                        <Grid container spacing={1} sx={{ mt: 1, border: 1, p: 1, borderRadius: 1 }}>
                            <Grid size={{ xs: 12 }}>
                                <Typography variant='button'>{i18next.t('ReservationEditorModal.resourceType') + ': ' + state.selectedResourceType?.name}</Typography>
                                {/*<TextField name="resource_type_id" value={state.selectedResourceType?.id} label={i18next.t('ReservationEditorModal.resourceType')}
                                    onChange={handleTypeChange} select fullWidth size='small'>
                                    {props.resourceTypes.map(item => { return <option key={item.id} value={item.id}>{item.name}</option> })}
                                </TextField>*/}
                            </Grid>
                            <Grid size={{ xs: 12 }} sx={{ pl: 1, backgroundColor: 'lightgreen', borderRadius: 1 }}>
                                <Typography variant='overline'><Trans i18nKey='ReservationEditorModal.when' /></Typography>
                            </Grid>
                            <Grid size={{ xs: 6 }}>
                                <DatePicker slotProps={{ textField: { size: 'small', fullWidth: true } }}
                                    label={i18next.t('ReservationEditorModal.startDate')} value={moment(state.reservation.start_date)}
                                    onChange={(newValue: any) => handleReservationDataChange('start_date', newValue)} format='YYYY-MM-DD'
                                />
                            </Grid>
                            <Grid size={{ xs: 6 }}>
                                <TextField id="outlined-basic" label={i18next.t('ReservationEditorModal.duration')}
                                    variant="outlined" size='small' type='number'
                                    fullWidth onChange={(event: any) => setState({ ...state, duration: validateNumber(event.target.value) })} value={state.duration} />
                            </Grid>
                            <Grid size={{ xs: 12 }} sx={{ pl: 1, backgroundColor: 'lightgreen', borderRadius: 1 }}>
                                <Typography variant='overline'><Trans i18nKey='ReservationEditorModal.what' /></Typography>
                            </Grid>
                            <Grid size={{ xs: 10 }} sx={{ border: 1, borderRadius: 1, p: 0.5, m: 0 }}>
                                <Typography variant='body1'>{state.reservation.resource_id ? state.reservation?.resource?.name : ''}</Typography>
                            </Grid>
                            <Grid size={{ xs: 2 }}>
                                <Stack direction="row" spacing={1} sx={{ justifyContent: "flex-end", alignItems: "center" }}>
                                    <IconButton sx={{ borderRadius: 1, border: 1, p: '4px' }} onClick={handleClearResource} disabled={state.reservation.resource_id === ''}>
                                        <ClearIcon />
                                    </IconButton>
                                    <IconButton sx={{ ml: 1, borderRadius: 1, border: 1, p: '4px' }} onClick={handleFindResource} >
                                        <TravelExploreIcon />
                                    </IconButton>
                                </Stack>
                            </Grid>
                            <Grid size={{ xs: 12 }} sx={{ pl: 1, backgroundColor: 'lightgreen', borderRadius: 1 }}>
                                <Typography variant='overline'><Trans i18nKey='ReservationEditorModal.who' /></Typography>
                            </Grid>

                            <Grid size={{ xs: 6 }}>
                                <TextField name="customer.first_name" fullWidth label={i18next.t('Customer.first_name')} size='small'
                                    value={(state.reservation.customer as Customer).first_name} onChange={handleReservationChange} variant="outlined" required />
                            </Grid>
                            <Grid size={{ xs: 6 }}>
                                <TextField name="customer.last_name" fullWidth label={i18next.t('Customer.last_name')} size='small'
                                    value={(state.reservation.customer as Customer).last_name} onChange={handleReservationChange} variant="outlined" />
                            </Grid>
                            <Grid size={{ xs: 12 }}>
                                <TextField name="customer.email" fullWidth label={i18next.t('Customer.email')} size='small'
                                    value={(state.reservation.customer as Customer).email} onChange={handleReservationChange} variant="outlined" />
                            </Grid>
                            <Grid size={{ xs: 12 }}>
                                <TextField name="customer.phone" fullWidth label={i18next.t('Customer.phone')} size='small'
                                    value={(state.reservation.customer as Customer).phone} onChange={handleReservationChange} variant="outlined" />
                            </Grid>
                            <Grid size={{ xs: 4 }}>
                                <TextField name="customer.zipcode" fullWidth label={i18next.t('Customer.zipcode')} size='small'
                                    value={(state.reservation.customer as Customer).zipcode} onChange={handleReservationChange} variant="outlined" />
                            </Grid>
                        </Grid>
                    </Grid>
                    <Grid size={{ xs: 5 }}>
                        <Grid container spacing={1} sx={{ mt: 1, border: 1, p: 1, borderRadius: 1 }}>
                            <Grid size={{ xs: 12 }} sx={{ m: 0, p: 0, pl: 1, backgroundColor: 'lightgreen', borderRadius: 1 }}>
                                <Typography variant='overline' ><Trans i18nKey='ReservationEditorModal.invoice' /></Typography>
                                <IconButton sx={{ p: 0.5, ml: 1, borderRadius: 2, border: 1 }} onClick={updateInvoice}>
                                    <RefreshIcon fontSize='small' />
                                </IconButton>
                            </Grid>
                            <TextField name="payment_status" value={state.reservation.payment_status} label={i18next.t('ReservationEditorModal.paymentStatus')}
                                onChange={e => setState(prev => { return { ...prev, reservation: { ...prev.reservation, payment_status: e.target.value as PaymentStatus } }; })} select fullWidth size='small'>
                                <MenuItem value='paid'>{i18next.t('ReservationEditorModal.paid')}</MenuItem>
                                <MenuItem value='unpaid_with_deposit'>{i18next.t('ReservationEditorModal.unpaid_with_deposit')}</MenuItem>
                                <MenuItem value='unpaid'>{i18next.t('ReservationEditorModal.unpaid')}</MenuItem>
                                <MenuItem value='reimbursed'>{i18next.t('ReservationEditorModal.reimbursed')}</MenuItem>
                            </TextField>
                            {formatOrder()}

                            <Grid size={{ xs: 12 }} sx={{ m: 0, p: 0, pl: 1, backgroundColor: 'lightgreen', borderRadius: 1 }}>
                                <Typography variant='overline' ><Trans i18nKey='ReservationEditorModal.payment' /></Typography>
                            </Grid>
                            <Button variant='contained' color='info' size='small' onClick={handleMakePayment}><Trans i18nKey='Buttons.makePayment' /></Button>
                            <Button variant='outlined' color='info' size='small' onClick={handlePaymentHistory}><Trans i18nKey='Buttons.paymentHistory' /></Button>

                        </Grid>

                    </Grid>
                </Grid>
                <ResourceFinderModal open={state.openResourceFinder} resourceType={state.selectedResourceType}
                    onAbort={() => { setState({ ...state, openResourceFinder: false }); }} onSelect={handleSelectResource} startDate={state.reservation.start_date}
                    duration={state.duration} />
            </DialogContent>
            <DialogActions>
                {state.reservation.id ? <Button variant='outlined' onClick={handleDelete}><Trans i18nKey='Buttons.delete' /></Button> : null}
                <div style={{ flexGrow: 1 }} />
                <Button variant='contained' color='primary' onClick={handleSubmit}>{state.reservation.id ? <Trans i18nKey='Buttons.edit' /> : <Trans i18nKey='Buttons.reserve' />}</Button>
                <Button variant='outlined' color='primary' onClick={handleAbort}><Trans i18nKey='Buttons.cancel' /></Button>
            </DialogActions>
            <PayModal open={showPayModal} amount={getRemainingAmount()} onClose={() => setShowPayModal(false)} onPay={onPayment} />
            <LineItemEditorModal lineIdx={editLineItem ? editLineItem.idx : -1} lineItem={editLineItem ? editLineItem.lineItem : null}
                onChange={handleLineItemChange} onClose={() => setEditLineItem(null)} />
        </Dialog >
    )

}

export default ReservationEditorModal