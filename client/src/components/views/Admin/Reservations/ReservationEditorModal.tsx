import { Alert, Box, Button, Dialog, DialogActions, DialogContent, DialogTitle, Grid2 as Grid, IconButton, Link, List, ListItem, ListItemText, Stack, TextField, Typography } from '@mui/material';
import i18next from 'i18next';
import React, { useState } from 'react';
import request from '../../../../helpers/myAxios';

import moment from 'moment';
import { useEffect } from 'react';
import { Trans } from 'react-i18next';
import { PricingModel } from '../../../../types/PricingModel';
import { Customer, Invoice, LineItem, PaymentSource, Reservation } from '../../../../types/Reservation';
import { Resource, ResourceType } from '../../../../types/Resource';
import { useNotify } from '../../../hooks/NotifyProvider';

import { AutoAwesome, Delete } from '@mui/icons-material';
import AddIcon from '@mui/icons-material/Add';
import ClearIcon from '@mui/icons-material/Clear';
import EditIcon from '@mui/icons-material/Edit';
import TravelExploreIcon from '@mui/icons-material/TravelExplore';
import Divider from '@mui/material/Divider';
import { DatePicker } from '@mui/x-date-pickers';
import { numberToPriceString } from '../../../../helpers/ResourceConverter';
import { useConfirm } from '../../../modals/ConfirmModal';
import LineItemEditorModal from './LineItemEditorModal';
import PayModal from './PayModal';
import ResourceFinderModal from './ResourceFinderModal';

export interface InvoiceDetailsProps {
    invoice?: Invoice;
    onRemoveLineItem: (idx: number) => void;
    onEditLineItem: (data: { idx: any, lineItem: LineItem }) => void;
}

