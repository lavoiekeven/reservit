import { AutoAwesome } from '@mui/icons-material';
import AddIcon from '@mui/icons-material/Add';
import ClearIcon from '@mui/icons-material/Clear';
import TravelExploreIcon from '@mui/icons-material/TravelExplore';
import { Alert, Box, Button, Dialog, DialogActions, DialogContent, DialogTitle, Grid2 as Grid, IconButton, Menu, MenuItem, Stack, TextField, Typography } from '@mui/material';
import { DatePicker } from '@mui/x-date-pickers';
import i18next from 'i18next';
import moment from 'moment';
import { ChangeEvent, useEffect, useState } from 'react';
import { Trans } from 'react-i18next';
import request from '../../../../helpers/myAxios';
import { numberToPriceString } from '../../../../helpers/Tools';
import { PricingModel } from '../../../../types/PricingModel';
import { Customer, LineItem, Payment, Reservation, ReservationStatus } from '../../../../types/Reservation';
import { Resource, ResourceType } from '../../../../types/Resource';
import { useNotify } from '../../../hooks/NotifyProvider';
import InvoiceDetails from '../../../InvoiceDetails';
import JsonViewerModal from '../../../JsonViewerModal';
import { useConfirm } from '../../../modals/ConfirmModal';
import LineItemEditorModal from './LineItemEditorModal';
import PayModal from './PayModal';
import RefundModal from './RefundModal';
import ResourceFinderModal from './ResourceFinderModal';
import PaymentDetails from '../../../PaymentDetails';
import { useLoading } from '../../../hooks/LoadingProvider';

interface SendNotificationMenuProps {
    status: ReservationStatus;
    reservationId: string;
}


const SendNotificationMenu = (props: SendNotificationMenuProps) => {
    const [anchorEl, setAnchorEl] = useState<null | HTMLElement>(null);
    const open = Boolean(anchorEl);

    const handleOpen = (event: React.MouseEvent<HTMLButtonElement>) => {
        setAnchorEl(event.currentTarget);
    };

    const handleClose = () => {
        setAnchorEl(null);
    };

    const notify = useNotify();
    const confirm = useConfirm();

    const handleSendConfirm = () => {
        confirm({
            description: i18next.t('ReservationEditorModal.msgConfirmSendConfirmationEmail'),
            confirmationText: i18next.t('Buttons.yes'),
            cancellationText: i18next.t('Buttons.no')
        }).then(() => {

            request().post('/api/notification/send', { reservationId: props.reservationId, type: 'confirmation' }).then((res) => {
                if (res.data.success)
                    notify.success(i18next.t('ReservationEditorModal.msgNotificationSent'));
                else
                    notify.error(i18next.t('ReservationEditorModal.msgNotificationFailed'));
            }).catch((err) => {
                notify.error(err.message);
            });
        }).catch(() => {
        });

        handleClose();

    };

    const handleSendCancel = () => {
        confirm({
            description: i18next.t('ReservationEditorModal.msgConfirmSendCancelEmail'),
            confirmationText: i18next.t('Buttons.yes'),
            cancellationText: i18next.t('Buttons.no')
        }).then(() => {

            request().post('/api/notification/send', { reservationId: props.reservationId, type: 'cancellation' }).then((res) => {
                if (res.data.success)
                    notify.success(i18next.t('ReservationEditorModal.msgNotificationSent'));
                else
                    notify.error(i18next.t('ReservationEditorModal.msgNotificationFailed'));
            }).catch((err) => {
                notify.error(err.message);
            });
        }).catch(() => {
        });

        handleClose();
    };

    if (!props.reservationId)
        return null;

    return (
        <>
            <Button
                variant="outlined"
                onClick={handleOpen}
            >
                <Trans i18nKey="Buttons.sendNotification" />
            </Button>

            <Menu
                anchorEl={anchorEl}
                open={open}
                onClose={handleClose}
            >
                {props.status !== 'canceled' &&
                    <MenuItem onClick={handleSendConfirm}>
                        <Trans i18nKey="Buttons.sendConfirmNotification" />
                    </MenuItem>
                }

                {props.status === 'canceled' &&
                    <MenuItem onClick={handleSendCancel}>
                        <Trans i18nKey="Buttons.sendCancelNotification" />
                    </MenuItem>
                }
            </Menu>
        </>
    );
};