const InvoiceDetails = (props: InvoiceDetailsProps) => {
    const invoice = props.invoice;
    if (!invoice) return null;

    return (
        <List dense sx={{ width: '100%' }}>
            <Divider />
            {invoice.line_items.map((item, idx) => (
                <ListItem key={idx} disableGutters sx={{ px: 1 }}>

                    <Stack direction="row" spacing={0} sx={{ width: '100%', justifyContent: "flex-end", alignItems: "center" }}>
                        <Typography variant="caption"> {item.description}</Typography>
                        <Box sx={{ flexGrow: 1 }} />
                        {item.quantity > 1 &&
                            <Typography variant="subtitle2" sx={{ pt: '2px' }}>
                                {" (" + item.quantity + " × " + numberToPriceString(item.unit_amount_excluding_tax) + ") "}
                            </Typography>
                        }
                        <Typography variant="body2" sx={{ pl: '2px', fontWeight: 'bold' }}>{numberToPriceString(item.amount_excluding_tax)}</Typography>
                        <IconButton edge="end" size="small" onClick={() => props.onRemoveLineItem(idx)}>
                            <Delete fontSize="small" />
                        </IconButton>
                        <IconButton edge="end" size="small" onClick={() => props.onEditLineItem({ idx, lineItem: item })}>
                            <EditIcon fontSize="small" />
                        </IconButton>
                    </Stack>
                </ListItem>
            ))}

            <Divider variant='middle' />

            <ListItem disableGutters sx={{ pl: 1, pr: '62px' }}>
                <Stack direction="row" spacing={0} sx={{ width: '100%', justifyContent: "flex-end", alignItems: "center" }}>
                    <Typography variant="caption">
                        {i18next.t('ReservationEditorModal.subTotal')} :{" "}
                    </Typography>
                    <Box sx={{ flexGrow: 1 }} />
                    <Typography variant="body2">
                        {numberToPriceString(invoice.total_excluding_tax)}
                    </Typography>
                </Stack>
            </ListItem>

            <ListItem disableGutters sx={{ pl: 1, pr: '62px' }}>
                <Stack direction="row" spacing={0} sx={{ width: '100%', justifyContent: "flex-end", alignItems: "center" }}>
                    <Typography variant="caption">
                        {i18next.t('ReservationEditorModal.taxes')} :{" "}
                    </Typography>
                    <Box sx={{ flexGrow: 1 }} />
                    <Typography variant="body2">
                        {numberToPriceString(invoice.tax)}
                    </Typography>
                </Stack>
            </ListItem>
            <Divider />
            <ListItem disableGutters sx={{ pl: 1, pr: '62px' }}>
                <Stack direction="row" spacing={0} sx={{ width: '100%', justifyContent: "flex-end", alignItems: "center" }}>
                    <Typography variant="caption">{i18next.t('ReservationEditorModal.total')} :{" "}</Typography>
                    <Box sx={{ flexGrow: 1 }} />
                    <Typography variant="body2" sx={{ fontWeight: 'bold' }}>{numberToPriceString(invoice.total)}</Typography>
                </Stack>
            </ListItem>

            {invoice.hosted_invoice_url && (
                <>
                    <Divider />
                    <ListItem>
                        <Link href={invoice.hosted_invoice_url} target="_blank"> Facture : {invoice.number}</Link>
                    </ListItem>
                </>
            )}
        </List>
    );
};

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
        invoice: {
            discount: 0,
            amount_paid: 0,
            amount_remaining: 0,
            total_excluding_tax: 0,
            total: 0,
            tax: 0,
            taxes: [],
            status: 'unpaid',
            line_items: []
        },
        card_ids: [],
        note: '',
        status: 'planning'
    }

    const defaultDuration = 1;

    const emptyState = { reservation: emptyReservation, duration: defaultDuration, selectedResourceType: null, openResourceFinder: false }

    const [state, setState] = useState<ReservationEditorModalState>(emptyState);
    const [editLineItem, setEditLineItem] = useState<{ idx: any, lineItem: LineItem } | null>(null);
    const [showPayModal, setShowPayModal] = useState(false);

    useEffect(() => {
        if (props.open) {
            const newState = { ...state };
            if (props.editReservation?.id)
                newState.reservation = props.editReservation;

            if (newState.reservation.resource_type_id) {
                const resourceType = props.resourceTypes.find(item => item.id === newState.reservation.resource_type_id);
                newState.selectedResourceType = resourceType ? resourceType : null;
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
                }).catch((_err) => {
                    notify.error(`Can't find resource with ID ${newState.reservation.resource_id}`);
                });
            }
            else
                setState(newState);
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [props])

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

        const reservation = { ...state.reservation };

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

            const existingReservations = res.data;
            if (existingReservations.length > 0 && (!reservation.id || existingReservations[0].id !== reservation.id)) {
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
            request().delete('/api/reservation/' + state.reservation.id).then((_res) => {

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
            const newState = { ...state };

            if (lineIdx != -1)
                newState.reservation.invoice!.line_items[lineIdx] = newLineItem;
            else
                newState.reservation.invoice!.line_items.push(newLineItem);

            setState(newState);
            setEditLineItem(null);

            const params = {
                invoice: newState.reservation.invoice,
            }

            request().post('/api/invoice/recalculate', params).then((res) => {
                setState(prev => { return { ...prev, reservation: { ...prev.reservation, invoice: res.data } } });
            }).catch((err) => {
                notify.error(err.message);
            });
        }
    }

    const handleMakePayment = () => {
        setShowPayModal(true);
    }

    function handleRemoveLineItem(idx: number): void {
        if (state.reservation.invoice) {
            const newState = { ...state };
            newState.reservation.invoice!.line_items.splice(idx, 1);
            setState(newState);
            const params = {
                invoice: newState.reservation.invoice,
            }
            request().post('/api/invoice/recalculate', params).then((res) => {
                setState(prev => { return { ...prev, reservation: { ...prev.reservation, invoice: res.data } } });
            }).catch((err) => {
                notify.error(err.message);
            });

        }
    }

    const onPayment = (source: PaymentSource, amount: number, transactionId?: string) => {
        const params = {
            payment: {
                reservation_id: state.reservation.id!,
                payment_source: source,
                payment_amount: amount * 100,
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

    const getRemainingAmount = () => {
        if (state.reservation.invoice)
            return state.reservation.invoice.amount_remaining;

        return 0;
    }

    const handleGenerateInvoice = (): void => {
        const params = {
            resource_id: state.reservation.resource?.id,
            start_date: moment(state.reservation.start_date).startOf('day').format("YYYY-MM-DDTHH:mm:ss"),
            duration: state.duration
        }

        request().post('/api/invoice/recalculate', params).then((res) => {
            setState(prev => { return { ...prev, reservation: { ...prev.reservation, invoice: res.data } } });
        }).catch((err) => {
            if (err.response && err.response.data && err.response.data.error === 'Pricing model not found')
                notify.error(i18next.t('ReservationEditorModal.noPricingModelFound'));
            else
                notify.error(err.message);
        });
    }

    const handleAddItem = (): void => {
        setEditLineItem({
            idx: -1, lineItem:
                { description: '', amount_excluding_tax: 0, unit_amount_excluding_tax: 0, quantity: 1, taxable: true }
        })
    }

    return (
        <Dialog open={props.open ? true : false} maxWidth='md' fullWidth>
            <DialogTitle id="form-dialog-title">{state.reservation.id ? <Trans i18nKey='ReservationEditorModal.titleEdit' /> : <Trans i18nKey='ReservationEditorModal.titleCreate' />}</DialogTitle>
            <DialogContent>
                <Grid container spacing={1}>
                    <Grid size={{ xs: 6 }}>
                        <Grid container spacing={1} sx={{ mt: 1, border: 1, p: 1, borderRadius: 1 }}>
                            <Grid size={{ xs: 12 }} sx={{ pl: 1, backgroundColor: 'primary.light', borderRadius: 1 }}>
                                <Typography variant='overline'><Trans i18nKey='ReservationEditorModal.when' /></Typography>
                            </Grid>
                            <Grid size={{ xs: 8 }}>
                                <DatePicker slotProps={{ textField: { size: 'small', fullWidth: true } }}
                                    label={i18next.t('ReservationEditorModal.startDate')} value={moment(state.reservation.start_date)}
                                    onChange={(newValue: any) => handleReservationDataChange('start_date', newValue)} format='YYYY-MM-DD'
                                />
                            </Grid>
                            <Grid size={{ xs: 4 }}>
                                <TextField id="outlined-basic" label={i18next.t('ReservationEditorModal.duration')}
                                    variant="outlined" size='small' type='number'
                                    fullWidth onChange={(event: any) => setState({ ...state, duration: validateNumber(event.target.value) })} value={state.duration} />
                            </Grid>
                            <Grid size={{ xs: 12 }} sx={{ pl: 1, backgroundColor: 'primary.light', borderRadius: 1 }}>
                                <Typography variant='overline'><Trans i18nKey='ReservationEditorModal.what' /></Typography>
                            </Grid>
                            <Grid size={{ xs: 12 }} sx={{ border: 1, borderRadius: 1, p: 0.5, m: 0, borderColor: 'disabledBackground' }}>
                                <Stack direction="row" spacing={1} sx={{ justifyContent: "flex-end", alignItems: "center" }}>
                                    <Typography variant='body1' color='textDisabled'>{state.reservation.resource_id ? state.reservation?.resource?.name : ''}</Typography>
                                    <Box sx={{ flexGrow: 1 }} />
                                    <IconButton sx={{ p: '4px', borderRadius: 1, /*border: 1*/ }} onClick={handleClearResource} disabled={state.reservation.resource_id === ''}>
                                        <ClearIcon />
                                    </IconButton>
                                    <IconButton sx={{ ml: 1, borderRadius: 1, border: 1, p: '4px' }} onClick={handleFindResource} >
                                        <TravelExploreIcon />
                                    </IconButton>
                                </Stack>
                            </Grid>
                            <Grid size={{ xs: 12 }} sx={{ pl: 1, backgroundColor: 'primary.light', borderRadius: 1 }}>
                                <Typography variant='overline'><Trans i18nKey='ReservationEditorModal.who' /></Typography>
                            </Grid>

                            <Grid size={{ xs: 12 }}>
                                <TextField name="customer.first_name" fullWidth label={i18next.t('Customer.first_name')} size='small'
                                    value={(state.reservation.customer as Customer).first_name} onChange={handleReservationChange} variant="outlined" required />
                            </Grid>
                            <Grid size={{ xs: 12 }}>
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
                    <Grid size={{ xs: 6 }}>
                        <Grid container spacing={1} sx={{ mt: 1, border: 1, p: 1, borderRadius: 1 }}>
                            <Grid size={{ xs: 12 }} sx={{ m: 0, p: 0, pl: 1, backgroundColor: 'primary.light', borderRadius: 1 }}>
                                <Typography variant='overline' ><Trans i18nKey='ReservationEditorModal.invoice' /></Typography>
                            </Grid>

                            <Grid size={{ xs: 12 }}>
                                <Stack direction="row" spacing={1} sx={{ justifyContent: "flex-end", alignItems: "center" }}>
                                    <Button variant='outlined' color='info' size='small' onClick={handleGenerateInvoice}>
                                        <AutoAwesome fontSize='small' sx={{ mr: 0.5 }} />
                                        <Trans i18nKey='Buttons.recalculate' />
                                    </Button>
                                    <Box sx={{ flexGrow: 1 }} />
                                    <Button variant='contained' color='info' size='small' onClick={handleAddItem}>
                                        <AddIcon fontSize='small' />
                                        <Trans i18nKey='Buttons.addItem' />
                                    </Button>

                                </Stack>
                            </Grid>

                            <InvoiceDetails onRemoveLineItem={handleRemoveLineItem} onEditLineItem={(data) => setEditLineItem(data)}
                                invoice={state.reservation.invoice} />

                            <Grid size={{ xs: 12 }} sx={{ m: 0, p: 0, pl: 1, backgroundColor: 'primary.light', borderRadius: 1 }}>
                                <Typography variant='overline' ><Trans i18nKey='ReservationEditorModal.payment' /></Typography>
                            </Grid>
                            <Button variant='contained' color='info' size='small' onClick={handleMakePayment}><Trans i18nKey='Buttons.makePayment' /></Button>

                            {state.reservation.invoice?.amount_remaining !== 0 &&
                                <Grid size={{ xs: 12 }} sx={{ m: 0, p: 0 }}>
                                    <Alert severity="warning" variant='filled' sx={{ py: 0 }}>{i18next.t('ReservationEditorModal.amountRemaining')} :{" "}
                                        {numberToPriceString(state.reservation.invoice?.amount_remaining)}</Alert>
                                </Grid>
                            }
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