export interface ReservationEditorModalProps {
    open?: boolean;
    onSave?: () => void;
    onAbort?: () => void;
    editReservation?: Reservation | null;
    resourceTypes: ResourceType[];
    selectedResourceType?: ResourceType | null;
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
        adult_count: 0,
        child_count: 0,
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
        status: 'confirmed'
    }

    const defaultDuration = 1;

    const emptyState = { reservation: emptyReservation, duration: defaultDuration, selectedResourceType: null, openResourceFinder: false }

    const [state, setState] = useState<ReservationEditorModalState>(emptyState);
    const [editLineItem, setEditLineItem] = useState<{ idx: any, lineItem: LineItem } | null>(null);
    const [showPayModal, setShowPayModal] = useState(false);
    const [showRefundModal, setShowRefundModal] = useState<Payment | null>(null);
    const [showJsonViewerModal, setShowJsonViewerModal] = useState(false);
    const { loading, showLoading, hideLoading } = useLoading()

    useEffect(() => {
        if (props.open) {
            const newState = { ...state };
            if (props.editReservation?.id)
                newState.reservation = props.editReservation;

            if (newState.reservation.resource_type_id) {
                const resourceType = props.resourceTypes.find(item => item.id === newState.reservation.resource_type_id);
                newState.selectedResourceType = resourceType ? resourceType : null;
            }
            else if (props.selectedResourceType)
                newState.selectedResourceType = props.selectedResourceType;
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
                showLoading();
                request().get('/api/resource/' + newState.reservation.resource_id, {}).then((res) => {
                    handleSelectResource(res.data);
                    newState.reservation.resource_id = res.data.id;
                    newState.reservation.resource = res.data;
                    setState(newState);
                }).catch((_err) => {
                    notify.error(`Can't find resource with ID ${newState.reservation.resource_id}`);
                }).finally(() => {
                    hideLoading()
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

    const saveReservation = async (closeOnSave: boolean): Promise<boolean> => {

        const reservation = { ...state.reservation };
        reservation.start_date = moment(reservation.start_date).startOf('day').format("YYYY-MM-DDTHH:mm:ssZ");
        reservation.end_date = moment(reservation.start_date).add(state.duration - 1, 'days').endOf('day').format("YYYY-MM-DDTHH:mm:ssZ");

        if (!reservation.resource_type_id)
            reservation.resource_type_id = state.selectedResourceType?.id || '';

        try {
            const res = await request().post('/api/reservation', reservation);
            if (!reservation.id) {
                reservation.id = res.data.id;
            }
            if (closeOnSave && props.onSave)
                props.onSave();

            notify.success(i18next.t(reservation.id ? 'ReservationEditorModal.msgModified' : 'ReservationEditorModal.msgCreated'));

            if (closeOnSave)
                handleClear();
            else {
                setState(prev => { return { ...prev, reservation: res.data } });
            }

            return true;
        } catch (err: any) {
            notify.error(err.message);
            return false;
        }
    }

    const checkReservationConflict = async (): Promise<boolean> => {
        const reservation = { ...state.reservation };

        if (!reservation.customer.first_name) {
            notify.error(i18next.t('ReservationEditorModal.msgFirstNameRequired'));
            return true;
        }
        if (!reservation.resource_id) {
            notify.error(i18next.t('ReservationEditorModal.msgResourceRequired'));
            return true;
        }
        if (!reservation.start_date) {
            notify.error(i18next.t('ReservationEditorModal.msgStartDateRequired'));
            return true;
        }

        reservation.start_date = moment(reservation.start_date).startOf('day').format("YYYY-MM-DDTHH:mm:ssZ");
        reservation.end_date = moment(reservation.start_date).add(state.duration - 1, 'days').endOf('day').format("YYYY-MM-DDTHH:mm:ssZ");

        const res = await request().get('/api/reservation/', {
            params: {
                resource_id: reservation.resource_id,
                start_date: { $lte: reservation.end_date },
                end_date: { $gte: reservation.start_date },
            }
        })

        const existingReservations = res.data;
        if (existingReservations.length > 0 && (!reservation.id || existingReservations[0].id !== reservation.id)) {
            confirm({
                description: i18next.t('ReservationEditorModal.msgReservationConflict'),
                confirmationText: i18next.t('Buttons.yes'),
                cancellationText: i18next.t('Buttons.no')
            }).then(() => {
                return false;
            }).catch(() => {
                return true;
            });
        }
        return false;
    }

    const handleSaveReservation = async () => {
        checkReservationConflict().then((hasConflict) => {
            if (!hasConflict) {
                saveReservation(true);
            }
        });
    }

    const handleDelete = () => {
        confirm({
            description: i18next.t('ReservationEditorModal.msgConfirmDelete'),
            confirmationText: i18next.t('Buttons.yes'),
            cancellationText: i18next.t('Buttons.no')
        }).then(() => {
            request().delete('/api/reservation/' + state.reservation.id).then((_res) => {

                if (props.onSave)
                    props.onSave();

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
                invoice: newState.reservation.invoice
            }

            request().post('/api/invoice/recalculate', params).then((res) => {
                setState(prev => { return { ...prev, reservation: { ...prev.reservation, invoice: res.data } } });
            }).catch((err) => {
                notify.error(err.message);
            });
        }
    }

    const handleMakePayment = () => {
        if (!state.reservation.id) {
            //we must save reservation first before payment
            checkReservationConflict().then((hasConflict) => {
                if (!hasConflict)
                    saveReservation(false).then((saved) => {
                        if (saved)
                            setShowPayModal(true);
                    }
                    );
            });
        }
        else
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
            duration: state.duration,
            adultCount: state.reservation.adult_count,
            childCount: state.reservation.child_count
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

    function handleTypeChange(event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>): void {
        const resourceType = props.resourceTypes.find(item => item.id === event.target.value);
        setState(prev => {
            return {
                ...prev,
                selectedResourceType: resourceType ? resourceType : null,
            };
        });
    }

    function handleShowInfo(): void {
        setShowJsonViewerModal(true);
    }

    function handleRefund(payment: Payment): void {
        setShowRefundModal(payment);
    }

    const updateReservationData = (): void => {

        request().get('/api/reservation/' + state.reservation.id, {}).then((res) => {
            setState(prev => { return { ...prev, reservation: res.data } });
        }).catch((err) => {
            notify.error(err.message);
        });
    }

    return (
        <Dialog open={props.open ? true : false} maxWidth='md' fullWidth>
            <DialogTitle id="form-dialog-title">{state.reservation.id ? <Trans i18nKey='ReservationEditorModal.titleEdit' /> : <Trans i18nKey='ReservationEditorModal.titleCreate' />}</DialogTitle>
            <DialogContent>
                <Grid container spacing={1}>
                    <Grid size={{ xs: 12, md: 6 }}>
                        <Grid container spacing={1} sx={{ mt: 1, border: 1, p: 1, borderRadius: 1 }}>

                            <Grid size={{ xs: 12 }}>
                                <TextField name="status" value={state.reservation.status} label={i18next.t('ReservationEditorModal.status')}
                                    onChange={(e) => handleReservationDataChange('status', e.target.value)} select size='small' sx={{ width: 400 }}>
                                    <MenuItem key={'confirmed'} value={'confirmed'}>{i18next.t('ReservationEditorModal.statusConfirmed')}</MenuItem>
                                    <MenuItem key={'checked_in'} value={'checked_in'}>{i18next.t('ReservationEditorModal.statusCheckedIn')}</MenuItem>
                                    <MenuItem key={'checked_out'} value={'checked_out'}>{i18next.t('ReservationEditorModal.statusCheckedOut')}</MenuItem>
                                    <MenuItem key={'completed'} value={'completed'}>{i18next.t('ReservationEditorModal.statusCompleted')}</MenuItem>
                                    <MenuItem key={'canceled'} value={'canceled'}>{i18next.t('ReservationEditorModal.statusCanceled')}</MenuItem>
                                </TextField>
                            </Grid>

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
                            <Grid size={{ xs: 12 }}>
                                <TextField disabled={(state.reservation.resource_id?.length ?? 0) > 0} name="resource_type_id" value={state.selectedResourceType?.id ?? 'all'} label={i18next.t('ManageResourceView.resourceType')}
                                    onChange={handleTypeChange} select size='small' sx={{ width: 400 }}>
                                    {props.resourceTypes.map(item => { return <MenuItem key={item.id} value={item.id?.toString()}>{item.name}</MenuItem> })}
                                </TextField>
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
                            <Grid size={{ xs: 6 }}>
                                <TextField name="customer.phone" fullWidth label={i18next.t('Customer.phone')} size='small'
                                    value={(state.reservation.customer as Customer).phone} onChange={handleReservationChange} variant="outlined" />
                            </Grid>
                            <Grid size={{ xs: 6 }}>
                                <TextField name="customer.zipcode" fullWidth label={i18next.t('Customer.zipcode')} size='small'
                                    value={(state.reservation.customer as Customer).zipcode} onChange={handleReservationChange} variant="outlined" />
                            </Grid>

                            <Grid size={{ xs: 12 }} sx={{ pl: 1, backgroundColor: 'primary.light', borderRadius: 1 }}>
                                <Typography variant='overline'><Trans i18nKey='ReservationEditorModal.attendees' /></Typography>
                            </Grid>
                            <Grid size={{ xs: 6 }}>
                                <TextField name="adult_count" fullWidth label={i18next.t('ReservationEditorModal.adultCount')} size='small'
                                    value={state.reservation.adult_count} onChange={handleReservationChange} variant="outlined" />
                            </Grid>
                            <Grid size={{ xs: 6 }}>
                                <TextField name="child_count" fullWidth label={i18next.t('ReservationEditorModal.childCount')} size='small'
                                    value={state.reservation.child_count} onChange={handleReservationChange} variant="outlined" />
                            </Grid>
                        </Grid>
                    </Grid>
                    <Grid size={{ xs: 12, md: 6 }}>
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
                                invoice={state.reservation.invoice} canEdit={true} />

                            <Grid size={{ xs: 12 }} sx={{ m: 0, p: 0, pl: 1, backgroundColor: 'primary.light', borderRadius: 1 }}>
                                <Typography variant='overline' ><Trans i18nKey='ReservationEditorModal.payment' /></Typography>
                            </Grid>
                            <Grid size={{ xs: 12 }}>
                                <Stack direction="row" spacing={1} sx={{ justifyContent: "flex-end", alignItems: "center" }}>
                                    <Box sx={{ flexGrow: 1 }} />
                                    <Button disabled={state?.reservation?.invoice?.total ? false : true} variant='contained' color='info' size='small' onClick={handleMakePayment}><AddIcon fontSize='small' />
                                        <Trans i18nKey='Buttons.makePayment' />
                                    </Button>
                                </Stack>
                            </Grid>

                            <PaymentDetails invoice={state.reservation.invoice} onRefund={handleRefund} />
                            <Grid size={{ xs: 12 }} sx={{ m: 0, p: 0 }}>
                                {parseInt(state?.reservation?.invoice?.amount_remaining.toString() ?? '0') === 0 ?
                                    <Alert severity="success" variant='filled' sx={{ py: 0 }}>{i18next.t('ReservationEditorModal.amountRemaining')} :{" "}
                                        {numberToPriceString(state.reservation.invoice?.amount_remaining)}</Alert>
                                    :
                                    <Alert severity="warning" variant='filled' sx={{ py: 0 }}>{i18next.t('ReservationEditorModal.amountRemaining')} :{" "}
                                        {numberToPriceString(state.reservation.invoice?.amount_remaining)}</Alert>
                                }
                            </Grid>
                        </Grid>

                    </Grid>
                </Grid>
                <ResourceFinderModal open={state.openResourceFinder} resourceType={state.selectedResourceType?.id !== 'all' ? state.selectedResourceType : null}
                    onAbort={() => { setState({ ...state, openResourceFinder: false }); }} onSelect={handleSelectResource} startDate={state.reservation.start_date}
                    duration={state.duration} />
            </DialogContent>
            <DialogActions>
                {state.reservation.id && <Button variant='outlined' onClick={handleDelete}><Trans i18nKey='Buttons.delete' /></Button>}
                {state.reservation.search_params && <Button variant='outlined' onClick={handleShowInfo}><Trans i18nKey='Buttons.info' /></Button>}
                {state.reservation.id && <SendNotificationMenu status={state.reservation.status} reservationId={state.reservation.id} />}
                <div style={{ flexGrow: 1 }} />
                <Button variant='contained' color='primary' onClick={handleSaveReservation}>{state.reservation.id ? <Trans i18nKey='Buttons.edit' /> : <Trans i18nKey='Buttons.reserve' />}</Button>
                <Button variant='outlined' color='primary' onClick={handleAbort}><Trans i18nKey='Buttons.cancel' /></Button>
            </DialogActions>
            <PayModal open={showPayModal} amount={getRemainingAmount()} onClose={() => setShowPayModal(false)} onPaymentAdded={updateReservationData}
                invoiceId={state.reservation.invoice?.id ?? ''} reservationId={state.reservation.id ?? ''} />
            <RefundModal open={showRefundModal !== null} onClose={() => setShowRefundModal(null)} onRefundDone={updateReservationData} payment={showRefundModal} />
            <LineItemEditorModal lineIdx={editLineItem ? editLineItem.idx : -1} lineItem={editLineItem ? editLineItem.lineItem : null}
                onChange={handleLineItemChange} onClose={() => setEditLineItem(null)} />
            <JsonViewerModal open={showJsonViewerModal} json={state.reservation.search_params} onClose={() => { setShowJsonViewerModal(false) }} />
        </Dialog >
    )

}

export default ReservationEditorModal